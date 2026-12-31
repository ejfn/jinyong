import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MIGRATION_TARGET_URL, isGitHubPagesHost } from '../src/core/migration.ts';

test('isGitHubPagesHost matches GitHub Pages hostnames and excludes Cloudflare Workers and local hosts', () => {
  assert.equal(isGitHubPagesHost('ejfn.github.io'), true);
  assert.equal(isGitHubPagesHost('EJFN.GITHUB.IO'), true);
  assert.equal(isGitHubPagesHost('ejfn.github.io.'), true);
  assert.equal(isGitHubPagesHost('sub.ejfn.github.io'), true);
  assert.equal(isGitHubPagesHost('github.io'), true);

  assert.equal(isGitHubPagesHost('jinyong.absee.workers.dev'), false);
  assert.equal(isGitHubPagesHost('localhost'), false);
  assert.equal(isGitHubPagesHost('127.0.0.1'), false);
  assert.equal(isGitHubPagesHost('notgithub.io'), false);
  assert.equal(isGitHubPagesHost('github.io.example.com'), false);
  assert.equal(isGitHubPagesHost(''), false);
});

test('migration modal in index.html stays hidden by default and links to Cloudflare Workers target', () => {
  assert.equal(MIGRATION_TARGET_URL, 'https://jinyong.absee.workers.dev/');
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.match(html, /id="migration-screen"[^>]*class="overlay-screen hidden"/);
  assert.ok(html.includes('id="migration-new-url-link"'));
  assert.ok(html.includes('id="btn-migration-open-new"'));
  assert.ok(html.includes(`href="${MIGRATION_TARGET_URL}"`));
});
