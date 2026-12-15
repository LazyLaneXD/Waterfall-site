import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWispUrl } from '../wisp-url.js';

test('accepts secure Wisp URLs and local development endpoints', () => {
  assert.equal(validateWispUrl('wss://proxy.example/wisp/'), 'wss://proxy.example/wisp/');
  assert.equal(validateWispUrl('ws://127.0.0.1:8080/wisp/'), 'ws://127.0.0.1:8080/wisp/');
});

test('rejects insecure, malformed and credential-bearing endpoints', () => {
  for (const url of ['not a url', 'ws://example.com/wisp/', 'https://example.com/wisp/', 'wss://example.com/wisp', 'wss://example.com/wisp/?token=x', 'wss://user:pass@example.com/wisp/']) {
    assert.throws(() => validateWispUrl(url), url);
  }
});
