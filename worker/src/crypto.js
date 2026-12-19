/* ==========================================
   LUNA - Criptografia Web Push (aes128gcm / RFC 8188 + RFC 8291)
   ==========================================
   Implementação própria usando apenas a Web Crypto API (funciona
   na Cloudflare Workers). Segue exatamente a mesma construção da
   biblioteca de referência `http_ece` (usada pelo `web-push` do Node,
   que é a implementação testada contra o FCM e o autopush do Mozilla):

     PRK_0   = HKDF-Extract(auth_secret, shared_secret)
     PRK_key = HKDF-Expand(PRK_0, "WebPush: info\0" || ua_public || as_public)
     PRK     = HKDF-Extract(salt, PRK_key)
     CEK     = HKDF-Expand(PRK, "Content-Encoding: aes128gcm\0", 16)
     NONCE   = HKDF-Expand(PRK, "Content-Encoding: nonce\0", 12)

   Cabeçalho (RFC 8188):
     salt (16) | rs (4, big-endian) | idlen (1) | chave publica do
     remetente (65) | ciphertext+tag
   ========================================== */

const TE = new TextEncoder();
const cryptoApi = globalThis.crypto || (await import('node:crypto')).webcrypto;
const crypto = globalThis.crypto;

export function toB64Url(bytes) {
  let s = '';
  const view = new Uint8Array(bytes);
  for (let i = 0; i < view.length; i++) s += String.fromCharCode(view[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromB64Url(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concat(...arrays) {
  const total = arrays.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of arrays) { out.set(a, off); off += a.length; }
  return out;
}

async function hmacKey(keyData) {
  return cryptoApi.subtle.importKey(
    'raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
}

async function hmac(key, data) {
  return new Uint8Array(await cryptoApi.subtle.sign('HMAC', key, data));
}

// HKDF-Extract(salt, ikm) = HMAC(salt, ikm)
export async function hkdfExtract(salt, ikm) {
  const key = await hmacKey(salt);
  return hmac(key, ikm);
}

// HKDF-Expand(prk, info, length)
export async function hkdfExpand(prk, info, length) {
  const key = await hmacKey(prk);
  const out = new Uint8Array(length);
  let t = new Uint8Array(0);
  const counter = new Uint8Array(1);
  for (let i = 0; i < length; i += 32) {
    counter[0] += 1;
    t = await hmac(key, concat(t, info, counter));
    out.set(t.subarray(0, Math.min(32, length - i)), i);
  }
  return out;
}

/**
 * Cifra o payload no formato Web Push (aes128gcm).
 * @param {string|ArrayBuffer|Uint8Array} payload
 * @param {{p256dh: string|Uint8Array, auth: string|Uint8Array}} keys
 * @returns {Promise<Uint8Array>} corpo pronto para o POST
 */
export async function encryptPayload(payload, keys) {
  const uaPublic = keys.p256dh instanceof Uint8Array ? keys.p256dh : fromB64Url(keys.p256dh);
  const authSecret = keys.auth instanceof Uint8Array ? keys.auth : fromB64Url(keys.auth);

  if (uaPublic.length !== 65) throw new Error('p256dh inválido (esperado 65 bytes)');
  if (authSecret.length < 16) throw new Error('auth inválido (esperado >= 16 bytes)');

  const plain = typeof payload === 'string' ? TE.encode(payload)
    : (payload instanceof Uint8Array ? payload : new Uint8Array(payload));

  // par de chaves efêmero do remetente
  const ephemeral = await cryptoApi.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']
  );
  const asPublic = new Uint8Array(await cryptoApi.subtle.exportKey('raw', ephemeral.publicKey));

  const uaPublicKey = await cryptoApi.subtle.importKey(
    'raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []
  );
  const sharedSecret = new Uint8Array(
    await cryptoApi.subtle.deriveBits({ name: 'ECDH', public: uaPublicKey }, ephemeral.privateKey, 256)
  );

  // PRK_0 e PRK_key
  const prk0 = await hkdfExtract(authSecret, sharedSecret);
  const prkKey = await hkdfExpand(
    prk0,
    concat(TE.encode('WebPush: info\0'), uaPublic, asPublic),
    32
  );

  // CEK e NONCE (o salt é o mesmo do cabeçalho)
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const prk = await hkdfExtract(salt, prkKey);
  const cek = await hkdfExpand(prk, TE.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfExpand(prk, TE.encode('Content-Encoding: nonce\0'), 12);

  // texto claro: payload + delimitador 0x02 (último registro)
  const padded = concat(plain, new Uint8Array([0x02]));
  const cekKey = await cryptoApi.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const cipher = new Uint8Array(
    await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, cekKey, padded)
  );

  // cabeçalho: salt | rs (big-endian!) | idlen | chave publica do remetente
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const header = concat(salt, rs, new Uint8Array([asPublic.length]), asPublic);

  return concat(header, cipher);
}

/**
 * Cria o JWT VAPID (ES256) para o header Authorization.
 */
export async function createVapidJwt(privateKey, audience, subject, ttlSeconds = 12 * 60 * 60) {
  const header = { alg: 'ES256', typ: 'JWT' };
  const payload = {
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    sub: subject.startsWith('mailto:') ? subject : `mailto:${subject}`
  };
  const encHeader = toB64Url(TE.encode(JSON.stringify(header)));
  const encPayload = toB64Url(TE.encode(JSON.stringify(payload)));
  const content = `${encHeader}.${encPayload}`;
  const signature = new Uint8Array(
    await cryptoApi.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' }, privateKey, TE.encode(content)
    )
  );
  return `${content}.${toB64Url(signature)}`;
}

/**
 * Importa as chaves VAPID (publica raw, privada PKCS#8) em CryptoKeys.
 */
export async function importVapidKeys(publicKeyB64, privateKeyB64) {
  const publicKey = await cryptoApi.subtle.importKey(
    'raw', fromB64Url(publicKeyB64), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']
  );
  const privateKey = await cryptoApi.subtle.importKey(
    'pkcs8', fromB64Url(privateKeyB64), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']
  );
  return { publicKey, privateKey };
}

/**
 * Gera um par de chaves VAPID (ECDSA P-256).
 */
export async function generateVapidKeys() {
  return cryptoApi.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']
  );
}

/**
 * Serializa as chaves VAPID: publica em raw, privada em PKCS#8 (base64url).
 */
export async function serializeVapidKeys(keyPair) {
  const publicKey = await cryptoApi.subtle.exportKey('raw', keyPair.publicKey);
  const privateKey = await cryptoApi.subtle.exportKey('pkcs8', keyPair.privateKey);
  return { publicKey: toB64Url(publicKey), privateKey: toB64Url(privateKey) };
}
