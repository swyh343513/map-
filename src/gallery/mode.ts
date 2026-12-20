// GitHub Pages only serves static assets. Other hosts can opt into the same preview.
export const previewOnly =
  location.protocol === 'file:' ||
  location.hostname.endsWith('.github.io') ||
  import.meta.env.VITE_GALLERY_PREVIEW === '1'
// A separate full site keeps login and uploads on the same origin as its API.
const site = import.meta.env.VITE_GALLERY_SITE?.trim().replace(/\/+$/, '')
export const gallerySite = previewOnly && site?.startsWith('https://') ? site : ''
export const managed =
  !previewOnly &&
  ['supabase', 'community'].includes(import.meta.env.VITE_GALLERY_BACKEND)
