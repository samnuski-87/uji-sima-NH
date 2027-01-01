/** SIMA NH 4 — same-origin bridge to the existing Apps Script web app. */
const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbzUjsL9EDqE20zYmfpe2Gnel5TMwhTH_8_DfDzNjeBe1ezfdQhtjAsuB6-oIiWOTEzN/exec';
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 55000;
const READ_ACTIONS = new Set(['appInfo', 'me', 'getData', 'getRange', 'getBukti', 'rekapSemester', 'cekKodeSetup', 'ping']);

function json(value, status = 200, extra = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'Vercel-CDN-Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  });
}

function backendUrl() {
  const value = (process.env.SIMA_GAS_URL || DEFAULT_GAS_URL).trim();
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com' ||
        url.port || url.username || url.password || url.search || url.hash ||
        !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}

async function handle(request) {
  if (request.method !== 'POST') {
    return json({ ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Gunakan POST untuk menghubungi backend.' }, 405, { Allow: 'POST' });
  }
  const target = backendUrl();
  if (!target) return json({ ok: false, code: 'BACKEND_CONFIG', error: 'URL Apps Script belum benar. Periksa SIMA_GAS_URL di Vercel.' }, 503);
  const contentType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!['application/json', 'text/plain'].includes(contentType)) {
    return json({ ok: false, code: 'CONTENT_TYPE', error: 'Format permintaan harus JSON.' }, 415);
  }
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES) {
    return json({ ok: false, code: 'REQUEST_TOO_LARGE', error: 'Data terlalu besar. Kecilkan gambar atau jumlah baris impor.' }, 413);
  }
  let body;
  try {
    const text = await request.text();
    if (Buffer.byteLength(text, 'utf8') > MAX_BYTES) return json({ ok: false, code: 'REQUEST_TOO_LARGE', error: 'Data terlalu besar. Kecilkan gambar atau jumlah baris impor.' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, code: 'INVALID_JSON', error: 'Permintaan tidak dapat dibaca sebagai JSON.' }, 400);
  }
  if (!body || Array.isArray(body) || typeof body !== 'object' ||
      typeof body.action !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(body.action) ||
      (body.token != null && (typeof body.token !== 'string' || body.token.length > 2048)) ||
      (body.payload != null && (typeof body.payload !== 'object' || Array.isArray(body.payload)))) {
    return json({ ok: false, code: 'INVALID_REQUEST', error: 'Action, token, atau payload tidak valid.' }, 400);
  }
  const outcomeUnknown = !READ_ACTIONS.has(body.action);
  try {
    // Apps Script ContentService redirects to script.googleusercontent.com.
    // The request is sent once. The authenticated backend owns authorization.
    const response = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8', Accept: 'application/json' },
      body: JSON.stringify({ token: body.token || null, action: body.action, payload: body.payload || {} }),
      redirect: 'follow',
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!response.ok) {
      return json({ ok: false, code: 'UPSTREAM_HTTP', outcomeUnknown, error: 'Backend Apps Script belum merespons dengan benar (HTTP ' + response.status + '). Periksa deployment backend.' }, 502);
    }
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > MAX_BYTES) {
      return json({ ok: false, code: 'RESPONSE_TOO_LARGE', outcomeUnknown, error: 'Respons data terlalu besar. Gunakan rentang data yang lebih kecil atau arsipkan data lama.' }, 502);
    }
    let result;
    try { result = JSON.parse(text); }
    catch {
      return json({ ok: false, code: 'UPSTREAM_NOT_JSON', outcomeUnknown, error: 'Backend mengirim halaman, bukan data JSON. Pastikan URL /exec, versi backend, dan akses aplikasi web sudah benar.' }, 502);
    }
    if (!result || typeof result !== 'object' || Array.isArray(result) || typeof result.ok !== 'boolean') {
      return json({ ok: false, code: 'UPSTREAM_CONTRACT', outcomeUnknown, error: 'Format respons backend tidak sesuai SIMA NH. Pasang pasangan frontend dan backend versi yang sama.' }, 502);
    }
    return json(result);
  } catch (error) {
    const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return json({
      ok: false,
      code: timeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
      outcomeUnknown,
      error: timeout
        ? 'Backend membutuhkan waktu terlalu lama. Periksa kembali data sebelum mengulangi penyimpanan.'
        : 'Koneksi ke backend terputus. Periksa kembali data sebelum mengulangi penyimpanan.'
    }, timeout ? 504 : 502);
  }
}

export default { fetch: handle };
