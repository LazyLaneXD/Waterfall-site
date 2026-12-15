import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOrigins, upgradeAllowed, wispRestrictions } from '../proxy/policy.mjs';

test('requires exact secure origins, except for local development', () => {
  assert.throws(() => parseOrigins(''));
  assert.throws(() => parseOrigins('https://example.com/path'));
  assert.throws(() => parseOrigins('http://example.com'));
  assert.deepEqual([...parseOrigins('https://site.example, http://127.0.0.1:8080')], ['https://site.example', 'http://127.0.0.1:8080']);
});

test('accepts WebSocket upgrades only on the exact route and allowed origin', () => {
  const origins = parseOrigins('https://site.example');
  assert.equal(upgradeAllowed({ url: '/wisp/', headers: { origin: 'https://site.example' } }, origins), true);
  assert.equal(upgradeAllowed({ url: '/wisp/', headers: { origin: 'https://evil.example' } }, origins), false);
  assert.equal(upgradeAllowed({ url: '/wisp/?other', headers: { origin: 'https://site.example' } }, origins), false);
  assert.equal(upgradeAllowed({ url: '/wisp/', headers: {} }, origins), false);
});

test('limits destinations and transport capabilities', () => {
  assert.equal(wispRestrictions.allow_udp_streams, false);
  assert.equal(wispRestrictions.allow_direct_ip, false);
  assert.equal(wispRestrictions.allow_private_ips, false);
  assert.equal(wispRestrictions.allow_loopback_ips, false);
  assert.deepEqual(wispRestrictions.port_whitelist, [80, 443]);
});
