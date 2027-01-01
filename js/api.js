const STORAGE_TOKEN_KEY = 'tpq_nh_token_v1';

export function getSessionToken() {
  return localStorage.getItem(STORAGE_TOKEN_KEY) || '';
}

export function setSessionToken(token) {
  if (token) localStorage.setItem(STORAGE_TOKEN_KEY, token);
  else localStorage.removeItem(STORAGE_TOKEN_KEY);
}

export async function callApi(action, payload = {}) {
  const url = window.TPQ_CONFIG?.API_URL || '';
  if (!url || url.includes('GANTI_DENGAN_DEPLOYMENT_ID')) {
    throw new Error('API_URL belum diisi di js/config.js');
  }

  const body = JSON.stringify({
    action,
    token: getSessionToken(),
    ...payload
  });

  // text/plain menghindari preflight CORS di Google Apps Script
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body
  });

  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Permintaan API gagal.');
  return json.data;
}
