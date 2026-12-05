import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { render, routes } from './site.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const root = dirname(source);
const origin = 'https://nardoto.com.br';
const text = {
  pt: { more: 'Ver a página completa', download: 'Baixar e testar o Studio', installments: 'Ver opção anual e instalação', guide: 'Veja os tutoriais, as avaliações e as condições de teste na página completa do Studio.' },
  en: { more: 'See the full page in Portuguese', download: 'Download Studio', installments: 'See annual billing and installation (Portuguese)', guide: 'The full Studio page includes tutorials, reviews, and trial details.' },
};
const absolutePath = (lang, route) => lang === 'en' ? `/en${route}` : route === '/studio/' ? '/studio/visao-geral/' : route;
const staticPath = (path) => join(root, ...path.split('/').filter(Boolean), 'index.html');

for (const lang of ['pt', 'en']) {
  const en = lang === 'en';
  const label = text[lang];
  for (const route of routes) {
    const path = absolutePath(lang, route);
    const pt = `${origin}${absolutePath('pt', route)}`;
    const enUrl = `${origin}${absolutePath('en', route)}`;
    const seo = `<link rel="canonical" href="${origin}${path}"><link rel="alternate" hreflang="pt-BR" href="${pt}"><link rel="alternate" hreflang="en-US" href="${enUrl}"><link rel="alternate" hreflang="x-default" href="${pt}"><meta property="og:type" content="website"><meta property="og:url" content="${origin}${path}"><meta property="og:image" content="${origin}/vitrine/media/studio.webp">`;
    let html = render(lang, route)
      .replace('<meta name="robots" content="noindex,nofollow">', seo)
      .replaceAll('href="/studio/"', 'href="/studio/visao-geral/"')
      .replaceAll('src="/media/', 'src="/vitrine/media/')
      .replaceAll('href="/media/', 'href="/vitrine/media/')
      .replace('href="/style.css"', 'href="/vitrine/style.css"')
      .replace('<script type="module" src="/client.js"></script>', '<script type="module" src="/vitrine/client.js"></script><script type="module" src="/vitrine/commerce.js"></script>')
      .replace('<section class="wrap section faq">', '<section class="wrap section faq" id="duvidas">');
    if (route === '/') {
      html = html.replace('</main>', '<script src="/vitrine/legacy.js"></script></main>')
        .replace('<div class="offer-grid">', '<div class="offer-grid" id="escolher">')
        .replace('</head>', '<script async src="https://www.googletagmanager.com/gtag/js?id=G-WSY9CWHH19"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","G-WSY9CWHH19");</script></head>');
    }
    if (route === '/studio/') {
      html = html.replace('</ul></section>', `</ul><p>${label.guide} <a class="text-link" href="/studio/">${label.more}</a></p></section>`);
      html = html.replace(en ? '>See downloads<' : '>Ver downloads<', `>${label.download}<`)
        .replace(/href="https:\/\/github\.com\/LoopLess-nardoto\/nardoto-studio-releases\/releases\/latest"/, `href="/studio/?lang=${lang}#teste"`);
    }
    if (route === '/planos/') {
      html = html.replace(/href="\/(?:en\/)?studio\/assinatura\/\?periodo=mensal"/, `href="https://labs.nardoto.com.br/checkout-studio.html?moeda=${en ? 'usd' : 'brl'}&amp;interval=month"`)
        .replace(/href="\/(?:en\/)?flow\/assinatura\/"/, 'href="https://labs.nardoto.com.br/checkout-flow.html"')
        .replace('</article></div></div></section>', ` <a class="text-link" href="/flow.html#preco">${label.installments}</a></article></div></div></section>`);
    }
    const target = staticPath(path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, html.replace(/[^\S\r\n]+$/gm, '') + '\n');
  }
}

const sitemap = ['pt', 'en'].flatMap(lang => routes.map(route => `${origin}${absolutePath(lang,route)}`));
await writeFile(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Vitrine: ${sitemap.length} páginas geradas`);
