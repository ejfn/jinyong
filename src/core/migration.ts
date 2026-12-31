export const MIGRATION_TARGET_URL = 'https://jinyong.absee.workers.dev/';

/**
 * True only when the page is served from GitHub Pages (`*.github.io`),
 * so Cloudflare Workers (`*.workers.dev`) and local development never show the migration notice.
 */
export function isGitHubPagesHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  return host === 'github.io' || host.endsWith('.github.io');
}
