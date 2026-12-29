const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let gisLoadPromise = null;

/**
 * Loads Google Identity Services (GIS) once and resolves when `window.google.accounts.id` is ready.
 * Clears the cached promise on error so subsequent attempts can retry cleanly.
 */
export function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Identity Services requires a browser environment.'));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise((resolve, reject) => {
    const finishIfReady = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        gisLoadPromise = null;
        reject(new Error('Google Identity Services loaded without accounts.id.'));
      }
    };

    const handleError = () => {
      gisLoadPromise = null;
      reject(new Error('Failed to load Google Identity Services script.'));
    };

    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      if (existing.dataset.dnGisLoaded === 'true') {
        finishIfReady();
        return;
      }
      existing.addEventListener('load', finishIfReady, { once: true });
      existing.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.dnGisLoaded = 'true';
      finishIfReady();
    };
    script.onerror = handleError;
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

/**
 * Generates a cryptographically random raw nonce and its lowercase hex SHA-256 digest.
 * Pass `hashedNonce` to Google Identity Services `initialize()` and `rawNonce` to
 * `supabase.auth.signInWithIdToken({ provider: 'google', token, nonce: rawNonce })`.
 */
export async function generateGoogleNonce() {
  if (!window.crypto?.getRandomValues || !window.crypto?.subtle?.digest) {
    throw new Error('Secure Web Crypto API is unavailable in this browser context.');
  }

  const randomBytes = new Uint8Array(32);
  window.crypto.getRandomValues(randomBytes);
  const rawNonce = Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0')).join('');

  const encoded = new TextEncoder().encode(rawNonce);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  const hashedNonce = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');

  return { rawNonce, hashedNonce };
}
