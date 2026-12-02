/** @type {import('next').NextConfig} */

// The Kari site lives in app/kari/* but is served on its own domain,
// https://karicoach.app, with clean URLs (no /kari prefix):
//   karicoach.app/roleplays  →  (rewrite)  →  app/kari/roleplays
// trempido.com keeps the portfolio and Umi; its old /kari/* URLs 301
// to the new domain so SEO consolidates there.
const KARI_HOSTS = ['karicoach.app', 'www.karicoach.app']
const TREMPIDO_HOSTS = ['www.trempido.com', 'trempido.com']

// Pick lives on its own domain, https://pickplanner.com. Internally every
// country edition is app/(pick)/pick/[loc]/…; the host rewrite serves the US
// edition at the root and the others under /uk, /es, /de… The old
// trempido.com/pick/* URLs (and the App Store's legal links) 301 there.
const PICK_HOST = 'pickplanner.com'
const PICK_HOSTS = [PICK_HOST, `www.${PICK_HOST}`]
const PICK_LOCS = 'uk|au|es|de|it|nl|be-fr|be'
const PICK_ROOT_EDITION = 'es'
const PICK = `https://${PICK_HOST}`

const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      // cumpli → umi (legacy)
      { source: '/cumpli', destination: '/umi', permanent: true },
      { source: '/cumpli/privacy', destination: '/umi/privacy', permanent: true },
      { source: '/cumpli/terms', destination: '/umi/terms', permanent: true },

      // volante → rondi (the app was renamed 19-nov-2026). The TestFlight build
      // and App Store Connect still link /volante…; same slugs under /rondi.
      { source: '/volante', destination: '/rondi', permanent: true },
      { source: '/volante/:path*', destination: '/rondi/:path*', permanent: true },
      // the old brand assets were referenced as og:image of the /volante pages
      { source: '/images/volante/og-:lang.jpg', destination: '/rondi/og/og-:lang.jpg', permanent: true },

      // www.karicoach.app → apex
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.karicoach.app' }],
        destination: 'https://karicoach.app/:path*',
        permanent: true,
      },

      // on karicoach.app, strip any legacy /kari prefix
      {
        source: '/kari',
        has: [{ type: 'host', value: 'karicoach.app' }],
        destination: 'https://karicoach.app/',
        permanent: true,
      },
      {
        source: '/kari/:path*',
        has: [{ type: 'host', value: 'karicoach.app' }],
        destination: 'https://karicoach.app/:path*',
        permanent: true,
      },

      // www.pickplanner.com → apex
      { source: '/:path*', has: [{ type: 'host', value: PICK_HOSTS[1] }], destination: `${PICK}/:path*`, permanent: true },
      // Until the US edition is live (PUBLISHED in lib/pick/site.ts), the root
      // of the domain sends visitors to the first published edition. Temporary
      // on purpose: "/" becomes the English home later.
      ...PICK_HOSTS.map((host) => ({ source: '/', has: [{ type: 'host', value: host }], destination: `/${PICK_ROOT_EDITION}`, permanent: false })),
      // on pickplanner.com the internal tree is never a public URL
      { source: '/pick/us', has: [{ type: 'host', value: PICK_HOST }], destination: `${PICK}/`, permanent: true },
      { source: '/pick/us/:path*', has: [{ type: 'host', value: PICK_HOST }], destination: `${PICK}/:path*`, permanent: true },
      { source: '/pick/:path*', has: [{ type: 'host', value: PICK_HOST }], destination: `${PICK}/:path*`, permanent: true },
      { source: '/pick', has: [{ type: 'host', value: PICK_HOST }], destination: `${PICK}/`, permanent: true },

      // trempido.com/pick/* → pickplanner.com, old URL shapes mapped to the new ones
      ...TREMPIDO_HOSTS.flatMap((host) => {
        const r = (source, destination) => ({ source, has: [{ type: 'host', value: host }], destination: `${PICK}${destination}`, permanent: true })
        return [
          r('/pick', '/'),
          r('/pick/es', '/es'),
          r('/pick/es/recetas', '/es/recetas'),
          r('/pick/es/recetas/:slug', '/es/recetas/:slug'),
          r('/pick/es/colecciones/:slug', '/es/ideas'),
          r('/pick/es/supermercados/:slug', '/es/menu-semanal/:slug'),
          r('/pick/es/:doc(privacidad|terminos|aviso-legal)', '/es/:doc'),
          r('/pick/recipes', '/recipes'),
          r('/pick/recipes/:slug', '/recipes/:slug'),
          r('/pick/collections/:slug', '/meal-ideas'),
          r('/pick/supermarkets/:slug', '/meal-plans/:slug'),
          r('/pick/llms.txt', '/llms.txt'),
          r('/pick/:path*', '/:path*'),
        ]
      }),

      // trempido.com/kari/* moved permanently to the new domain
      ...TREMPIDO_HOSTS.flatMap((host) => [
        {
          source: '/kari',
          has: [{ type: 'host', value: host }],
          destination: 'https://karicoach.app/',
          permanent: true,
        },
        {
          source: '/kari/:path*',
          has: [{ type: 'host', value: host }],
          destination: 'https://karicoach.app/:path*',
          permanent: true,
        },
      ]),
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        // pickplanner.com: US edition at the root, the others under their prefix
        ...PICK_HOSTS.flatMap((host) => {
          const w = (source, destination) => ({ source, has: [{ type: 'host', value: host }], destination })
          return [
            w('/', '/pick/us'),
            w('/sitemap.xml', '/pick-meta/sitemap.xml'),
            w('/robots.txt', '/pick-meta/robots.txt'),
            w('/llms.txt', '/pick-meta/llms.txt'),
            w(`/:loc(${PICK_LOCS})`, '/pick/:loc'),
            w(`/:loc(${PICK_LOCS})/:path*`, '/pick/:loc/:path*'),
            // everything else is a US page; assets and the internal trees stay as they are
            // (google*.html is the Search Console verification file in /public)
            w('/:path((?!pick/|pick$|pick-meta/|images/|_next/|api/|favicon|icon|apple-icon|google[0-9a-f]+\\.html).+)', '/pick/us/:path'),
          ]
        }),
        // karicoach.app serves the app/kari/* tree at the root
        ...KARI_HOSTS.flatMap((host) => [
          {
            source: '/',
            has: [{ type: 'host', value: host }],
            destination: '/kari',
          },
          {
            source: '/sitemap.xml',
            has: [{ type: 'host', value: host }],
            destination: '/kari/sitemap.xml',
          },
          {
            source: '/robots.txt',
            has: [{ type: 'host', value: host }],
            destination: '/kari/robots.txt',
          },
          {
            source: '/llms.txt',
            has: [{ type: 'host', value: host }],
            destination: '/kari/llms.txt',
          },
          {
            source: '/og/:variant',
            has: [{ type: 'host', value: host }],
            destination: '/kari/og/:variant',
          },
          {
            // category pages are the only other two-segment URLs on karicoach.app
            source: '/roleplays/:slug',
            has: [{ type: 'host', value: host }],
            destination: '/kari/roleplays/:slug',
          },
          {
            // everything else without a file extension, except assets and
            // the kari/umi trees themselves (kari is redirect-stripped above)
            source: '/:path((?!kari|umi|images|_next|api|favicon|icon|apple-icon|.*\\..*).+)',
            has: [{ type: 'host', value: host }],
            destination: '/kari/:path',
          },
        ]),
      ],
    }
  },
}

export default nextConfig
