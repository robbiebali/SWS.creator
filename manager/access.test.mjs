import test from 'node:test';
import assert from 'node:assert/strict';
import { authorize } from './access.mjs';

const env = { ACCESS_ISSUER: 'https://example.cloudflareaccess.com', ACCESS_AUD: 'studio', OWNER_EMAIL: 'owner@example.invalid', EDITOR_EMAIL: 'editor@example.invalid' };
const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey({
  ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1])
}, true, ['sign', 'verify']);
const key = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'test' };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const request = token => new Request('https://example.invalid', {
  headers: { 'Cf-Access-Jwt-Assertion': token, 'Cf-Access-Authenticated-User-Email': 'owner@example.invalid' }
});

async function sign(changes = {}, header = {}) {
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: env.ACCESS_ISSUER, aud: ['other', env.ACCESS_AUD], sub: 'abc', email: env.OWNER_EMAIL,
    iat: now, nbf: now, exp: now + 300, ...changes };
  const data = encode({ alg: 'RS256', kid: 'test', ...header }) + '.' + encode(claims);
  const signature = await crypto.subtle.sign(algorithm, pair.privateKey, Buffer.from(data));
  return data + '.' + Buffer.from(signature).toString('base64url');
}

test('requires a signed, active application owner and refreshes signing keys', async t => {
  const fetchKeys = t.mock.method(globalThis, 'fetch', async () => Response.json({ keys: [key] }));
  const token = await sign();
  assert.equal(await authorize(request(token), env), 'owner:abc');
  assert.equal(await authorize(request(await sign({email:env.EDITOR_EMAIL})),env),'editor:abc');
  assert.equal(fetchKeys.mock.calls[0].arguments[0], env.ACCESS_ISSUER + '/cdn-cgi/access/certs');
  assert.equal(fetchKeys.mock.calls[0].arguments[1].redirect, 'manual');
  assert.equal(await authorize(request(token), { ...env, OWNER_EMAIL: '' }), null);
  for (const changes of [{ iss: 'other' }, { aud: ['other'] }, { email: 'guest@example.invalid' }, {email:undefined}, {sub:''}, { exp: 0 },
    { exp: undefined }, { nbf: 1e11 }, { iat: 1e11 }, { nbf: 'invalid' }]) {
    assert.equal(await authorize(request(await sign(changes)), env), null);
  }
  const forged = token.split('.');
  forged[2] = (forged[2][0] === 'A' ? 'B' : 'A') + forged[2].slice(1);
  for (const bad of ['', 'a.b.c', forged.join('.'), await sign({}, { alg: 'none' }), await sign({}, { kid: 'unknown' })]) {
    assert.equal(await authorize(request(bad), env), null);
  }
  fetchKeys.mock.mockImplementation(async () => Response.error());
  assert.equal(await authorize(request(token), env), null);
  fetchKeys.mock.mockImplementation(async () => Response.redirect('https://example.invalid/keys'));
  assert.equal(await authorize(request(token), env), null);
});
