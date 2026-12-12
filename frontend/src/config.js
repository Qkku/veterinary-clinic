const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const isAbsolute = /^https?:\/\//i.test(apiBase);
const backendOrigin = isAbsolute ? new URL(apiBase).origin : '';

export const config = {
  apiBase,
  hubUrl: `${backendOrigin}/hubs/notifications`,
};

/** Turns a server path like /uploads/pets/x.png into a URL the browser can load. */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${backendOrigin}${path}`;
}
