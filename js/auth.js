import { callApi, setSessionToken } from './api.js';

export function normalizeWaClient(input) {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  if (digits && !digits.startsWith('62')) digits = '62' + digits;
  return digits;
}

export async function loginUser({ mode, identifier, secret }) {
  const cleanId = mode === 'wali' ? normalizeWaClient(identifier) : identifier.trim();
  const data = await callApi('auth.login', { mode, identifier: cleanId, secret });
  setSessionToken(data.token);
  return data.user;
}

export function logoutUser() {
  setSessionToken('');
}
