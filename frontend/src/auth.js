const KEY = "movieAuth";

export function loadAuth() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function saveAuth(auth) {
  localStorage.setItem(KEY, JSON.stringify(auth));
}
export function clearAuth() {
  localStorage.removeItem(KEY);
}

// fetch() that adds the login token. A 401 tells the app the session is over.
export async function authFetch(url, options = {}) {
  const auth = loadAuth();
  const headers = { ...(options.headers || {}) };
  if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) window.dispatchEvent(new Event("auth-expired"));
  return res;
}
