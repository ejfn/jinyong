#!/usr/bin/env python3
"""Fallback image generator for `scripts/art/` when built-in Nano Banana hits HTTP 429.

Zero third-party dependencies (Python stdlib only). Reads optional settings from `.env`
without overriding already-exported environment variables. Never prints secrets.

Backends (`GCP_IMAGE_BACKEND`):
  - `vertex_express`: https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:{op}
    with `x-goog-api-key` (`VERTEX_EXPRESS_API_KEY` or `GCP_IMAGE_API_KEY`)
  - `vertex`: https://{location}-aiplatform.googleapis.com/v1/projects/{project}/locations/{location}/publishers/google/models/{model}:{op}
    with `Authorization: Bearer <token>` (`GCP_ACCESS_TOKEN` or `gcloud auth print-access-token`)
  - `gemini_api`: https://generativelanguage.googleapis.com/v1beta/models/{model}:{op}
    with `x-goog-api-key` (`GEMINI_API_KEY`, `GOOGLE_API_KEY`, or `GCP_IMAGE_API_KEY`)
  - `auto` (default): `vertex` if `GCP_VERTEX_PROJECT` is set, else `vertex_express` if
    `VERTEX_EXPRESS_API_KEY` is set, else `gemini_api` if a Gemini/Google key is set.
"""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path


DEFAULT_MODEL = "gemini-2.5-flash-image"
DEFAULT_VERTEX_LOCATION = "us-central1"


def find_dotenv_candidates(explicit: str | None) -> list[Path]:
    if explicit:
        return [Path(explicit)]
    candidates: list[Path] = [Path(".env")]
    try:
        proc = subprocess.run(
            ["git", "rev-parse", "--git-common-dir"],
            check=True,
            capture_output=True,
            text=True,
            timeout=5,
        )
        common_dir = Path(proc.stdout.strip())
        if not common_dir.is_absolute():
            common_dir = (Path.cwd() / common_dir).resolve()
        if common_dir.name == ".git":
            main_env = common_dir.parent / ".env"
            if main_env.resolve() != Path(".env").resolve():
                candidates.append(main_env)
    except (FileNotFoundError, subprocess.SubprocessError):
        pass
    candidates.append(Path.home() / ".config" / "jinyong" / "art.env")
    return candidates


def load_dotenv(path: Path) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export ") :].strip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        if key and key not in os.environ:
            os.environ[key] = value


def detect_backend() -> str:
    configured = (os.environ.get("GCP_IMAGE_BACKEND") or "auto").strip().lower()
    if configured and configured != "auto":
        if configured not in ("vertex_express", "vertex", "gemini_api"):
            raise SystemExit(
                f"ERROR: Unsupported GCP_IMAGE_BACKEND={configured!r} "
                "(expected auto | vertex_express | vertex | gemini_api)."
            )
        return configured

    if os.environ.get("GCP_VERTEX_PROJECT"):
        return "vertex"
    if os.environ.get("VERTEX_EXPRESS_API_KEY"):
        return "vertex_express"
    if (
        os.environ.get("GCP_IMAGE_API_KEY")
        or os.environ.get("GEMINI_API_KEY")
        or os.environ.get("GOOGLE_API_KEY")
    ):
        return "gemini_api"
    return "unconfigured"


def get_vertex_access_token() -> str:
    token = (os.environ.get("GCP_ACCESS_TOKEN") or "").strip()
    if token:
        return token
    try:
        proc = subprocess.run(
            ["gcloud", "auth", "print-access-token"],
            check=True,
            capture_output=True,
            text=True,
            timeout=20,
        )
        token = proc.stdout.strip()
        if token:
            return token
    except (FileNotFoundError, subprocess.SubprocessError) as exc:
        raise SystemExit(
            "ERROR: Could not obtain Vertex AI access token via GCP_ACCESS_TOKEN "
            f"or `gcloud auth print-access-token` ({exc})."
        ) from exc
    raise SystemExit("ERROR: Empty Vertex AI access token.")


def build_endpoint_and_headers(backend: str, model: str, op: str) -> tuple[str, dict[str, str]]:
    headers = {"Content-Type": "application/json"}

    if backend == "vertex_express":
        api_key = (
            os.environ.get("VERTEX_EXPRESS_API_KEY")
            or os.environ.get("GCP_IMAGE_API_KEY")
            or ""
        ).strip()
        if not api_key:
            print(
                "ERROR: Missing VERTEX_EXPRESS_API_KEY (or GCP_IMAGE_API_KEY) for vertex_express backend.",
                file=sys.stderr,
            )
            sys.exit(2)
        headers["x-goog-api-key"] = api_key
        url = f"https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:{op}"
        return url, headers

    if backend == "vertex":
        project = (os.environ.get("GCP_VERTEX_PROJECT") or "").strip()
        location = (os.environ.get("GCP_VERTEX_LOCATION") or DEFAULT_VERTEX_LOCATION).strip()
        if not project:
            print("ERROR: Missing GCP_VERTEX_PROJECT for vertex backend.", file=sys.stderr)
            sys.exit(2)
        headers["Authorization"] = f"Bearer {get_vertex_access_token()}"
        host = "aiplatform.googleapis.com" if location == "global" else f"{location}-aiplatform.googleapis.com"
        url = (
            f"https://{host}/v1/projects/{project}/locations/{location}"
            f"/publishers/google/models/{model}:{op}"
        )
        return url, headers

    if backend == "gemini_api":
        api_key = (
            os.environ.get("GEMINI_API_KEY")
            or os.environ.get("GCP_IMAGE_API_KEY")
            or os.environ.get("GOOGLE_API_KEY")
            or ""
        ).strip()
        if not api_key:
            print(
                "ERROR: Missing GEMINI_API_KEY (or GCP_IMAGE_API_KEY / GOOGLE_API_KEY) for gemini_api backend.",
                file=sys.stderr,
            )
            sys.exit(2)
        headers["x-goog-api-key"] = api_key
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:{op}"
        return url, headers

    print(
        "ERROR: Image fallback is not configured. Copy `.env.example` to `.env` "
        "and set VERTEX_EXPRESS_API_KEY, GEMINI_API_KEY, or GCP_VERTEX_PROJECT.",
        file=sys.stderr,
    )
    sys.exit(2)


def build_gemini_payload(prompt: str, refs: list[Path], aspect_ratio: str | None) -> dict:
    parts: list[dict] = []
    for ref in refs:
        mime, _ = mimetypes.guess_type(str(ref))
        if not mime or not mime.startswith("image/"):
            mime = "image/png"
        parts.append(
            {
                "inlineData": {
                    "mimeType": mime,
                    "data": base64.b64encode(ref.read_bytes()).decode("ascii"),
                }
            }
        )
    parts.append({"text": prompt})

    gen_cfg: dict = {"responseModalities": ["IMAGE", "TEXT"]}
    if aspect_ratio:
        gen_cfg["imageConfig"] = {"aspectRatio": aspect_ratio}

    return {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": gen_cfg,
    }


def build_imagen_payload(prompt: str, refs: list[Path], aspect_ratio: str | None) -> dict:
    if refs:
        print(
            "ERROR: Imagen `:predict` text-to-image does not accept --ref images here; "
            "use a Gemini image model (e.g. gemini-2.5-flash-image) for reference-guided upgrades.",
            file=sys.stderr,
        )
        sys.exit(2)
    params: dict = {"sampleCount": 1}
    if aspect_ratio:
        params["aspectRatio"] = aspect_ratio
    return {"instances": [{"prompt": prompt}], "parameters": params}


def extract_image_bytes(data: dict, is_imagen: bool) -> tuple[bytes, str]:
    if is_imagen:
        preds = data.get("predictions") or []
        for pred in preds:
            b64 = pred.get("bytesBase64Encoded")
            if b64:
                mime = pred.get("mimeType") or "image/png"
                return base64.b64decode(b64), mime
        raise SystemExit(f"ERROR: No image bytes found in Imagen response keys: {list(data.keys())}")

    for cand in data.get("candidates") or []:
        content = cand.get("content") or {}
        for part in content.get("parts") or []:
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                return base64.b64decode(inline["data"]), mime
    raise SystemExit(
        f"ERROR: No image bytes found in Gemini response keys: {list(data.keys())}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Fallback GCP/Gemini image generator when Nano Banana hits HTTP 429."
    )
    parser.add_argument("--prompt", required=True, help="Image generation prompt.")
    parser.add_argument("--out", required=True, help="Output file path.")
    parser.add_argument(
        "--ref",
        action="append",
        default=[],
        help="Optional reference image path (repeatable; Gemini image models only).",
    )
    parser.add_argument("--aspect-ratio", default=None, help="Optional aspect ratio, e.g. 1:1.")
    parser.add_argument("--model", default=None, help="Override GCP_IMAGE_MODEL.")
    parser.add_argument(
        "--env-file",
        default=None,
        help="Optional dotenv file path (defaults to ./.env, main repo .env, then ~/.config/jinyong/art.env).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate backend/model/endpoint configuration without making a network request.",
    )
    args = parser.parse_args()

    for env_path in find_dotenv_candidates(args.env_file):
        load_dotenv(env_path)
    backend = detect_backend()
    model = (args.model or os.environ.get("GCP_IMAGE_MODEL") or DEFAULT_MODEL).strip()
    is_imagen = model.lower().startswith("imagen-")
    op = "predict" if is_imagen else "generateContent"

    refs = [Path(p) for p in args.ref]
    for ref in refs:
        if not ref.is_file():
            raise SystemExit(f"ERROR: Reference image not found: {ref}")

    url, headers = build_endpoint_and_headers(backend, model, op)
    if args.dry_run:
        print(f"DRY_RUN backend={backend} model={model} op={op} url={url} refs={len(refs)}")
        return

    payload = (
        build_imagen_payload(args.prompt, refs, args.aspect_ratio)
        if is_imagen
        else build_gemini_payload(args.prompt, refs, args.aspect_ratio)
    )
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            raw = resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:600]
        raise SystemExit(f"ERROR: HTTP {exc.code} from {backend} ({model}): {detail}") from exc
    except urllib.error.URLError as exc:
        raise SystemExit(f"ERROR: Network error calling {backend} ({model}): {exc.reason}") from exc

    data = json.loads(raw)
    img_bytes, mime = extract_image_bytes(data, is_imagen)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(img_bytes)
    print(f"SAVED {out_path} ({len(img_bytes)} bytes, {mime}) via {backend}/{model}")


if __name__ == "__main__":
    main()
