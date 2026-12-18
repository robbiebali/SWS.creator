function decode(part) {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error('Invalid assertion');
  return Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
}

const parse = part => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decode(part)));

// Configure the exact Access team origin and application audience privately.
// Roles come only from signed Access email claims and private configuration.
export async function authorize(request, env) {
  try {
    const { ACCESS_ISSUER: issuer, ACCESS_AUD: audience, OWNER_EMAIL: owner, EDITOR_EMAIL: editor } = env;
    if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ||
        !audience?.trim() || !owner?.trim()) return null;
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token || token.length > 32768) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const { alg, kid, crit } = parse(header);
    if (alg !== 'RS256' || typeof kid !== 'string' || !kid || crit !== undefined) return null;
    const { iss, aud, sub, email, exp, iat, nbf } = parse(payload);
    if (iss !== issuer || !(Array.isArray(aud) ? aud.includes(audience) : aud === audience)) return null;

    // Workers rejects redirect: 'error'. Return redirects to us and fail closed below.
    const response = await fetch(issuer + '/cdn-cgi/access/certs', { redirect: 'manual' });
    if (!response.ok) return null;
    const { keys } = await response.json();
    const jwk = keys.find(k => k.kid === kid && k.kty === 'RSA');
    if (!jwk) return null;
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    const data = new TextEncoder().encode(header + '.' + payload);
    if (!await crypto.subtle.verify(algorithm, key, decode(signature), data)) return null;

    const now = Math.floor(Date.now() / 1000);
    if (!Number.isSafeInteger(exp) || exp <= now || !Number.isSafeInteger(iat) || iat > now ||
        (nbf !== undefined && (!Number.isSafeInteger(nbf) || nbf > now))) return null;
    if (typeof sub !== 'string' || !sub || typeof email !== 'string' || !email.trim()) return null;
    const address = email.toLowerCase();
    if (address === owner.trim().toLowerCase()) return 'owner:' + sub;
    if (address === editor?.trim().toLowerCase()) return 'editor:' + sub;
    return null;
  } catch {
    // Malformed assertions and unavailable signing keys both deny access.
    return null;
  }
}
