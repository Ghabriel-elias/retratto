// Whether the visitor asked the system for less motion. False while the build prerenders pages (no window there):
// the animated version is the one written to the HTML, and the browser corrects it on its first render.
export const prefersStill = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
