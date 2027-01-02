#!/usr/bin/env python3
"""Minimal Gemini image-gen fallback when built-in Nano Banana hits HTTP 429.

Reads `GCP_IMAGE_API_KEY` from the environment or `--env-file` (default `./.env`).
Zero third-party dependencies. Never prints the key.
"""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_MODEL = "gemini-2.5-flash-image"


def load_dotenv(path: Path) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip("'\"")
        if key and key not in os.environ:
            os.environ[key] = value


def main() -> None:
    print(
        "DISABLED: Paid Gemini image-gen API fallback is disabled. "
        "Wait for built-in Nano Banana (image-generator) quota reset.",
        file=sys.stderr,
    )
    sys.exit(3)

    parser = argparse.ArgumentParser(description="Fallback Gemini image generator.")
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--ref", action="append", default=[], help="Optional reference image.")
    parser.add_argument("--aspect-ratio", default=None)
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--env-file", default=".env")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv(Path(args.env_file))
    api_key = (os.environ.get("GCP_IMAGE_API_KEY") or "").strip()
    if not api_key:
        print("ERROR: GCP_IMAGE_API_KEY not set.", file=sys.stderr)
        sys.exit(2)

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{args.model}:generateContent"
    if args.dry_run:
        print(f"DRY_RUN model={args.model} url={url} refs={len(args.ref)}")
        return

    parts: list[dict] = []
    for ref_str in args.ref:
        ref = Path(ref_str)
        if not ref.is_file():
            raise SystemExit(f"ERROR: Reference image not found: {ref}")
        mime, _ = mimetypes.guess_type(str(ref))
        if not mime or not mime.startswith("image/"):
            mime = "image/png"
        parts.append({"inlineData": {"mimeType": mime, "data": base64.b64encode(ref.read_bytes()).decode("ascii")}})
    parts.append({"text": args.prompt})

    gen_cfg: dict = {"responseModalities": ["IMAGE", "TEXT"]}
    if args.aspect_ratio:
        gen_cfg["imageConfig"] = {"aspectRatio": args.aspect_ratio}

    body = json.dumps({"contents": [{"role": "user", "parts": parts}], "generationConfig": gen_cfg}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise SystemExit(f"ERROR: HTTP {exc.code} ({args.model}): {detail}") from exc
    except urllib.error.URLError as exc:
        raise SystemExit(f"ERROR: Network error ({args.model}): {exc.reason}") from exc

    for cand in data.get("candidates") or []:
        for part in (cand.get("content") or {}).get("parts") or []:
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                out_path = Path(args.out)
                out_path.parent.mkdir(parents=True, exist_ok=True)
                img = base64.b64decode(inline["data"])
                out_path.write_bytes(img)
                print(f"SAVED {out_path} ({len(img)} bytes, {inline.get('mimeType') or 'image/png'})")
                return

    raise SystemExit(f"ERROR: No image bytes in response keys: {list(data.keys())}")


if __name__ == "__main__":
    main()
