// GitHub Pages only serves static assets. Other hosts can opt into the same preview.
export const previewOnly =
  location.hostname.endsWith('.github.io') ||
  import.meta.env.VITE_GALLERY_PREVIEW === '1'
export const managed =
  !previewOnly &&
  ['supabase', 'community'].includes(import.meta.env.VITE_GALLERY_BACKEND)
