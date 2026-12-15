export function parseOrigins(value) {
  const origins = new Set((value || '').split(',').map((item) => item.trim()).filter(Boolean));
  if (!origins.size) throw new Error('Set ALLOWED_ORIGINS to a comma-separated list of exact frontend origins.');
  for (const origin of origins) {
    const parsed = new URL(origin);
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.origin !== origin) throw new Error(`Invalid origin: ${origin}`);
    if (parsed.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(parsed.hostname)) throw new Error('Non-local origins must use HTTPS.');
  }
  return origins;
}

export function upgradeAllowed(req, origins) {
  return req.url === '/wisp/' && origins.has(req.headers.origin);
}

export const wispRestrictions = {
  allow_udp_streams: false,
  allow_direct_ip: false,
  allow_private_ips: false,
  allow_loopback_ips: false,
  port_whitelist: [80, 443],
  stream_limit_per_host: 16,
  stream_limit_total: 64,
};
