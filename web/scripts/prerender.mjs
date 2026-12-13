// Runs after both builds (browser bundle in dist/, page renderer in dist-ssr/). Writes one HTML file per page with
// its content and head already in it: search engines and link previews read the page without running JavaScript,
// and GitHub Pages answers every public page with 200 (it serves /foto-3x4 from foto-3x4.html).
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const ssrDir = fileURLToPath(new URL('../dist-ssr/', import.meta.url))
const { render, metaFor, PUBLIC_PATHS, APP_PATHS } = await import(pathToFileURL(ssrDir + 'entry-server.js').href)

const template = readFileSync(dist + 'index.html', 'utf8')
  // The head below replaces the generic one in index.html.
  .replace(/\s*<meta name="description"[^>]*>/, '')
  .replace(/\s*<meta property="og:[^>]*>/g, '')
  .replace(/<title>[^<]*<\/title>/, '')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function head(m) {
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="robots" content="${m.noindex ? 'noindex' : 'index, follow, max-image-preview:large'}" />`,
    `<link rel="canonical" href="${esc(m.url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Retratto" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(m.url)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:width" content="600" />`,
    `<meta property="og:image:height" content="804" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(m.jsonLd ?? []).map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`),
  ]
  return tags.map((t) => '    ' + t).join('\n')
}

function page(path, body) {
  return template
    .replace('</head>', `${head(metaFor(path))}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
}

const fileOf = (path) => (path === '/' ? 'index.html' : path.slice(1) + '.html')

for (const path of PUBLIC_PATHS) writeFileSync(dist + fileOf(path), page(path, render(path)))
// Signed-in screens and unknown addresses: the app shell, kept out of search results.
for (const path of APP_PATHS) writeFileSync(dist + fileOf(path), page(path, ''))
writeFileSync(dist + '404.html', page('/404', ''))

const today = new Date().toISOString().slice(0, 10)
const site = metaFor('/').url.replace(/\/$/, '')
writeFileSync(
  dist + 'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    PUBLIC_PATHS.map((p) => `  <url><loc>${metaFor(p).url}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    `\n</urlset>\n`,
)
writeFileSync(
  dist + 'robots.txt',
  `User-agent: *\nAllow: /\n${APP_PATHS.map((p) => `Disallow: ${p}`).join('\n')}\n\nSitemap: ${site}/sitemap.xml\n`,
)

rmSync(ssrDir, { recursive: true, force: true })
console.log(`prerendered ${PUBLIC_PATHS.length} pages, ${APP_PATHS.length} app shells, sitemap and robots`)
