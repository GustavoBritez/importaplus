import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const iconBase64 = fs.readFileSync(path.join(root, 'public/admin-icons/icon-192.png')).toString('base64');
const iconDataUri = `data:image/png;base64,${iconBase64}`;

// Reutilizar exactamente las tablas P_ORIG y S_ORIG ya verificadas contra pi en bcryptPure.js
const bcryptServerSrc = fs.readFileSync(path.join(root, 'src/server/admin/bcryptPure.js'), 'utf8');
const pMatch = bcryptServerSrc.match(/const P_ORIG = new Int32Array\(\[[\s\S]*?\]\);/);
const sMatch = bcryptServerSrc.match(/const S_ORIG = new Int32Array\(\[[\s\S]*?\]\);/);
if (!pMatch || !sMatch) {
  throw new Error('No se encontraron P_ORIG o S_ORIG en src/server/admin/bcryptPure.js');
}

const standaloneHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>IMPORTA+ Admin</title>
  <link rel="icon" type="image/png" href="${iconDataUri}" />
  <link rel="apple-touch-icon" href="${iconDataUri}" />
  <style>
    :root {
      --sidebar: #2E0510;
      --brand: #530618;
      --brand-hover: #731028;
      --brand-tint: #FFF8F9;
      --brand-border: #F0D4DA;
      --bg: #F5F5F7;
      --card: #FFFFFF;
      --border: #E5E7EB;
      --ink: #1D1D1F;
      --muted: #6E6E73;
      --green: #059669;
      --red: #DC2626;
      --amber: #D97706;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, Roboto, sans-serif;
      background: var(--bg); color: var(--ink);
      -webkit-font-smoothing: antialiased;
    }
    button, input, select, textarea { font-family: inherit; }
    .hidden { display: none !important; }
    .login-wrap {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      padding: 20px; background: linear-gradient(135deg, #2E0510 0%, #530618 52%, #2E0510 100%);
    }
    .login-card {
      width: 100%; max-width: 420px; background: #fff; border-radius: 24px;
      padding: 32px; box-shadow: 0 24px 60px rgba(0,0,0,0.35);
    }
    .login-head { text-align: center; margin-bottom: 24px; }
    .login-head img { width: 64px; height: 64px; border-radius: 16px; box-shadow: 0 8px 20px rgba(83,6,24,0.25); }
    .login-head h1 { margin: 14px 0 4px; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .login-head p { margin: 0; font-size: 13px; color: var(--muted); }
    .field { margin-bottom: 14px; }
    .field label {
      display: block; font-size: 11px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.05em; color: var(--muted); margin-bottom: 6px;
    }
    .input, .select, .textarea {
      width: 100%; padding: 10px 13px; border-radius: 12px; border: 1px solid var(--border);
      background: #FAFAFB; color: var(--ink); font-size: 14px; outline: none; transition: 0.15s;
    }
    .input:focus, .select:focus, .textarea:focus {
      border-color: var(--brand); background: #fff; box-shadow: 0 0 0 3px rgba(83,6,24,0.12);
    }
    .input:disabled { background: #F0F1F4; color: var(--muted); }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      padding: 10px 16px; border-radius: 12px; border: 1px solid transparent;
      font-size: 13px; font-weight: 600; cursor: pointer; transition: 0.15s; text-decoration: none;
    }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-primary { background: var(--brand); color: #fff; }
    .btn-primary:hover:not(:disabled) { background: var(--brand-hover); }
    .btn-secondary { background: #fff; color: var(--ink); border-color: var(--border); }
    .btn-secondary:hover:not(:disabled) { background: var(--bg); }
    .btn-soft { background: var(--brand-tint); color: var(--brand); border-color: var(--brand-border); }
    .btn-soft:hover:not(:disabled) { background: #FFECEF; }
    .btn-green { background: var(--green); color: #fff; }
    .btn-green:hover:not(:disabled) { background: #047857; }
    .btn-danger { background: #FEF2F2; color: #B91C1C; border-color: #FECACA; }
    .btn-danger:hover:not(:disabled) { background: #FEE2E2; }
    .btn-sm { padding: 6px 11px; font-size: 12px; border-radius: 9px; }
    .btn-full { width: 100%; }

    /* Shell */
    .shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: 256px; background: var(--sidebar); color: #fff; display: flex; flex-direction: column;
      flex-shrink: 0; position: sticky; top: 0; height: 100vh;
    }
    .sb-brand {
      display: flex; align-items: center; gap: 12px; padding: 18px 18px; border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .sb-brand img { width: 40px; height: 40px; border-radius: 11px; }
    .sb-brand strong { display: block; font-size: 14px; font-weight: 800; }
    .sb-brand span { display: block; font-size: 11px; color: rgba(255,255,255,0.65); }
    .sb-nav { flex: 1; padding: 14px 10px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
    .nav-btn {
      width: 100%; text-align: left; padding: 10px 13px; border-radius: 11px; border: none;
      background: transparent; color: rgba(255,255,255,0.78); font-size: 13.5px; font-weight: 500;
      cursor: pointer; display: flex; align-items: center; justify-content: space-between; transition: 0.15s;
    }
    .nav-btn:hover { background: rgba(255,255,255,0.1); color: #fff; }
    .nav-btn.active { background: var(--brand-hover); color: #fff; font-weight: 600; }
    .sb-foot { padding: 14px; border-top: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; gap: 8px; }
    .sb-user { background: rgba(255,255,255,0.07); padding: 9px 11px; border-radius: 11px; }
    .sb-user strong { display: block; font-size: 12.5px; }
    .sb-user span { display: block; font-size: 11px; color: rgba(255,255,255,0.6); }

    .main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      position: sticky; top: 0; z-index: 20; background: rgba(255,255,255,0.92); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border); padding: 12px 24px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .content { padding: 24px; max-width: 1300px; width: 100%; margin: 0 auto; }
    .pill {
      display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
      font-size: 11.5px; font-weight: 700;
    }
    .pill-green { background: #ECFDF5; color: #047857; }
    .pill-red { background: #FEF2F2; color: #B91C1C; }
    .pill-gray { background: #F3F4F6; color: #4B5563; }
    .pill-brand { background: var(--brand-tint); color: var(--brand); }
    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

    .toast {
      margin: 14px 24px 0; padding: 12px 16px; border-radius: 12px; font-size: 13.5px; font-weight: 500;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .toast-ok { background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; }
    .toast-err { background: #FEF2F2; border: 1px solid #FECACA; color: #991B1B; }

    .page-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
    .page-head h2 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
    .page-head p { margin: 3px 0 0; font-size: 13px; color: var(--muted); }

    .grid-2 { display: grid; grid-template-columns: 1.2fr 1fr; gap: 18px; align-items: start; }
    .grid-even { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .row-3-1 { display: grid; grid-template-columns: 3fr 1fr; gap: 12px; }
    .card {
      background: var(--card); border: 1px solid var(--border); border-radius: 18px;
      padding: 18px; box-shadow: 0 2px 8px rgba(0,0,0,0.03);
    }
    .card h3 { margin: 0 0 12px; font-size: 15px; font-weight: 700; }

    .list-box { border: 1px solid #F0F2F5; border-radius: 12px; overflow: hidden; }
    .list-item {
      width: 100%; display: flex; align-items: center; gap: 12px; padding: 11px 13px;
      background: #fff; border: none; border-bottom: 1px solid #F0F2F5; text-align: left; cursor: pointer;
    }
    .list-item:last-child { border-bottom: none; }
    .list-item:hover { background: #FAFAFB; }
    .list-item.selected { background: #FFF0F3; }
    .avatar { width: 46px; height: 46px; border-radius: 11px; object-fit: cover; border: 1px solid var(--border); flex-shrink: 0; }
    .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      text-align: left; padding: 10px 12px; background: #F8F9FB; color: var(--muted);
      font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #F0F2F5;
    }
    td { padding: 10px 12px; border-bottom: 1px solid #F0F2F5; vertical-align: middle; }
    tr:hover td { background: #FAFAFB; }
    tr.selected td { background: #FFF0F3; }

    .tabs { display: inline-flex; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 4px; gap: 4px; }
    .tab-btn {
      padding: 7px 13px; border: none; border-radius: 8px; background: transparent;
      font-size: 12px; font-weight: 600; color: var(--muted); cursor: pointer;
    }
    .tab-btn.active { background: var(--brand); color: #fff; }

    .alert-box { padding: 16px; border-radius: 14px; font-size: 13px; white-space: pre-line; line-height: 1.5; }
    .alert-ok { background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; }
    .alert-err { background: #FEF2F2; border: 1px solid #FECACA; color: #991B1B; }

    .modal-bg {
      position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,0.52); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-card {
      width: 100%; max-width: 480px; background: #fff; border-radius: 20px; padding: 24px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.3);
    }
    .menu-toggle { display: none; }
    @media (max-width: 960px) {
      .grid-2, .grid-even { grid-template-columns: 1fr; }
      .sidebar { position: fixed; left: 0; top: 0; bottom: 0; z-index: 50; transform: translateX(-100%); transition: 0.2s; }
      .sidebar.open { transform: translateX(0); }
      .menu-toggle { display: inline-flex; }
      .content { padding: 16px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>

  <script>
  (function () {
    'use strict';

    // ==================== CONFIG SUPABASE OFICIAL ====================
    const SUPABASE_URL = 'https://exqyupuliqxsxejgouho.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_HPs_CdVHnpT1PqyRUwfz9Q_g5rBulj_';
    const ICON_DATA_URI = ${JSON.stringify(iconDataUri)};

    // ==================== PURE-JS SHA-256 (Funciona en file://) ====================
    function sha256Hex(str) {
      const K = new Uint32Array([
        0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
        0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
        0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
        0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
        0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
        0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
        0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
        0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
      ]);
      const msg = new TextEncoder().encode(String(str == null ? '' : str));
      const bitLen = msg.length * 8;
      const paddedLen = (((msg.length + 9 + 63) >> 6) << 6);
      const buf = new Uint8Array(paddedLen);
      buf.set(msg);
      buf[msg.length] = 0x80;
      const dv = new DataView(buf.buffer);
      dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
      dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

      let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
      let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
      const W = new Uint32Array(64);
      const rotr = (x, n) => (x >>> n) | (x << (32 - n));

      for (let off = 0; off < paddedLen; off += 64) {
        for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4, false);
        for (let i = 16; i < 64; i++) {
          const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
          const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
          W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
        }
        let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
        for (let i = 0; i < 64; i++) {
          const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
          const ch = (e & f) ^ (~e & g);
          const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
          const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
          const maj = (a & b) ^ (a & c) ^ (b & c);
          const t2 = (S0 + maj) >>> 0;
          h = g; g = f; f = e; e = (d + t1) >>> 0;
          d = c; c = b; b = a; a = (t1 + t2) >>> 0;
        }
        h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
      }
      return [h0,h1,h2,h3,h4,h5,h6,h7].map(v => v.toString(16).padStart(8, '0')).join('');
    }

    function randomUuid() {
      if (crypto && crypto.randomUUID) return crypto.randomUUID();
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
    }

    // ==================== PURE-JS OPENBSD BCRYPT ($2a$11$) ====================
    const B64 = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const B64_IDX = new Int8Array(128).fill(-1);
    for (let i = 0; i < B64.length; i++) B64_IDX[B64.charCodeAt(i)] = i;
    ${pMatch[0]}
    ${sMatch[0]}
    const C_ORIG = new Int32Array([0x4f727068|0,0x65616e42|0,0x65686f6c|0,0x64657253|0,0x63727944|0,0x6f756274|0]);

    function b64Enc(bytes, len) {
      let off = 0, rs = '';
      while (off < len) {
        const c1 = bytes[off++] & 0xff;
        rs += B64[(c1 >> 2) & 0x3f];
        let r1 = (c1 & 0x03) << 4;
        if (off >= len) { rs += B64[r1 & 0x3f]; break; }
        const c2 = bytes[off++] & 0xff;
        r1 |= (c2 >> 4) & 0x0f; rs += B64[r1 & 0x3f];
        let r2 = (c2 & 0x0f) << 2;
        if (off >= len) { rs += B64[r2 & 0x3f]; break; }
        const c3 = bytes[off++] & 0xff;
        r2 |= (c3 >> 6) & 0x03; rs += B64[r2 & 0x3f] + B64[c3 & 0x3f];
      }
      return rs;
    }
    function b64Dec(str, maxolen) {
      const out = new Uint8Array(maxolen); let off = 0, olen = 0;
      const c64 = ch => { const k = ch.charCodeAt(0); return k < 128 ? B64_IDX[k] : -1; };
      while (off < str.length - 1 && olen < maxolen) {
        const c1 = c64(str[off++]), c2 = c64(str[off++]); if (c1 < 0 || c2 < 0) break;
        out[olen++] = ((c1 << 2) | ((c2 & 0x30) >> 4)) & 0xff;
        if (olen >= maxolen || off >= str.length) break;
        const c3 = c64(str[off++]); if (c3 < 0) break;
        out[olen++] = (((c2 & 0x0f) << 4) | ((c3 & 0x3c) >> 2)) & 0xff;
        if (olen >= maxolen || off >= str.length) break;
        const c4 = c64(str[off++]); if (c4 < 0) break;
        out[olen++] = (((c3 & 0x03) << 6) | c4) & 0xff;
      }
      return out;
    }
    function s2w(data, op) {
      let w = 0, o = op.v;
      for (let i = 0; i < 4; i++) { w = (w << 8) | (data[o] & 0xff); o = (o + 1) % data.length; }
      op.v = o; return w | 0;
    }
    function enc(P, S, lr, off) {
      let l = lr[off] ^ P[0], r = lr[off + 1];
      for (let i = 0; i < 16; i += 2) {
        let n = S[(l >>> 24) & 0xff];
        n = (n + S[0x100 | ((l >>> 16) & 0xff)]) | 0;
        n ^= S[0x200 | ((l >>> 8) & 0xff)];
        n = (n + S[0x300 | (l & 0xff)]) | 0;
        r ^= n ^ P[i + 1];
        n = S[(r >>> 24) & 0xff];
        n = (n + S[0x100 | ((r >>> 16) & 0xff)]) | 0;
        n ^= S[0x200 | ((r >>> 8) & 0xff)];
        n = (n + S[0x300 | (r & 0xff)]) | 0;
        l ^= n ^ P[i + 2];
      }
      lr[off] = r ^ P[17]; lr[off + 1] = l;
    }
    function ks(P, S, key) {
      const ko = { v: 0 }; for (let i = 0; i < 18; i++) P[i] ^= s2w(key, ko);
      const lr = new Int32Array(2);
      for (let i = 0; i < 18; i += 2) { enc(P, S, lr, 0); P[i] = lr[0]; P[i + 1] = lr[1]; }
      for (let i = 0; i < 1024; i += 2) { enc(P, S, lr, 0); S[i] = lr[0]; S[i + 1] = lr[1]; }
    }
    function eks(P, S, data, key) {
      const ko = { v: 0 }, d0 = { v: 0 }; for (let i = 0; i < 18; i++) P[i] ^= s2w(key, ko);
      const lr = new Int32Array(2);
      for (let i = 0; i < 18; i += 2) { lr[0] ^= s2w(data, d0); lr[1] ^= s2w(data, d0); enc(P, S, lr, 0); P[i] = lr[0]; P[i + 1] = lr[1]; }
      for (let i = 0; i < 1024; i += 2) { lr[0] ^= s2w(data, d0); lr[1] ^= s2w(data, d0); enc(P, S, lr, 0); S[i] = lr[0]; S[i + 1] = lr[1]; }
    }
    function bcryptCrypt(pwBytes, saltBytes, logRounds) {
      const P = new Int32Array(P_ORIG), S = new Int32Array(S_ORIG), rounds = 1 << logRounds;
      eks(P, S, saltBytes, pwBytes);
      for (let i = 0; i < rounds; i++) { ks(P, S, pwBytes); ks(P, S, saltBytes); }
      const cdata = new Int32Array(C_ORIG);
      for (let i = 0; i < 64; i++) for (let j = 0; j < 6; j += 2) enc(P, S, cdata, j);
      const out = new Uint8Array(24);
      for (let i = 0; i < 6; i++) {
        out[i*4] = (cdata[i] >>> 24) & 0xff; out[i*4+1] = (cdata[i] >>> 16) & 0xff;
        out[i*4+2] = (cdata[i] >>> 8) & 0xff; out[i*4+3] = cdata[i] & 0xff;
      }
      return out;
    }
    function pwToBytes(pw) {
      const u = new TextEncoder().encode(String(pw == null ? '' : pw));
      const t = u.length >= 72 ? u.subarray(0, 72) : u;
      const out = new Uint8Array(t.length < 72 ? t.length + 1 : 72);
      out.set(t); return out;
    }
    function hashBcrypt(pw, workFactor = 11) {
      const salt = new Uint8Array(16); crypto.getRandomValues(salt);
      const dig = bcryptCrypt(pwToBytes(pw), salt, workFactor);
      return '$2a$' + String(workFactor).padStart(2, '0') + '$' + b64Enc(salt, 16) + b64Enc(dig, 23);
    }
    function verifyBcrypt(pw, stored) {
      const m = /^\\$(2[abxy]?)\\$(\\d{2})\\$([./A-Za-z0-9]{22})([./A-Za-z0-9]{31})$/.exec(String(stored || '').trim());
      if (!m) return false;
      const salt = b64Dec(m[3], 16);
      const dig = bcryptCrypt(pwToBytes(pw), salt, parseInt(m[2], 10));
      return ('$' + m[1] + '$' + m[2] + '$' + m[3] + b64Enc(dig, 23)) === m[0];
    }

    // ==================== DVH / DVV & VALIDACIONES ====================
    const EMAIL_RE = /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/;
    function esUrlImagenSegura(raw) {
      const s = String(raw || '').trim();
      if (!s || s.length > 200000) return false;
      if (/^data:image\\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(s)) return true;
      try {
        const u = new URL(s);
        if (u.protocol !== 'https:') return false;
        const h = u.hostname.toLowerCase();
        if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
        return true;
      } catch { return false; }
    }
    function normalizarMaps(rawUrl, nombre = '', lat = null, lng = null) {
      let url = String(rawUrl || '').trim();
      if (url) {
        if (/^google\\./i.test(url)) return 'https://www.' + url;
        if (/^(www\\.google\\.|maps\\.google\\.|maps\\.app\\.goo\\.gl)/i.test(url)) return 'https://' + url;
        return url;
      }
      if (lat !== null && lat !== '' && lng !== null && lng !== '') {
        return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lat + ',' + lng);
      }
      if (nombre) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(nombre.trim());
      return 'https://www.google.com/maps';
    }
    const dvhAdmin = u => sha256Hex(String(u.username||'').trim().toLowerCase() + '|' + String(u.password_hash||'').trim() + '|' + (u.activo ? '1' : '0'));
    const dvhOp = f => sha256Hex(String(f.id||'').toLowerCase() + '|' + String(f.nombre||'').trim() + '|' + String(f.imagen_url||'').trim() + '|' + String(f.whatsapp||'').trim() + '|' + String(f.email||'').trim() + '|' + Number(f.orden ?? 1) + '|' + (f.activo ? '1' : '0'));
    const dvhPuerto = p => sha256Hex(String(p.id||'').toLowerCase() + '|' + String(p.nombre||'').trim() + '|' + String(p.via_ingreso||'').trim() + '|' + String(p.provincia||'').trim() + '|' + String(p.codigo_sim||'').trim() + '|' + String(p.operador||'').trim());
    function dvvFrom(list) {
      const ord = list.map(x => String(x || '').trim()).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      return sha256Hex(ord.length ? ord.join('|') : 'EMPTY');
    }
    function verificarDV(db) {
      const alts = [];
      const map = new Map((db.digito_verificador || []).map(d => [String(d.tabla_nombre||'').toLowerCase(), d]));
      function checkTable(name, rows, getPk, calc) {
        const reg = map.get(name);
        const dvhs = [];
        for (const r of rows) {
          const c = calc(r); dvhs.push(c);
          if (String(r.dvh || '').trim().toLowerCase() !== c) {
            alts.push('⚠ [DVH HORIZONTAL SALTÓ] Tabla ' + name + ' · Registro [' + getPk(r) + ']');
          }
        }
        if (!reg) { alts.push('⚠ [DVV FALTANTE] Tabla ' + name); return; }
        const realDvv = dvvFrom(dvhs);
        if (String(reg.dvv || '').trim().toLowerCase() !== realDvv || Number(reg.cantidad_registros) !== rows.length) {
          alts.push('⚠ [DVV VERTICAL SALTÓ] Tabla ' + name + ' (esperado ' + reg.cantidad_registros + ', actual ' + rows.length + ')');
        }
      }
      checkTable('admin_usuarios', db.admin_usuarios || [], u => u.username, dvhAdmin);
      checkTable('forwarders', db.forwarders || [], f => f.id, dvhOp);
      if (map.has('despachantes')) checkTable('despachantes', db.despachantes || [], d => d.id, dvhOp);
      checkTable('puertos_aduanas', db.puertos_aduanas || [], p => p.id, dvhPuerto);
      for (const [tn, cnt] of [['paises', db.total_paises], ['ncm_catalogo', db.total_ncm]]) {
        const reg = map.get(tn);
        if (reg && typeof cnt === 'number' && Number(reg.cantidad_registros) !== cnt) {
          alts.push('⚠ [DVV VERTICAL SALTÓ] Tabla ' + tn + ' (esperado ' + reg.cantidad_registros + ', actual ' + cnt + ')');
        }
      }
      return {
        salto: alts.length > 0,
        alteraciones: alts,
        texto: alts.length ? alts.join('\\n') : 'Integridad verificada correctamente: todos los DVH y DVV coinciden con Supabase.'
      };
    }
    function recalcularDV(db, actor) {
      for (const u of db.admin_usuarios) u.dvh = dvhAdmin(u);
      for (const f of db.forwarders) f.dvh = dvhOp(f);
      for (const d of db.despachantes) d.dvh = dvhOp(d);
      for (const p of db.puertos_aduanas) p.dvh = dvhPuerto(p);
      const now = new Date().toISOString();
      const keep = (db.digito_verificador || []).filter(x => ['paises', 'ncm_catalogo'].includes(String(x.tabla_nombre||'').toLowerCase()));
      db.digito_verificador = [
        { tabla_nombre: 'admin_usuarios', dvv: dvvFrom(db.admin_usuarios.map(x=>x.dvh)), cantidad_registros: db.admin_usuarios.length, updated_at: now, updated_by: actor,
          snapshot_control: db.admin_usuarios.map(u => ({ pk: u.username, dvh: u.dvh, campos: { username: u.username, password_hash: String(u.password_hash||'').slice(0,15)+'...', activo: String(Boolean(u.activo)) } })) },
        { tabla_nombre: 'forwarders', dvv: dvvFrom(db.forwarders.map(x=>x.dvh)), cantidad_registros: db.forwarders.length, updated_at: now, updated_by: actor,
          snapshot_control: db.forwarders.map(f => ({ pk: String(f.id).toLowerCase(), dvh: f.dvh, campos: { nombre: f.nombre, imagen_url: f.imagen_url, whatsapp: f.whatsapp, email: f.email, orden: String(f.orden), activo: String(Boolean(f.activo)) } })) },
        { tabla_nombre: 'despachantes', dvv: dvvFrom(db.despachantes.map(x=>x.dvh)), cantidad_registros: db.despachantes.length, updated_at: now, updated_by: actor,
          snapshot_control: db.despachantes.map(d => ({ pk: String(d.id).toLowerCase(), dvh: d.dvh, campos: { nombre: d.nombre, imagen_url: d.imagen_url, whatsapp: d.whatsapp, email: d.email, orden: String(d.orden), activo: String(Boolean(d.activo)) } })) },
        { tabla_nombre: 'puertos_aduanas', dvv: dvvFrom(db.puertos_aduanas.map(x=>x.dvh)), cantidad_registros: db.puertos_aduanas.length, updated_at: now, updated_by: actor,
          snapshot_control: db.puertos_aduanas.map(p => ({ pk: String(p.id).toLowerCase(), dvh: p.dvh, campos: { nombre: p.nombre, via_ingreso: p.via_ingreso, provincia: p.provincia, codigo_sim: p.codigo_sim||'', operador: p.operador||'' } })) },
        ...keep
      ];
    }

    // ==================== RBAC COMPOSITE ====================
    function resolveCompCodes(store, id, vis = new Set()) {
      const k = String(id || '').toLowerCase(); const set = new Set();
      if (!k || vis.has(k)) return set; vis.add(k);
      const p = (store.Permisos || []).find(x => String(x.Id).toLowerCase() === k);
      if (p) { set.add(p.Codigo); return set; }
      const f = (store.Familias || []).find(x => String(x.Id).toLowerCase() === k);
      if (f) for (const h of f.HijosIds || []) for (const c of resolveCompCodes(store, h, new Set(vis))) set.add(c);
      return set;
    }
    function famContains(store, famId, targetId, vis = new Set()) {
      const a = String(famId||'').toLowerCase(), b = String(targetId||'').toLowerCase();
      if (a === b) return true; if (vis.has(a)) return false; vis.add(a);
      const f = (store.Familias || []).find(x => String(x.Id).toLowerCase() === a);
      if (!f) return false;
      return (f.HijosIds || []).some(h => String(h).toLowerCase() === b || famContains(store, h, b, vis));
    }
    function getUserProfile(store, username, perfilId) {
      if (!store) return null;
      if (perfilId) { const f = (store.Perfiles||[]).find(p => String(p.Id).toLowerCase() === String(perfilId).toLowerCase()); if (f) return f; }
      const uLow = String(username||'').toLowerCase();
      const mk = Object.keys(store.PerfilPorUsuario||{}).find(k => k.toLowerCase() === uLow);
      if (mk) { const f = (store.Perfiles||[]).find(p => String(p.Id).toLowerCase() === String(store.PerfilPorUsuario[mk]).toLowerCase()); if (f) return f; }
      return uLow === 'admin' ? (store.Perfiles||[]).find(p => p.Nombre.toLowerCase() === 'administrador') : null;
    }
    function isAdminUser(store, u) {
      if (!u) return false;
      if (String(u.username||'').toLowerCase() === 'admin') return true;
      const p = getUserProfile(store, u.username, u.perfil_id);
      return Boolean(p && String(p.Nombre||'').toLowerCase() === 'administrador');
    }
    function getEffectiveButtons(store, u) {
      if (isAdminUser(store, u)) return new Set((store.Permisos || []).map(p => p.Codigo.toLowerCase()));
      const p = getUserProfile(store, u.username, u.perfil_id);
      const set = new Set();
      if (p) for (const cid of p.ComponentesAsignadosIds || []) for (const c of resolveCompCodes(store, cid)) set.add(c.toLowerCase());
      return set;
    }

    // ==================== SUPABASE RPC CLIENT ====================
    async function rpcCall(fn, args) {
      const res = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(args)
      });
      const txt = await res.text();
      if (!res.ok) {
        let msg = txt; try { msg = JSON.parse(txt).message || txt; } catch {}
        throw new Error('Supabase (' + res.status + '): ' + msg);
      }
      return JSON.parse(txt);
    }

    // ==================== ESTADO DE APLICACIÓN ====================
    const S = {
      creds: null, // { username, password }
      user: null,
      db: null,
      rbac: null,
      dv: null,
      perms: new Set(),
      esAdmin: false,
      section: 'forwarders',
      busy: false,
      toast: null,
      mobileOpen: false,
      loginErr: '',
      attempts: {},
      fwdForm: null,
      despForm: null,
      ptoForm: null,
      userForm: { mode: 'create', id: '', dni: '', nombre: '', apellido: '', username: '', perfil_id: '' },
      genPass: '',
      rbacTab: 'perfiles',
      selPerfilId: '',
      selFamId: '',
      backupInspect: null,
      backupRaw: '',
      backupName: '',
      modal: null // 'dv' | 'ownPass' | { type:'resetPass', user }
    };

    const hasPerm = code => S.esAdmin || S.perms.has(String(code || '').toLowerCase());
    const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

    function notify(type, text) {
      S.toast = { type, text };
      render();
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => { S.toast = null; render(); }, 5500);
    }

    function hydrateFromRpc(data) {
      S.db = {
        admin_usuarios: data.admin_usuarios || [],
        forwarders: (data.forwarders || []).sort((a,b) => Number(a.orden) - Number(b.orden)),
        despachantes: (data.despachantes || []).sort((a,b) => Number(a.orden) - Number(b.orden)),
        puertos_aduanas: (data.puertos_aduanas || []).map(p => ({ ...p, google_maps_url: normalizarMaps(p.google_maps_url, p.nombre, p.latitud, p.longitud) })).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre))),
        digito_verificador: data.digito_verificador || [],
        total_paises: data.total_paises || 0,
        total_ncm: data.total_ncm || 0,
        whatsapp: data.whatsapp_trabaja_con_nosotros || '+5491143218800'
      };
      S.rbac = data.rbac_store || { SchemaVersion: 2, Permisos: [], Familias: [], Perfiles: [], PerfilPorUsuario: {}, FichasUsuarios: [] };
      S.user = S.db.admin_usuarios.find(u => u.username.toLowerCase() === S.creds.username.toLowerCase());
      S.esAdmin = isAdminUser(S.rbac, S.user);
      S.perms = getEffectiveButtons(S.rbac, S.user);
      S.dv = verificarDV(S.db);
      if (!S.selPerfilId && S.rbac.Perfiles[0]) S.selPerfilId = S.rbac.Perfiles[0].Id;
      if (!S.selFamId && S.rbac.Familias[0]) S.selFamId = S.rbac.Familias[0].Id;
      if (!S.userForm.perfil_id && S.rbac.Perfiles[0]) S.userForm.perfil_id = S.rbac.Perfiles[0].Id;
      resetOpForm('forwarders', false);
      resetOpForm('despachantes', false);
      if (!S.ptoForm) resetPtoForm(false);
    }

    function resetOpForm(kind, force = true) {
      const list = kind === 'forwarders' ? (S.db?.forwarders || []) : (S.db?.despachantes || []);
      const nextOrd = list.reduce((m, x) => Math.max(m, Number(x.orden || 0)), 0) + 1;
      const blank = { id: '', nombre: '', orden: nextOrd, whatsapp: '+54911', email: '', imagen_url: '', activo: true };
      if (kind === 'forwarders') { if (force || !S.fwdForm) S.fwdForm = blank; }
      else { if (force || !S.despForm) S.despForm = blank; }
    }
    function resetPtoForm(force = true) {
      if (force || !S.ptoForm) S.ptoForm = { id: '', nombre: '', via_ingreso: 'MARITIMA_FLUVIAL', provincia: '', codigo_sim: '', operador: '', infraestructura: '', latitud: '', longitud: '', google_maps_url: '' };
    }

    async function syncAll(okMsg, newCreds) {
      S.busy = true; render();
      try {
        recalcularDV(S.db, S.user.username);
        const payload = {
          forwarders: S.db.forwarders,
          despachantes: S.db.despachantes,
          puertos_aduanas: S.db.puertos_aduanas,
          admin_usuarios: S.db.admin_usuarios,
          rbac_store: S.rbac,
          digito_verificador: S.db.digito_verificador.filter(d => !['paises','ncm_catalogo'].includes(String(d.tabla_nombre).toLowerCase()))
        };
        await rpcCall('admin_rpc_sincronizar_estado', {
          p_username: S.creds.username,
          p_password: S.creds.password,
          p_payload: payload
        });
        if (newCreds) S.creds = newCreds;
        const fresh = await rpcCall('admin_rpc_obtener_estado', { p_username: S.creds.username, p_password: S.creds.password });
        if (fresh.status === 'OK') hydrateFromRpc(fresh);
        notify('ok', okMsg + ' Sincronizado con Supabase Cloud.');
        return true;
      } catch (e) {
        notify('err', e.message);
        return false;
      } finally {
        S.busy = false; render();
      }
    }

    function optimizeImage(file) {
      return new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        rd.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Imagen no válida.'));
          img.onload = () => {
            const side = Math.min(img.width, img.height);
            const t = Math.min(480, side);
            const c = document.createElement('canvas'); c.width = t; c.height = t;
            const g = c.getContext('2d');
            g.drawImage(img, Math.floor((img.width-side)/2), Math.floor((img.height-side)/2), side, side, 0, 0, t, t);
            resolve(c.toDataURL('image/jpeg', 0.82));
          };
          img.src = rd.result;
        };
        rd.readAsDataURL(file);
      });
    }

    // ==================== ACCIONES UI ====================
    window.A = {
      async login(ev) {
        ev.preventDefault();
        const u = document.getElementById('in-user').value.trim();
        const p = document.getElementById('in-pass').value;
        S.loginErr = ''; S.busy = true; render();
        try {
          const res = await rpcCall('admin_rpc_obtener_estado', { p_username: u, p_password: p });
          if (res.status === 'NOT_FOUND') { S.loginErr = 'Usuario no existe.'; return; }
          if (res.status === 'INACTIVE') { S.loginErr = 'La cuenta está inactiva. Contacte al Administrador.'; return; }
          if (res.status === 'LOCKED') { S.loginErr = 'Cuenta bloqueada por intentos fallidos. Contacte al Administrador.'; return; }
          if (res.status === 'BAD_PASSWORD') {
            const k = u.toLowerCase(); const n = (S.attempts[k] || 0) + 1; S.attempts[k] = n;
            S.loginErr = 'Contraseña inválida. Intentos: ' + n + '/3.';
            return;
          }
          if (res.status !== 'OK') { S.loginErr = 'Respuesta inesperada de Supabase.'; return; }
          S.creds = { username: u, password: p };
          hydrateFromRpc(res);
          if (S.dv.salto && !S.esAdmin) {
            S.creds = null; S.user = null;
            S.loginErr = '¡ALERTA CRÍTICA! Alteración detectada en la base. Solo un Administrador puede ingresar.';
            return;
          }
          if (S.dv.salto) S.modal = 'dv';
          notify('ok', 'Bienvenido, ' + (S.user.nombre || S.user.username) + '.');
        } catch (e) {
          S.loginErr = e.message;
        } finally {
          S.busy = false; render();
        }
      },
      logout() { S.creds = null; S.user = null; S.db = null; S.modal = null; render(); },
      nav(sec) { S.section = sec; S.mobileOpen = false; render(); },
      async refresh() {
        S.busy = true; render();
        try {
          const res = await rpcCall('admin_rpc_obtener_estado', { p_username: S.creds.username, p_password: S.creds.password });
          if (res.status === 'OK') { hydrateFromRpc(res); notify('ok', 'Datos actualizados desde Supabase Cloud.'); }
        } catch (e) { notify('err', e.message); }
        finally { S.busy = false; render(); }
      },
      selectOp(kind, id) {
        const list = kind === 'forwarders' ? S.db.forwarders : S.db.despachantes;
        const it = list.find(x => x.id === id);
        if (!it) return;
        const copy = { id: it.id, nombre: it.nombre||'', orden: Number(it.orden||1), whatsapp: it.whatsapp||'', email: it.email||'', imagen_url: it.imagen_url||'', activo: it.activo !== false };
        if (kind === 'forwarders') S.fwdForm = copy; else S.despForm = copy;
        render();
      },
      newOp(kind) { resetOpForm(kind, true); render(); },
      async pickImg(kind, input) {
        const f = input.files && input.files[0]; if (!f) return;
        try {
          const uri = await optimizeImage(f);
          if (kind === 'forwarders') S.fwdForm.imagen_url = uri; else S.despForm.imagen_url = uri;
          render();
        } catch (e) { notify('err', e.message); }
      },
      async saveOp(ev, kind) {
        ev.preventDefault();
        const isF = kind === 'forwarders';
        if (!hasPerm(isF ? 'btnGuardarFwd' : 'btnGuardarDesp')) return notify('err', 'Sin permiso para guardar.');
        const f = isF ? S.fwdForm : S.despForm;
        f.nombre = document.getElementById('op-nombre').value.trim();
        f.orden = parseInt(document.getElementById('op-orden').value, 10);
        f.whatsapp = document.getElementById('op-wa').value.trim();
        f.email = document.getElementById('op-email').value.trim();
        f.imagen_url = document.getElementById('op-img').value.trim();
        f.activo = document.getElementById('op-activo').checked;
        if (!f.nombre) return notify('err', 'El nombre es obligatorio.');
        if (isNaN(f.orden) || f.orden < 1 || f.orden > 999) return notify('err', 'El orden debe ser entre 1 y 999.');
        if (!EMAIL_RE.test(f.email)) return notify('err', 'Ingresá un email válido.');
        if (!esUrlImagenSegura(f.imagen_url)) return notify('err', 'Seleccioná una imagen o URL HTTPS válida.');
        const list = isF ? S.db.forwarders : S.db.despachantes;
        const id = f.id || randomUuid();
        const dup = list.find(x => x.id !== id && Number(x.orden) === f.orden);
        if (dup) return notify('err', 'Orden #' + f.orden + ' ya está ocupado por ' + dup.nombre + '.');
        const item = { id, nombre: f.nombre, imagen_url: f.imagen_url, whatsapp: f.whatsapp, email: f.email, orden: f.orden, activo: f.activo, dvh: '' };
        const idx = list.findIndex(x => x.id === id);
        if (idx >= 0) list[idx] = item; else list.push(item);
        const ok = await syncAll((isF ? 'Forwarder' : 'Despachante') + ' "' + f.nombre + '" guardado.');
        if (ok && !f.id) resetOpForm(kind, true);
      },
      async delOp(kind) {
        const isF = kind === 'forwarders';
        const f = isF ? S.fwdForm : S.despForm;
        if (!f.id || !confirm('¿Eliminar "' + f.nombre + '" permanentemente?')) return;
        if (isF) S.db.forwarders = S.db.forwarders.filter(x => x.id !== f.id);
        else S.db.despachantes = S.db.despachantes.filter(x => x.id !== f.id);
        const ok = await syncAll('Registro eliminado.');
        if (ok) resetOpForm(kind, true);
      },
      selectPto(id) {
        const p = S.db.puertos_aduanas.find(x => x.id === id); if (!p) return;
        S.ptoForm = { ...p, latitud: p.latitud ?? '', longitud: p.longitud ?? '' }; render();
      },
      newPto() { resetPtoForm(true); render(); },
      async savePto(ev) {
        ev.preventDefault();
        const p = {
          id: S.ptoForm.id || randomUuid(),
          nombre: document.getElementById('p-nom').value.trim(),
          via_ingreso: document.getElementById('p-via').value,
          provincia: document.getElementById('p-prov').value.trim(),
          codigo_sim: document.getElementById('p-sim').value.trim(),
          operador: document.getElementById('p-op').value.trim(),
          infraestructura: document.getElementById('p-inf').value.trim(),
          latitud: document.getElementById('p-lat').value === '' ? null : Number(document.getElementById('p-lat').value),
          longitud: document.getElementById('p-lng').value === '' ? null : Number(document.getElementById('p-lng').value),
          google_maps_url: document.getElementById('p-maps').value.trim(),
          dvh: ''
        };
        if (!p.nombre || !p.provincia) return notify('err', 'Nombre y Provincia son obligatorios.');
        p.google_maps_url = normalizarMaps(p.google_maps_url, p.nombre, p.latitud, p.longitud);
        const idx = S.db.puertos_aduanas.findIndex(x => x.id === p.id);
        if (idx >= 0) S.db.puertos_aduanas[idx] = p; else S.db.puertos_aduanas.push(p);
        const ok = await syncAll('Puerto "' + p.nombre + '" guardado.');
        if (ok && !S.ptoForm.id) resetPtoForm(true);
      },
      async delPto() {
        if (!S.ptoForm.id || !confirm('¿Eliminar puerto "' + S.ptoForm.nombre + '"?')) return;
        S.db.puertos_aduanas = S.db.puertos_aduanas.filter(x => x.id !== S.ptoForm.id);
        const ok = await syncAll('Puerto eliminado.');
        if (ok) resetPtoForm(true);
      },
      selectUser(id) {
        const u = S.db.admin_usuarios.find(x => x.id === id); if (!u) return;
        const p = getUserProfile(S.rbac, u.username, u.perfil_id);
        S.userForm = { mode: 'edit', id: u.id, dni: String(u.dni||''), nombre: u.nombre||'', apellido: u.apellido||'', username: u.username||'', perfil_id: u.perfil_id || p?.Id || '' };
        render();
      },
      newUser() {
        S.userForm = { mode: 'create', id: '', dni: '', nombre: '', apellido: '', username: '', perfil_id: S.rbac.Perfiles[0]?.Id || '' };
        render();
      },
      async saveUser(ev) {
        ev.preventDefault(); S.genPass = '';
        const dni = parseInt(document.getElementById('u-dni').value, 10);
        const nombre = document.getElementById('u-nom').value.trim();
        const apellido = document.getElementById('u-ape').value.trim();
        const username = document.getElementById('u-usr').value.trim();
        const perfil_id = document.getElementById('u-perf').value;
        if (!nombre || !apellido || username.length < 3) return notify('err', 'Completá Nombre, Apellido y Usuario (mín. 3 letras).');
        if (S.userForm.mode === 'create') {
          if (isNaN(dni) || dni < 10000000 || dni > 99999999) return notify('err', 'El DNI debe tener 8 dígitos.');
          if (S.db.admin_usuarios.some(x => x.username.toLowerCase() === username.toLowerCase())) return notify('err', 'Ese usuario ya existe.');
          const pwd = nombre.replace(/\\s+/g, '') + dni;
          S.db.admin_usuarios.push({
            id: randomUuid(), dni, nombre, apellido, username,
            password_hash: hashBcrypt(pwd, 11), bloqueado: false, activo: true,
            perfil_id, password_updated_at: new Date().toISOString(), dvh: ''
          });
          S.rbac.PerfilPorUsuario[username] = perfil_id;
          const ok = await syncAll('Usuario "' + username + '" creado. Clave inicial: ' + pwd);
          if (ok) { S.genPass = pwd; A.newUser(); }
        } else {
          const u = S.db.admin_usuarios.find(x => x.id === S.userForm.id); if (!u) return;
          const oldU = u.username; u.nombre = nombre; u.apellido = apellido; u.username = username; u.perfil_id = perfil_id;
          if (oldU.toLowerCase() !== username.toLowerCase()) delete S.rbac.PerfilPorUsuario[oldU];
          S.rbac.PerfilPorUsuario[username] = perfil_id;
          const isSelf = u.id === S.user.id;
          await syncAll('Usuario actualizado.', isSelf ? { username, password: S.creds.password } : null);
        }
      },
      async toggleUser(id) {
        const u = S.db.admin_usuarios.find(x => x.id === id); if (!u) return;
        if (u.activo && (u.username.toLowerCase() === 'admin' || u.id === S.user.id)) return notify('err', 'No podés desactivar esta cuenta.');
        u.activo = !u.activo;
        await syncAll('Usuario ' + (u.activo ? 'activado' : 'desactivado') + '.');
      },
      async unlockUser(id) {
        const u = S.db.admin_usuarios.find(x => x.id === id); if (!u) return;
        u.bloqueado = false; await syncAll('Usuario desbloqueado.');
      },
      openResetPass(id) {
        const u = S.db.admin_usuarios.find(x => x.id === id); if (!u) return;
        S.modal = { type: 'resetPass', user: u }; render();
      },
      async submitResetPass(ev) {
        ev.preventDefault();
        const np = document.getElementById('m-newpass').value;
        if (np.length < 4 || np.length > 72) return notify('err', 'La clave debe tener entre 4 y 72 caracteres.');
        const u = S.db.admin_usuarios.find(x => x.id === S.modal.user.id); if (!u) return;
        u.password_hash = hashBcrypt(np, 11); u.bloqueado = false; u.password_updated_at = new Date().toISOString();
        const isSelf = u.id === S.user.id;
        S.modal = null;
        await syncAll('Clave de ' + u.username + ' actualizada.', isSelf ? { username: u.username, password: np } : null);
      },
      async submitOwnPass(ev) {
        ev.preventDefault();
        const cur = document.getElementById('op-cur').value;
        const nw = document.getElementById('op-new').value;
        const cf = document.getElementById('op-cnf').value;
        if (!verifyBcrypt(cur, S.user.password_hash)) return notify('err', 'La contraseña actual es incorrecta.');
        if (nw.length < 4 || nw.length > 72) return notify('err', 'La nueva clave debe tener entre 4 y 72 caracteres.');
        if (nw !== cf) return notify('err', 'Las contraseñas nuevas no coinciden.');
        S.user.password_hash = hashBcrypt(nw, 11); S.user.password_updated_at = new Date().toISOString();
        S.modal = null;
        await syncAll('Tu contraseña se actualizó.', { username: S.user.username, password: nw });
      },
      // RBAC
      async rbacCreatePerfil(ev) {
        ev.preventDefault();
        const n = document.getElementById('rb-pnom').value.trim(), d = document.getElementById('rb-pdes').value.trim();
        if (!n) return;
        S.rbac.Perfiles.push({ Id: randomUuid(), Nombre: n, Descripcion: d, ComponentesAsignadosIds: [] });
        await syncAll('Perfil "' + n + '" creado.');
      },
      async rbacDelPerfil(id) {
        const p = S.rbac.Perfiles.find(x => x.Id === id); if (!p || p.Nombre.toLowerCase()==='administrador') return;
        if (!confirm('¿Eliminar perfil "' + p.Nombre + '"?')) return;
        S.rbac.Perfiles = S.rbac.Perfiles.filter(x => x.Id !== id);
        await syncAll('Perfil eliminado.');
      },
      async rbacAddToPerfil() {
        const cid = document.getElementById('rb-pcomp').value; if (!cid) return;
        const p = S.rbac.Perfiles.find(x => x.Id === S.selPerfilId); if (!p) return;
        const cur = new Set(); for (const x of p.ComponentesAsignadosIds) for (const c of resolveCompCodes(S.rbac, x)) cur.add(c.toLowerCase());
        const dup = Array.from(resolveCompCodes(S.rbac, cid)).filter(c => cur.has(c.toLowerCase()));
        if (dup.length) return notify('err', 'Botón ya incluido en este perfil: ' + dup.join(', '));
        p.ComponentesAsignadosIds.push(cid); await syncAll('Permiso asignado al perfil.');
      },
      async rbacRemFromPerfil(cid) {
        const p = S.rbac.Perfiles.find(x => x.Id === S.selPerfilId); if (!p) return;
        p.ComponentesAsignadosIds = p.ComponentesAsignadosIds.filter(x => x !== cid);
        await syncAll('Permiso quitado del perfil.');
      },
      async rbacCreateFam(ev) {
        ev.preventDefault();
        const n = document.getElementById('rb-fnom').value.trim(); if (!n) return;
        S.rbac.Familias.push({ Id: randomUuid(), Codigo: 'FAM_' + n.toUpperCase().replace(/[^A-Z0-9]+/g,'_'), Nombre: n, HijosIds: [] });
        await syncAll('Familia creada.');
      },
      async rbacDelFam(id) {
        if (!confirm('¿Eliminar esta familia?')) return;
        S.rbac.Familias = S.rbac.Familias.filter(x => x.Id !== id);
        for (const f of S.rbac.Familias) f.HijosIds = (f.HijosIds||[]).filter(h => h !== id);
        for (const p of S.rbac.Perfiles) p.ComponentesAsignadosIds = (p.ComponentesAsignadosIds||[]).filter(c => c !== id);
        await syncAll('Familia eliminada.');
      },
      async rbacAddToFam() {
        const hid = document.getElementById('rb-fhijo').value; if (!hid) return;
        const f = S.rbac.Familias.find(x => x.Id === S.selFamId); if (!f) return;
        if (hid === f.Id || famContains(S.rbac, hid, f.Id)) return notify('err', 'Error de recursividad/bucle detectado.');
        const cur = resolveCompCodes(S.rbac, f.Id);
        const dup = Array.from(resolveCompCodes(S.rbac, hid)).filter(c => Array.from(cur).some(a => a.toLowerCase() === c.toLowerCase()));
        if (dup.length) return notify('err', 'Botón duplicado en la familia: ' + dup.join(', '));
        f.HijosIds.push(hid); await syncAll('Componente agregado a la familia.');
      },
      async rbacRemFromFam(hid) {
        const f = S.rbac.Familias.find(x => x.Id === S.selFamId); if (!f) return;
        f.HijosIds = f.HijosIds.filter(x => x !== hid); await syncAll('Componente quitado.');
      },
      // UI State Helpers (evita depender de S/render en scope global)
      setRbacTab(tab) { S.rbacTab = tab; render(); },
      selectPerfil(id) { S.selPerfilId = id; render(); },
      selectFam(id) { S.selFamId = id; render(); },
      openOwnPass() { S.modal = 'ownPass'; render(); },
      closeModal() { S.modal = null; render(); },
      toggleMobileMenu() { S.mobileOpen = !S.mobileOpen; render(); },
      dismissToast() { S.toast = null; render(); },
      // DV & Backup & WhatsApp
      async recalcDV() { S.modal = null; await syncAll('Dígitos Verificadores recalculados.'); },
      async saveWa(ev) {
        ev.preventDefault();
        const wa = document.getElementById('in-wa').value.trim();
        S.busy = true; render();
        try {
          await rpcCall('admin_rpc_guardar_whatsapp_trabajo', { p_username: S.creds.username, p_password: S.creds.password, p_whatsapp: wa });
          S.db.whatsapp = wa; notify('ok', 'WhatsApp actualizado en Supabase.');
        } catch (e) { notify('err', e.message); }
        finally { S.busy = false; render(); }
      },
      async downloadBackup() {
        const datos = {
          AdminUsuarios: S.db.admin_usuarios, Forwarders: S.db.forwarders,
          Despachantes: S.db.despachantes, PuertosAduanas: S.db.puertos_aduanas,
          Paises: [], NcmCatalogo: [], DigitosVerificadores: S.db.digito_verificador
        };
        const firma = sha256Hex(JSON.stringify(datos, null, 2));
        const pkg = { Sistema: 'IMPORTA+ ADMIN (Standalone)', Version: '1.2.0', FechaBackup: new Date().toISOString(), GeneradoPor: S.user.username, FirmaIntegridadSha256: firma, Datos: datos };
        const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'ImportaPlus_Backup_' + new Date().toISOString().slice(0,19).replace(/[:T]/g,'-') + '.ipbak.json';
        document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
        notify('ok', 'Backup firmado SHA-256 (' + firma.slice(0,12) + '...) descargado.');
      },
      async pickBackup(input) {
        const file = input.files && input.files[0]; if (!file) return;
        const raw = (await file.text()).replace(/^\\uFEFF/, '');
        S.backupName = file.name; S.backupRaw = raw;
        try {
          const pkg = JSON.parse(raw);
          if (!pkg?.Datos) throw new Error('Formato inválido');
          const exp = String(pkg.FirmaIntegridadSha256||'').toLowerCase();
          const lf = JSON.stringify(pkg.Datos, null, 2);
          const okSig = exp && (sha256Hex(lf) === exp || sha256Hex(lf.replace(/\\n/g,'\\r\\n')) === exp);
          const d = pkg.Datos;
          S.backupInspect = {
            ok: okSig, pkg,
            resumen: 'Autor: ' + (pkg.GeneradoPor||'Admin') + ' | Forwarders: ' + (d.Forwarders?.length||0) + ', Despachantes: ' + (d.Despachantes?.length||0) + ', Puertos: ' + (d.PuertosAduanas?.length||0) + ', Usuarios: ' + (d.AdminUsuarios?.length||0) + '\\nFirma SHA-256: ' + (okSig ? 'VÁLIDA' : 'INVÁLIDA - Archivo alterado')
          };
        } catch (e) { S.backupInspect = { ok: false, resumen: 'Error leyendo backup: ' + e.message }; }
        render();
      },
      async restoreBackup() {
        if (!S.backupInspect?.ok || !confirm('¿Restaurar la base de datos en Supabase con este backup?')) return;
        const d = S.backupInspect.pkg.Datos;
        if (Array.isArray(d.Forwarders)) S.db.forwarders = d.Forwarders;
        if (Array.isArray(d.Despachantes) && d.Despachantes.length) S.db.despachantes = d.Despachantes;
        if (Array.isArray(d.PuertosAduanas)) S.db.puertos_aduanas = d.PuertosAduanas;
        if (Array.isArray(d.AdminUsuarios) && d.AdminUsuarios.length) S.db.admin_usuarios = d.AdminUsuarios;
        const ok = await syncAll('RestoreBackup completado.');
        if (ok) { S.backupInspect = null; S.backupRaw = ''; S.backupName = ''; }
      }
    };

    // ==================== RENDER ====================
    function renderOpSection(kind) {
      const isF = kind === 'forwarders', tit = isF ? 'Forwarders' : 'Despachantes de Aduana', sing = isF ? 'Forwarder' : 'Despachante';
      const list = isF ? S.db.forwarders : S.db.despachantes;
      const f = isF ? S.fwdForm : S.despForm;
      const canSave = hasPerm(isF ? 'btnGuardarFwd' : 'btnGuardarDesp');
      const canDel = hasPerm(isF ? 'btnEliminarFwd' : 'btnEliminarDesp');
      return \`
        <div class="page-head">
          <div><h2>\${tit}</h2><p>Sincronizado en tiempo real con Supabase Cloud y la web oficial.</p></div>
          <button class="btn btn-primary" onclick="A.newOp('\${kind}')">+ Nuevo \${sing}</button>
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="list-box">
              \${list.map(x => \`
                <button type="button" class="list-item \${f.id===x.id?'selected':''}" onclick="A.selectOp('\${kind}','\${x.id}')">
                  <img class="avatar" src="\${esc(x.imagen_url || ICON_DATA_URI)}" />
                  <div style="flex:1;min-width:0">
                    <div class="truncate" style="font-weight:700;font-size:13.5px"><span class="pill pill-brand" style="margin-right:6px">#\${x.orden}</span>\${esc(x.nombre)}</div>
                    <div class="truncate" style="font-size:12px;color:var(--muted);margin-top:2px">\${esc(x.whatsapp)} · \${esc(x.email)}</div>
                  </div>
                  <span class="pill \${x.activo?'pill-green':'pill-gray'}">\${x.activo?'Activo':'Oculto'}</span>
                </button>
              \`).join('') || '<div style="padding:24px;text-align:center;color:var(--muted)">Sin registros</div>'}
            </div>
          </div>
          <form class="card" onsubmit="A.saveOp(event,'\${kind}')">
            <h3>\${f.id ? 'Editar ' + sing : 'Nuevo ' + sing}</h3>
            <div class="row-3-1">
              <div class="field"><label>Nombre comercial</label><input id="op-nombre" class="input" required maxlength="120" value="\${esc(f.nombre)}" /></div>
              <div class="field"><label>Orden</label><input id="op-orden" type="number" min="1" max="999" class="input" required value="\${f.orden}" /></div>
            </div>
            <div class="row-2">
              <div class="field"><label>WhatsApp</label><input id="op-wa" class="input" required value="\${esc(f.whatsapp)}" /></div>
              <div class="field"><label>Email</label><input id="op-email" type="email" class="input" required value="\${esc(f.email)}" /></div>
            </div>
            <div class="field">
              <label>Imagen / Logo (URL HTTPS o subir desde PC/Mac)</label>
              <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">
                <img class="avatar" style="width:60px;height:60px" src="\${esc(f.imagen_url || ICON_DATA_URI)}" />
                <div style="flex:1">
                  <input id="op-img" class="input" value="\${esc(f.imagen_url)}" placeholder="https://... o elegí imagen" />
                  <label class="btn btn-soft btn-sm" style="margin-top:6px">Subir imagen desde PC / Mac
                    <input type="file" accept="image/*" class="hidden" onchange="A.pickImg('\${kind}',this)" />
                  </label>
                </div>
              </div>
            </div>
            <label style="display:flex;align-items:center;gap:8px;margin:10px 0 16px;font-size:13px;cursor:pointer">
              <input id="op-activo" type="checkbox" \${f.activo?'checked':''} /> Visible en la web pública
            </label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              \${canSave ? \`<button type="submit" class="btn btn-primary" style="flex:1" \${S.busy?'disabled':''}>Guardar \${sing}</button>\` : ''}
              <button type="button" class="btn btn-secondary" onclick="A.newOp('\${kind}')">Limpiar</button>
              \${canDel && f.id ? \`<button type="button" class="btn btn-danger" onclick="A.delOp('\${kind}')">Eliminar</button>\` : ''}
            </div>
          </form>
        </div>\`;
    }

    function renderPuertos() {
      const p = S.ptoForm;
      return \`
        <div class="page-head">
          <div><h2>Puertos y Aduanas</h2><p>Mapa aduanero, códigos SIM y links de Google Maps.</p></div>
          <button class="btn btn-primary" onclick="A.newPto()">+ Nuevo Puerto</button>
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="list-box">
              \${S.db.puertos_aduanas.map(x => \`
                <button type="button" class="list-item \${p.id===x.id?'selected':''}" onclick="A.selectPto('\${x.id}')">
                  <div style="flex:1;min-width:0">
                    <div class="truncate" style="font-weight:700;font-size:13.5px">\${esc(x.nombre)}</div>
                    <div class="truncate" style="font-size:12px;color:var(--muted)">\${esc(x.provincia)} \${x.codigo_sim ? '· ' + esc(x.codigo_sim) : ''}</div>
                  </div>
                  <span class="pill pill-brand">\${esc(x.via_ingreso)}</span>
                </button>
              \`).join('')}
            </div>
          </div>
          <form class="card" onsubmit="A.savePto(event)">
            <h3>\${p.id ? 'Editar Puerto / Aduana' : 'Nuevo Puerto / Aduana'}</h3>
            <div class="row-2">
              <div class="field"><label>Nombre</label><input id="p-nom" class="input" required value="\${esc(p.nombre)}" /></div>
              <div class="field"><label>Vía</label><select id="p-via" class="select">
                <option value="MARITIMA_FLUVIAL" \${p.via_ingreso==='MARITIMA_FLUVIAL'?'selected':''}>Marítima / Fluvial</option>
                <option value="AEREA" \${p.via_ingreso==='AEREA'?'selected':''}>Aérea</option>
                <option value="TERRESTRE" \${p.via_ingreso==='TERRESTRE'?'selected':''}>Terrestre</option>
              </select></div>
            </div>
            <div class="row-2">
              <div class="field"><label>Provincia</label><input id="p-prov" class="input" required value="\${esc(p.provincia)}" /></div>
              <div class="field"><label>Código SIM</label><input id="p-sim" class="input" value="\${esc(p.codigo_sim)}" /></div>
            </div>
            <div class="field"><label>Operador</label><input id="p-op" class="input" value="\${esc(p.operador)}" /></div>
            <div class="field"><label>Infraestructura</label><textarea id="p-inf" rows="2" class="textarea">\${esc(p.infraestructura)}</textarea></div>
            <div class="row-2">
              <div class="field"><label>Latitud</label><input id="p-lat" type="number" step="any" class="input" value="\${esc(p.latitud)}" /></div>
              <div class="field"><label>Longitud</label><input id="p-lng" type="number" step="any" class="input" value="\${esc(p.longitud)}" /></div>
            </div>
            <div class="field">
              <label>Google Maps URL</label>
              <div style="display:flex;gap:8px">
                <input id="p-maps" class="input" value="\${esc(p.google_maps_url)}" />
                \${p.google_maps_url ? \`<a class="btn btn-secondary" target="_blank" rel="noopener" href="\${esc(p.google_maps_url)}">Abrir</a>\` : ''}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              \${hasPerm('btnGuardarPto') ? \`<button type="submit" class="btn btn-primary" style="flex:1" \${S.busy?'disabled':''}>Guardar Puerto</button>\` : ''}
              \${hasPerm('btnBorrarPto') && p.id ? \`<button type="button" class="btn btn-danger" onclick="A.delPto()">Eliminar</button>\` : ''}
            </div>
          </form>
        </div>\`;
    }

    function renderUsuarios() {
      const uf = S.userForm;
      return \`
        <div class="page-head">
          <div><h2>Gestión de Usuarios</h2><p>Cuentas con encriptación BCrypt, perfiles y desbloqueo.</p></div>
          <button class="btn btn-primary" onclick="A.newUser()">+ Nuevo Usuario</button>
        </div>
        \${S.genPass ? \`<div class="alert-box alert-ok" style="margin-bottom:14px"><strong>Contraseña inicial generada:</strong> <code>\${esc(S.genPass)}</code></div>\` : ''}
        <div class="grid-2">
          <div class="card" style="padding:0;overflow:auto">
            <table>
              <thead><tr><th>Usuario</th><th>DNI</th><th>Perfil</th><th>Estado</th><th style="text-align:right">Acciones</th></tr></thead>
              <tbody>
                \${S.db.admin_usuarios.map(u => {
                  const perf = getUserProfile(S.rbac, u.username, u.perfil_id);
                  return \`<tr class="\${uf.id===u.id?'selected':''}" style="cursor:pointer" onclick="A.selectUser('\${u.id}')">
                    <td><strong>\${esc(u.username)}</strong><div style="font-size:11px;color:var(--muted)">\${esc(u.nombre)} \${esc(u.apellido)}</div></td>
                    <td style="font-family:monospace;font-size:12px">\${u.dni||'-'}</td>
                    <td><span class="pill pill-brand">\${esc(perf?.Nombre || 'Sin perfil')}</span></td>
                    <td>\${u.bloqueado ? '<span class="pill pill-red">Bloqueado</span>' : u.activo ? '<span class="pill pill-green">Activo</span>' : '<span class="pill pill-gray">Inactivo</span>'}</td>
                    <td style="text-align:right" onclick="event.stopPropagation()">
                      \${u.bloqueado ? \`<button class="btn btn-soft btn-sm" onclick="A.unlockUser('\${u.id}')">Desbloquear</button> \` : ''}
                      <button class="btn btn-secondary btn-sm" onclick="A.openResetPass('\${u.id}')">Clave</button>
                      <button class="btn btn-secondary btn-sm" onclick="A.toggleUser('\${u.id}')">\${u.activo?'Desact.':'Activar'}</button>
                    </td>
                  </tr>\`;
                }).join('')}
              </tbody>
            </table>
          </div>
          <form class="card" onsubmit="A.saveUser(event)">
            <h3>\${uf.mode==='create' ? 'Crear Usuario' : 'Modificar Usuario (' + esc(uf.username) + ')'}</h3>
            <div class="row-2">
              <div class="field"><label>DNI (8 dígitos)</label><input id="u-dni" type="number" class="input" required \${uf.mode==='edit'?'disabled':''} value="\${esc(uf.dni)}" /></div>
              <div class="field"><label>Usuario</label><input id="u-usr" class="input" required value="\${esc(uf.username)}" /></div>
            </div>
            <div class="row-2">
              <div class="field"><label>Nombre</label><input id="u-nom" class="input" required value="\${esc(uf.nombre)}" /></div>
              <div class="field"><label>Apellido</label><input id="u-ape" class="input" required value="\${esc(uf.apellido)}" /></div>
            </div>
            <div class="field"><label>Perfil</label><select id="u-perf" class="select">
              \${S.rbac.Perfiles.map(p => \`<option value="\${p.Id}" \${uf.perfil_id===p.Id?'selected':''}>\${esc(p.Nombre)}</option>\`).join('')}
            </select></div>
            <button type="submit" class="btn btn-primary btn-full" \${S.busy?'disabled':''}>\${uf.mode==='create'?'Crear Usuario':'Guardar Cambios'}</button>
          </form>
        </div>\`;
    }

    function renderRbac() {
      const byId = new Map();
      for (const p of S.rbac.Permisos) byId.set(p.Id.toLowerCase(), { ...p, t: 'Botón' });
      for (const f of S.rbac.Familias) byId.set(f.Id.toLowerCase(), { ...f, t: 'Familia' });
      const ap = S.rbac.Perfiles.find(p => p.Id === S.selPerfilId) || S.rbac.Perfiles[0];
      const af = S.rbac.Familias.find(f => f.Id === S.selFamId) || S.rbac.Familias[0];
      return \`
        <div class="page-head">
          <div><h2>Perfiles y Permisos</h2><p>Control granular por botón agrupado en Familias y Perfiles.</p></div>
          <div class="tabs">
            <button class="tab-btn \${S.rbacTab==='perfiles'?'active':''}" onclick="A.setRbacTab('perfiles')">Perfiles (\${S.rbac.Perfiles.length})</button>
            <button class="tab-btn \${S.rbacTab==='familias'?'active':''}" onclick="A.setRbacTab('familias')">Familias (\${S.rbac.Familias.length})</button>
            <button class="tab-btn \${S.rbacTab==='botones'?'active':''}" onclick="A.setRbacTab('botones')">Botones (\${S.rbac.Permisos.length})</button>
          </div>
        </div>
        \${S.rbacTab==='perfiles' ? \`
          <div class="grid-even">
            <div class="card">
              <h3>Perfiles</h3>
              <div class="list-box" style="margin-bottom:14px">
                \${S.rbac.Perfiles.map(p => \`
                  <div class="list-item \${ap?.Id===p.Id?'selected':''}" onclick="A.selectPerfil('\${p.Id}')">
                    <div style="flex:1"><strong>\${esc(p.Nombre)}</strong><div style="font-size:12px;color:var(--muted)">\${esc(p.Descripcion||'Sin descripción')}</div></div>
                    \${p.Nombre.toLowerCase()!=='administrador' ? \`<button class="btn btn-danger btn-sm" onclick="event.stopPropagation();A.rbacDelPerfil('\${p.Id}')">Borrar</button>\` : ''}
                  </div>\`).join('')}
              </div>
              <form onsubmit="A.rbacCreatePerfil(event)">
                <div class="field"><label>Nuevo Perfil</label><input id="rb-pnom" class="input" required placeholder="Nombre del perfil" /></div>
                <div class="field"><input id="rb-pdes" class="input" placeholder="Descripción opcional" /></div>
                <button class="btn btn-primary btn-full">+ Crear Perfil</button>
              </form>
            </div>
            <div class="card">
              <h3>Permisos en "\${esc(ap?.Nombre||'')}"</h3>
              <div style="display:flex;gap:8px;margin-bottom:12px">
                <select id="rb-pcomp" class="select">
                  <option value="">Seleccionar Familia o Botón...</option>
                  <optgroup label="Familias">\${S.rbac.Familias.map(f=>\`<option value="\${f.Id}">[Familia] \${esc(f.Nombre)}</option>\`).join('')}</optgroup>
                  <optgroup label="Botones">\${S.rbac.Permisos.map(b=>\`<option value="\${b.Id}">\${esc(b.Nombre)}</option>\`).join('')}</optgroup>
                </select>
                <button class="btn btn-primary" onclick="A.rbacAddToPerfil()">Asignar</button>
              </div>
              <div class="list-box">
                \${(ap?.ComponentesAsignadosIds||[]).map(cid => {
                  const it = byId.get(cid.toLowerCase());
                  return \`<div class="list-item"><span class="pill pill-brand">\${it?.t||'Item'}</span><span style="flex:1;font-size:13px">\${esc(it?.Nombre||cid)}</span><button class="btn btn-danger btn-sm" onclick="A.rbacRemFromPerfil('\${cid}')">Quitar</button></div>\`;
                }).join('') || '<div style="padding:18px;text-align:center;color:var(--muted)">Sin permisos asignados</div>'}
              </div>
            </div>
          </div>\` : S.rbacTab==='familias' ? \`
          <div class="grid-even">
            <div class="card">
              <h3>Familias</h3>
              <div class="list-box" style="margin-bottom:14px">
                \${S.rbac.Familias.map(f => \`
                  <div class="list-item \${af?.Id===f.Id?'selected':''}" onclick="A.selectFam('\${f.Id}')">
                    <div style="flex:1"><strong>\${esc(f.Nombre)}</strong><div style="font-size:11px;color:var(--muted)">\${(f.HijosIds||[]).length} hijos</div></div>
                    <button class="btn btn-danger btn-sm" onclick="event.stopPropagation();A.rbacDelFam('\${f.Id}')">Borrar</button>
                  </div>\`).join('')}
              </div>
              <form onsubmit="A.rbacCreateFam(event)">
                <div class="field"><label>Nueva Familia</label><input id="rb-fnom" class="input" required placeholder="Nombre de la familia" /></div>
                <button class="btn btn-primary btn-full">+ Crear Familia</button>
              </form>
            </div>
            <div class="card">
              <h3>Hijos de "\${esc(af?.Nombre||'')}"</h3>
              <div style="display:flex;gap:8px;margin-bottom:12px">
                <select id="rb-fhijo" class="select">
                  <option value="">Seleccionar Botón o Sub-Familia...</option>
                  <optgroup label="Botones">\${S.rbac.Permisos.map(b=>\`<option value="\${b.Id}">\${esc(b.Nombre)}</option>\`).join('')}</optgroup>
                  <optgroup label="Sub-Familias">\${S.rbac.Familias.filter(x=>x.Id!==af?.Id).map(f=>\`<option value="\${f.Id}">[Familia] \${esc(f.Nombre)}</option>\`).join('')}</optgroup>
                </select>
                <button class="btn btn-primary" onclick="A.rbacAddToFam()">Agregar</button>
              </div>
              <div class="list-box">
                \${(af?.HijosIds||[]).map(hid => {
                  const it = byId.get(hid.toLowerCase());
                  return \`<div class="list-item"><span class="pill pill-brand">\${it?.t||'Item'}</span><span style="flex:1;font-size:13px">\${esc(it?.Nombre||hid)}</span><button class="btn btn-danger btn-sm" onclick="A.rbacRemFromFam('\${hid}')">Quitar</button></div>\`;
                }).join('')}
              </div>
            </div>
          </div>\` : \`
          <div class="card" style="padding:0;overflow:auto">
            <table><thead><tr><th>Botón</th><th>Código</th></tr></thead><tbody>
              \${S.rbac.Permisos.map(p => \`<tr><td>\${esc(p.Nombre)}</td><td style="font-family:monospace;color:var(--brand)">\${esc(p.Codigo)}</td></tr>\`).join('')}
            </tbody></table>
          </div>\`}\`;
    }

    function renderDV() {
      return \`
        <div class="page-head">
          <div><h2>Dígito Verificador (DVH / DVV)</h2><p>Control criptográfico SHA-256 sobre Supabase PostgreSQL.</p></div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-secondary" onclick="A.refresh()">Verificar Integridad</button>
            <button class="btn btn-primary" onclick="A.recalcDV()" \${S.busy?'disabled':''}>Recalcular DVH / DVV</button>
          </div>
        </div>
        <div class="alert-box \${S.dv.salto?'alert-err':'alert-ok'}" style="margin-bottom:16px">\${esc(S.dv.texto)}</div>
        <div class="card" style="padding:0;overflow:auto">
          <table><thead><tr><th>Tabla</th><th>Registros</th><th>DVV (SHA-256)</th><th>Actualizado por</th></tr></thead><tbody>
            \${S.db.digito_verificador.map(r => \`<tr><td><strong>\${esc(r.tabla_nombre)}</strong></td><td>\${r.cantidad_registros}</td><td style="font-family:monospace;font-size:12px">\${esc(String(r.dvv||'').slice(0,22))}...</td><td style="font-size:12px;color:var(--muted)">\${esc(r.updated_by||'—')}</td></tr>\`).join('')}
          </tbody></table>
        </div>\`;
    }

    function renderBackup() {
      return \`
        <div class="page-head"><div><h2>RestoreBackup, WhatsApp y Nube</h2><p>Respaldos firmados SHA-256 y configuración oficial.</p></div></div>
        <div class="grid-even" style="margin-bottom:18px">
          <form class="card" onsubmit="A.saveWa(event)">
            <h3>WhatsApp "Trabaja con Nosotros"</h3>
            <div class="field"><input id="in-wa" class="input" required value="\${esc(S.db.whatsapp)}" /></div>
            <button type="submit" class="btn btn-green" \${S.busy?'disabled':''}>Guardar WhatsApp</button>
          </form>
          <div class="card">
            <h3>Supabase Cloud</h3>
            <p style="font-size:13px;color:var(--muted);margin:0 0 12px">Conexión directa autenticada activa con <code>\${SUPABASE_URL}</code>.</p>
            <button class="btn btn-primary" onclick="A.refresh()" \${S.busy?'disabled':''}>Probar y Actualizar</button>
          </div>
        </div>
        <div class="grid-even">
          <div class="card">
            <h3>Generar Backup Firmado (.ipbak.json)</h3>
            <p style="font-size:13px;color:var(--muted);margin:0 0 14px">Descarga copia completa con firma criptográfica SHA-256.</p>
            <button class="btn btn-primary" onclick="A.downloadBackup()">Generar y Descargar Backup</button>
          </div>
          <div class="card">
            <h3>RestoreBackup</h3>
            <p style="font-size:13px;color:var(--muted);margin:0 0 12px">Seleccioná un archivo <code>.ipbak.json</code> para validar su firma y restaurar.</p>
            <label class="btn btn-soft" style="margin-bottom:12px">\${S.backupName ? 'Archivo: ' + esc(S.backupName) : 'Elegir archivo .ipbak.json'}
              <input type="file" accept=".json,.ipbak.json" class="hidden" onchange="A.pickBackup(this)" />
            </label>
            \${S.backupInspect ? \`<div class="alert-box \${S.backupInspect.ok?'alert-ok':'alert-err'}" style="margin-bottom:12px">\${esc(S.backupInspect.resumen)}</div>\` : ''}
            \${S.backupInspect?.ok ? \`<button class="btn btn-primary" onclick="A.restoreBackup()">Restaurar en Supabase</button>\` : ''}
          </div>
        </div>\`;
    }

    function render() {
      const root = document.getElementById('root');
      if (!S.user) {
        root.innerHTML = \`
          <div class="login-wrap">
            <div class="login-card">
              <div class="login-head">
                <img src="\${ICON_DATA_URI}" alt="IMPORTA+" />
                <h1>IMPORTA+ Admin</h1>
              </div>
              <form onsubmit="A.login(event)">
                <div class="field"><label>Usuario</label><input id="in-user" class="input" required autocomplete="username" placeholder="Ingresá tu usuario" /></div>
                <div class="field"><label>Contraseña</label><input id="in-pass" type="password" class="input" required autocomplete="current-password" placeholder="••••••••" /></div>
                \${S.loginErr ? \`<div class="alert-box alert-err" style="margin-bottom:14px;padding:10px 12px">\${esc(S.loginErr)}</div>\` : ''}
                <button type="submit" class="btn btn-primary btn-full" style="padding:12px" \${S.busy?'disabled':''}>\${S.busy ? 'Conectando...' : 'Ingresar al Panel'}</button>
              </form>
            </div>
          </div>\`;
        return;
      }

      const navItems = [
        ['forwarders','Forwarders','btnNavForwarders'],
        ['despachantes','Despachantes','btnNavDespachantes'],
        ['puertos','Puertos y Aduanas','btnNavPuertos'],
        ['usuarios','Usuarios','btnNavUsuarios'],
        ['perfiles','Perfiles','btnNavRoles'],
        ['dv','Dígito Verificador','btnNavDigitoVerificador'],
        ['backup','Backup y Nube','btnNavRestoreSupabase']
      ].filter(x => hasPerm(x[2]));
      if (navItems.length && !navItems.some(x => x[0] === S.section)) S.section = navItems[0][0];

      let body = '';
      if (S.section === 'forwarders') body = renderOpSection('forwarders');
      else if (S.section === 'despachantes') body = renderOpSection('despachantes');
      else if (S.section === 'puertos') body = renderPuertos();
      else if (S.section === 'usuarios') body = renderUsuarios();
      else if (S.section === 'perfiles') body = renderRbac();
      else if (S.section === 'dv') body = renderDV();
      else if (S.section === 'backup') body = renderBackup();

      let modalHtml = '';
      if (S.modal === 'dv') {
        modalHtml = \`<div class="modal-bg"><div class="modal-card">
          <h3 style="margin:0 0 8px;color:var(--red)">⚠ Alerta de Integridad (DVH / DVV)</h3>
          <div class="alert-box alert-err" style="max-height:220px;overflow:auto;margin-bottom:16px">\${esc(S.dv.texto)}</div>
          <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
            <button class="btn btn-secondary" onclick="A.closeModal();A.nav('backup')">Ir a RestoreBackup</button>
            <button class="btn btn-primary" onclick="A.recalcDV()">Recalcular DV ahora</button>
            <button class="btn btn-secondary" onclick="A.closeModal()">Cerrar</button>
          </div>
        </div></div>\`;
      } else if (S.modal === 'ownPass') {
        modalHtml = \`<div class="modal-bg" onclick="A.closeModal()"><form class="modal-card" onclick="event.stopPropagation()" onsubmit="A.submitOwnPass(event)">
          <h3 style="margin:0 0 14px">Cambiar mi Contraseña</h3>
          <div class="field"><input id="op-cur" type="password" class="input" required placeholder="Contraseña actual" /></div>
          <div class="field"><input id="op-new" type="password" class="input" required minlength="4" placeholder="Nueva contraseña" /></div>
          <div class="field"><input id="op-cnf" type="password" class="input" required minlength="4" placeholder="Confirmar nueva contraseña" /></div>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="btn btn-secondary" onclick="A.closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Actualizar</button>
          </div>
        </form></div>\`;
      } else if (S.modal?.type === 'resetPass') {
        modalHtml = \`<div class="modal-bg" onclick="A.closeModal()"><form class="modal-card" onclick="event.stopPropagation()" onsubmit="A.submitResetPass(event)">
          <h3 style="margin:0 0 6px">Cambiar Clave de \${esc(S.modal.user.username)}</h3>
          <p style="margin:0 0 12px;font-size:12px;color:var(--muted)">También desbloquea la cuenta automáticamente.</p>
          <div class="field"><input id="m-newpass" type="password" class="input" required minlength="4" placeholder="Nueva contraseña" /></div>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="btn btn-secondary" onclick="A.closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar Clave</button>
          </div>
        </form></div>\`;
      }

      root.innerHTML = \`
        <div class="shell">
          <aside class="sidebar \${S.mobileOpen?'open':''}">
            <div class="sb-brand">
              <img src="\${ICON_DATA_URI}" alt="IMPORTA+" />
              <div><strong>IMPORTA+ Admin</strong><span>\${esc(getUserProfile(S.rbac, S.user.username, S.user.perfil_id)?.Nombre || 'Admin')}</span></div>
            </div>
            <nav class="sb-nav">
              \${navItems.map(x => \`<button class="nav-btn \${S.section===x[0]?'active':''}" onclick="A.nav('\${x[0]}')"><span>\${x[1]}</span>\${x[0]==='dv'&&S.dv.salto?'<span class="dot" style="background:#F87171"></span>':''}</button>\`).join('')}
            </nav>
            <div class="sb-foot">
              <div class="sb-user"><strong>\${esc(S.user.nombre)} \${esc(S.user.apellido)}</strong><span>@\${esc(S.user.username)}</span></div>
              \${hasPerm('btnCambiarPassword') ? '<button class="btn btn-sm" style="background:rgba(255,255,255,0.12);color:#fff" onclick="A.openOwnPass()">Cambiar contraseña</button>' : ''}
              <button class="btn btn-sm" style="background:transparent;border:1px solid rgba(255,255,255,0.2);color:rgba(255,255,255,0.85)" onclick="A.logout()">Cerrar sesión</button>
            </div>
          </aside>
          <div class="main-col">
            <header class="topbar">
              <div style="display:flex;align-items:center;gap:10px">
                <button class="btn btn-secondary btn-sm menu-toggle" onclick="A.toggleMobileMenu()">☰ Menú</button>
                <span class="pill pill-green"><span class="dot" style="background:#10B981"></span>Supabase Cloud</span>
                \${S.dv.salto ? '<button class="pill pill-red" style="border:none;cursor:pointer" onclick="A.nav(\\'dv\\')">⚠ Revisar DV</button>' : ''}
              </div>
              <button class="btn btn-secondary btn-sm" onclick="A.refresh()" \${S.busy?'disabled':''}>\${S.busy?'Sincronizando...':'Actualizar'}</button>
            </header>
            \${S.toast ? \`<div class="toast \${S.toast.type==='ok'?'toast-ok':'toast-err'}"><span>\${esc(S.toast.text)}</span><button style="background:none;border:none;cursor:pointer;font-weight:700" onclick="A.dismissToast()">✕</button></div>\` : ''}
            <main class="content">\${body}</main>
          </div>
        </div>\${modalHtml}\`;
    }

    render();
  })();
  </script>
</body>
</html>`;

// Escribir AdminImportaPlus.html en raíz y en public/
fs.writeFileSync(path.join(root, 'AdminImportaPlus.html'), standaloneHtml, 'utf8');
fs.writeFileSync(path.join(root, 'public/AdminImportaPlus.html'), standaloneHtml, 'utf8');

// Escribir bundle JS para descarga 100% garantizada desde file:///index.html (sin CORS ni bloqueo de download attr)
const bundleJs = `window.__ADMIN_IMPORTA_PLUS_HTML__ = ${JSON.stringify(standaloneHtml)};\nwindow.descargarAdminImportaPlus = function () {\n  try {\n    var blob = new Blob([window.__ADMIN_IMPORTA_PLUS_HTML__], { type: 'text/html;charset=utf-8' });\n    var url = URL.createObjectURL(blob);\n    var a = document.createElement('a');\n    a.href = url;\n    a.download = 'AdminImportaPlus.html';\n    document.body.appendChild(a);\n    a.click();\n    a.remove();\n    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);\n  } catch (e) {\n    window.open('AdminImportaPlus.html', '_blank');\n  }\n};\n`;
fs.writeFileSync(path.join(root, 'DAL/database/admin_standalone_bundle.js'), bundleJs, 'utf8');

console.log('Generated AdminImportaPlus.html:', (Buffer.byteLength(standaloneHtml) / 1024).toFixed(1), 'KB');
console.log('Generated public/AdminImportaPlus.html & DAL/database/admin_standalone_bundle.js');
