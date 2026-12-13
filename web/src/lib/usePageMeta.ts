import { useEffect } from 'react'
import { metaFor } from './seo'

// Keeps the tab title, description, canonical link and robots rule in step with the page shown. The prerendered
// HTML already has the right ones for the first page; this covers navigation inside the app.
export function usePageMeta(pathname: string) {
  useEffect(() => {
    const m = metaFor(pathname)
    document.title = m.title
    setHead('meta[name="description"]', 'meta', { name: 'description' }, 'content', m.description)
    setHead('link[rel="canonical"]', 'link', { rel: 'canonical' }, 'href', m.url)
    setHead('meta[name="robots"]', 'meta', { name: 'robots' }, 'content', m.noindex ? 'noindex' : 'index, follow')
  }, [pathname])
}

function setHead(selector: string, tag: string, attrs: Record<string, string>, key: string, value: string) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement(tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
    document.head.appendChild(el)
  }
  el.setAttribute(key, value)
}
