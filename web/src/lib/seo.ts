// Title, description and structured data of every page. The build writes them into each prerendered HTML file
// (what search engines and link previews read), and the app updates them when navigating inside the site.
import { LANDINGS, landingBySlug, type Faq, type Landing } from './landing'
import { CONTACT_EMAIL } from './legal'

export const SITE_URL = 'https://retratto.com.br'
const NAME = 'Retratto'

export type PageMeta = {
  title: string
  description: string
  /** Absolute URL of the page, without a trailing slash except for the home page. */
  url: string
  image: string
  noindex?: boolean
  jsonLd?: object[]
}

const abs = (path: string) => SITE_URL + path
const DEFAULT_IMAGE = abs('/exemplos/ana-linkedin.jpg')

const organization = {
  '@type': 'Organization',
  '@id': abs('/#org'),
  name: NAME,
  url: abs('/'),
  logo: abs('/logo-512.png'),
  email: CONTACT_EMAIL,
}

const offers = [
  { '@type': 'Offer', name: '1 foto grátis na primeira conta', price: '0', priceCurrency: 'BRL' },
  { '@type': 'Offer', name: 'Pacote de 5 fotos', price: '10.00', priceCurrency: 'BRL' },
  { '@type': 'Offer', name: 'Pacote de 10 fotos', price: '15.00', priceCurrency: 'BRL' },
]

const faqPage = (faq: Faq[]) => ({
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
})

const graph = (...items: object[]) => [{ '@context': 'https://schema.org', '@graph': items }]

export const HOME_FAQ: Faq[] = [
  ['A foto fica parecida comigo?', 'A IA mantém seus traços, tom de pele, barba e cabelo. Com selfies de frente e boa luz o resultado fica melhor. Se algum estilo falhar, o crédito volta para você.'],
  ['O que acontece com as minhas selfies?', 'São usadas só para gerar as fotos e não ficam guardadas. As fotos prontas ficam em Minhas fotos por 48 horas e depois são apagadas.'],
  ['Quais estilos existem?', 'São 15 ocasiões, entre elas LinkedIn, 3x4, formatura, saúde, advocacia, imóveis, beleza, tecnologia, gastronomia e agro. Em cada uma você escolhe o fundo, a roupa e a expressão. Sem ideia? O botão Aleatório monta uma para você.'],
  ['Quanto custa?', 'Toda conta nova ganha 1 foto grátis, no estilo que você quiser, depois de confirmar o e-mail. Depois, cada foto usa 1 crédito, e você compra créditos por Pix: 5 fotos por R$ 10 ou 10 fotos por R$ 15. Os créditos não vencem.'],
  ['Serve para RG ou passaporte?', 'Não. A foto 3x4 é para currículo, crachá e cadastros. Documentos oficiais pedem a foto tirada pelo próprio órgão.'],
  ['Quanto tempo demora?', 'De 10 a 30 segundos para as fotos ficarem prontas. Se ninguém usou o site nos últimos minutos, o primeiro acesso pode levar até um minuto.'],
  ['Posso apagar a minha conta?', 'Sim, a qualquer momento, no menu da sua conta (toque na sua inicial, no topo da página). A conta e todas as fotos são excluídas na hora.'],
]

const home: PageMeta = {
  title: 'Retratto · Fotos profissionais com IA a partir de uma selfie',
  description:
    'Envie uma selfie e receba fotos profissionais para LinkedIn, currículo, 3x4 e formatura em segundos. 15 ocasiões, a primeira foto é grátis.',
  url: abs('/'),
  image: DEFAULT_IMAGE,
  jsonLd: graph(
    organization,
    { '@type': 'WebSite', '@id': abs('/#site'), name: NAME, url: abs('/'), inLanguage: 'pt-BR', publisher: { '@id': abs('/#org') } },
    {
      '@type': 'Service',
      name: 'Fotos profissionais com IA',
      serviceType: 'Fotografia profissional gerada por inteligência artificial',
      provider: { '@id': abs('/#org') },
      areaServed: 'BR',
      offers,
    },
    faqPage(HOME_FAQ),
  ),
}

function landingMeta(l: Landing): PageMeta {
  const url = abs('/' + l.slug)
  return {
    title: l.title,
    description: l.description,
    url,
    image: abs(`/exemplos/ana-${l.occasion}.jpg`),
    jsonLd: graph(
      organization,
      {
        '@type': 'Service',
        name: l.h1,
        description: l.description,
        url,
        serviceType: l.name,
        provider: { '@id': abs('/#org') },
        areaServed: 'BR',
        image: [abs(`/exemplos/ana-${l.occasion}.jpg`), abs(`/exemplos/joao-${l.occasion}.jpg`)],
        offers,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: abs('/') },
          { '@type': 'ListItem', position: 2, name: l.name, item: url },
        ],
      },
      faqPage(l.faq),
    ),
  }
}

const simple = (path: string, title: string, description: string, noindex = false): PageMeta => ({
  title,
  description,
  url: abs(path),
  image: DEFAULT_IMAGE,
  noindex,
})

const PAGES: Record<string, PageMeta> = {
  '/': home,
  '/privacidade': simple('/privacidade', 'Política de privacidade · Retratto', 'Como o Retratto trata suas selfies, fotos e dados pessoais.'),
  '/termos': simple('/termos', 'Termos de uso · Retratto', 'Regras de uso do Retratto, créditos, pagamentos e responsabilidades.'),
  '/entrar': simple('/entrar', 'Entrar · Retratto', home.description, true),
  '/estudio': simple('/estudio', 'Nova foto · Retratto', home.description, true),
  '/fotos': simple('/fotos', 'Minhas fotos · Retratto', home.description, true),
  '/creditos': simple('/creditos', 'Comprar créditos · Retratto', home.description, true),
}

export function metaFor(pathname: string): PageMeta {
  const path = pathname.replace(/\/+$/, '') || '/'
  const landing = landingBySlug(path.slice(1))
  return PAGES[path] ?? (landing ? landingMeta(landing) : { ...home, noindex: true })
}

/** Pages search engines should list, for the sitemap and the prerender. */
export const PUBLIC_PATHS = ['/', ...LANDINGS.map((l) => '/' + l.slug), '/privacidade', '/termos']
/** Signed-in screens: served as plain app shells, kept out of search results. */
export const APP_PATHS = ['/entrar', '/estudio', '/fotos', '/creditos']
