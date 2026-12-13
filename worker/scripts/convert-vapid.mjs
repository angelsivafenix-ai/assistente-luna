/* Converte a chave privada VAPID do formato "raw" (escalar de 32 bytes,
   como o web-push/node gera) para PKCS#8 (base64url), que é o formato
   esperado pela Web Crypto API (importKey 'pkcs8').

   Usa o JWK do Node para montar a chave -> export DER, o que evita
   qualquer erro manual no encoding ASN.1.

   Uso: node scripts/convert-vapid.mjs [arquivo-vapid.json]
*/
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const file = process.argv[2] || path.join(os.homedir(), '.config', 'luna-push', 'vapid.json');
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));

function b64urlToBuf(s) {
  return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}
function bufToB64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const priv = b64urlToBuf(raw.privateKey);
const pub = b64urlToBuf(raw.publicKey);

if (priv.length !== 32) {
  console.error(`erro: chave privada com ${priv.length} bytes (esperado 32 = escalar raw)`);
  process.exit(1);
}
if (pub.length !== 65 || pub[0] !== 0x04) {
  console.error(`erro: chave publica invalida (${pub.length} bytes)`);
  process.exit(1);
}

// JWK EC P-256: d = escalar, x/y = coordenadas da publica
const jwk = {
  kty: 'EC',
  crv: 'P-256',
  d: bufToB64url(priv),
  x: bufToB64url(pub.subarray(1, 33)),
  y: bufToB64url(pub.subarray(33, 65))
};

const key = crypto.createPrivateKey({ key: jwk, format: 'jwk' });
const pkcs8 = key.export({ format: 'der', type: 'pkcs8' });

// confere: assina e verifica com a chave publica
const check = crypto.createSign('SHA256');
check.update('teste-luna');
const sig = check.sign(key);
const ver = crypto.createVerify('SHA256');
ver.update('teste-luna');
if (!ver.verify(crypto.createPublicKey(key), sig)) {
  console.error('erro: a chave convertida nao valida a assinatura');
  process.exit(1);
}

const out = {
  publicKey: raw.publicKey,
  privateKey: bufToB64url(pkcs8),
  privateKeyRaw: raw.privateKey
};

console.log(JSON.stringify(out, null, 2));
