import { copy } from './copy.mjs';

export const routes = ['/', '/studio/', '/flow/', '/producoes/', '/recursos/', '/planos/'];
const account = 'https://labs.nardoto.com.br/dashboard.html';
const releases = 'https://github.com/LoopLess-nardoto/nardoto-studio-releases/releases/latest';
const checkout = 'https://labs.nardoto.com.br/checkout-';
const pathFor = (language, path) => (language === 'en' ? '/en' : '') + path;
const img = (id, alt, attr = '') => `<img src="/media/${id}.webp" alt="${alt}" ${attr}>`;
const icon = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${{
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>', down:'<path d="M12 5v14m-6-6 6 6 6-6"/>', external:'<path d="M8 16 17 7M9 7h8v8"/>', check:'<path d="m5 12 4 4L19 6"/>', play:'<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>', globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>', menu:'<path d="M4 7h16M4 12h16M4 17h16"/>', radar:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="m12 12 7-7"/>', studio:'<path d="M4 7h16v13H4zm0 0 15-4m-11 3-1-2m6 1-1-2"/>', flow:'<rect x="3" y="6" width="13" height="11" rx="2"/><path d="m16 10 5-3v9l-5-3"/>', editor:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 14h18m-10 0v6m5-4v4"/>',
}[name]}</svg>`;

export function render(language, route, search = new URLSearchParams()) {
  const t = copy[language];
  const en = language === 'en';
  const link = (path) => path.startsWith('/') ? pathFor(language, path) : path;
  const anchor = (path, text, style = 'button', glyph = 'arrow') => `<a class="${style}" href="${link(path)}">${text}${icon(glyph)}</a>`;
  const brand = `<a class="brand" href="${link('/')}">${img('mark', '', 'width="31" height="31"')}<span>Nardoto</span></a>`;
  const navigation = routes.slice(1).map((path, index) => `<a href="${link(path)}"${route === path ? ' aria-current="page"' : ''}>${t.nav[index]}</a>`).join('');
  const list = (items) => `<ul class="checklist">${items.map(item => `<li>${icon('check')}${item}</li>`).join('')}</ul>`;
  const intro = (tuple) => `<div class="page-intro"><h1>${tuple[0]}</h1><p>${tuple[1]}</p></div>`;
  const heading = (tuple) => `<div class="section-heading"><h2>${tuple[0]}</h2><p>${tuple[1]}</p></div>`;
  const heroActions = `<div class="actions">${anchor('/planos/', t.primary, 'button primary')}${anchor('/#tour', t.sample, 'button secondary', 'down')}</div>`;
  const signs = `<div class="signs"><span>${icon('check')}${t.platform}</span><span>${icon('check')}${t.included}</span></div>`;
  const tour = `<section id="tour" class="wrap demo" aria-label="${t.demo}">
    <div class="demo-top"><span class="chrome-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${t.demo}</span><span class="demo-mark">NARDOTO / STUDIO</span></div>
    <div class="tour-tabs" data-tour>${t.steps.map(([name, id], i) => `<a id="step-${i}" data-tab="${i}" href="#panel-${i}">${icon(id)}${name}</a>`).join('')}</div>
    ${t.steps.map(([name, id, title, desc], i) => `<figure id="panel-${i}" data-panel="${i}">${img(id, `${t.studio[0]} — ${name}`, i === 1 ? 'width="1152" height="648" fetchpriority="high"' : 'loading="lazy"')}<figcaption><span class="step-no">0${i + 1} / 04</span><div><strong>${title}</strong><p>${desc}</p></div></figcaption></figure>`).join('')}
  </section>`;
  const works = `<div class="work-grid">${t.works.map(([title, kind, image, id]) => `<a class="work" href="https://youtu.be/${id}" target="_blank" rel="noopener" aria-label="${title} — ${t.youtube}"><div class="work-img">${img(image, '', 'loading="lazy"')}<span class="play">${icon('play')}</span></div><div class="work-label"><span><strong>${title}</strong><small>${kind}</small></span>${icon('external')}</div></a>`).join('')}</div>`;
  const offerCards = `<div class="offer-grid">${[[t.studio, t.studioPoints, 'studio', t.moreStudio], [t.flow, t.flowPoints, 'flow', t.moreFlow]].map(([offer, points, id, action]) => `<article class="offer ${id}"><p class="product-id">${icon(id)}${offer[0]}</p><h3>${offer[2]}</h3><p>${offer[3]}</p>${list(points)}${anchor(`/${id}/`, action, id === 'studio' ? 'button primary' : 'button secondary')}</article>`).join('')}</div>`;
  const faq = `<section class="wrap section faq"><h2>${t.faqTitle}</h2><div>${t.faq.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`;
  const walkthrough = anchor(`https://youtu.be/${en ? 'UhUm_dSgyIU' : '3oceS0ZOlnE'}`, en ? 'Watch the full Studio walkthrough' : 'Assistir à demonstração completa do Studio', 'text-link', 'external');
  const end = `<section class="wrap end"><h2>${t.end}</h2>${anchor('/planos/', t.primary, 'button primary')}</section>`;
  const subscription = (id) => `/${id}/assinatura/`;
  const periods = [
    ['197','197', en ? 'every month' : 'por mês'],
    ['185','555', en ? 'every 3 months' : 'a cada 3 meses'],
    ['173','1.038', en ? 'every 6 months' : 'a cada 6 meses'],
    ['161','1.932', en ? 'per year' : 'por ano'],
  ];
  function priceStudio() {
    const current = en ? 'US$ 59' : 'R$ 197';
    return `<article class="offer studio pricing"><p class="product-id">${icon('studio')}${t.studio[0]}</p><p>${t.studio[1]}</p>
      ${en ? '' : `<div class="periods" role="group" aria-label="Período de cobrança">${periods.map(([month, total, interval], i) => `<button type="button" aria-pressed="${i === 0}" data-price="R$ ${month}" data-bill="${t.billing}: R$ ${total} ${interval}." data-period="${['mensal','trimestral','semestral','anual'][i]}">${t.terms[i]}</button>`).join('')}</div>`}
      <div class="price"><strong data-studio-price>${current}</strong><span>${t.month}</span></div><p class="bill" data-studio-bill aria-live="polite">${t.billing}: ${current} ${en ? 'every month' : 'por mês'}.</p>
      ${list(t.studioPoints)}${anchor(subscription('studio') + '?periodo=mensal', t.chooseStudio, 'button primary studio-sub')}</article>`;
  }
  const priceFlow = `<article class="offer pricing"><p class="product-id">${icon('flow')}${t.flow[0]}</p><p>${t.flow[1]}</p><div class="price"><strong>R$ 117</strong><span>${t.month}</span></div><p class="bill">${en ? t.regionFlow : `${t.billing}: R$ 117 por mês.`}</p>${list(t.flowPoints)}${anchor(subscription('flow'), t.chooseFlow, 'button secondary')}</article>`;
  let main = '';
  let title = 'Nardoto';
  if (route === '/') {
    main = `<section class="hero wrap"><h1>${t.hero[0]}</h1><p>${t.hero[1]}</p>${heroActions}${signs}</section>${tour}
      <section class="section wrap">${heading(t.proof)}${works}<div class="section-link">${anchor('/producoes/', t.allWork, 'text-link')}</div></section>
      <section class="section wrap">${heading(t.choice)}${offerCards}</section>${end}`;
    title += ` — ${t.hero[0]}`;
  } else if (route === '/studio/' || route === '/flow/') {
    const studio = route === '/studio/';
    const product = studio ? t.studio : t.flow;
    const details = studio ? t.studioDetail : t.flowDetail;
    title = product[0];
    main = `<section class="wrap product-hero"><div><p class="product-id">${icon(studio ? 'studio' : 'flow')}${product[0]}</p>${intro(details)}<div class="actions">${anchor(studio ? '/planos/#studio' : '/planos/#flow', t.primary, 'button primary')}${anchor(studio ? releases : 'https://nardoto.com.br/flow.html', t.productAccess[studio ? 0 : 1], 'button secondary', 'external')}</div></div><div class="product-shot">${img(studio ? 'studio' : 'flow', product[0], 'fetchpriority="high"')}</div></section>
      <section class="wrap section product-depth"><div><h2>${product[1]}</h2><p>${product[3]}</p>${studio ? `<div class="section-link">${walkthrough}</div>` : ''}</div>${list(studio ? t.studioPoints : t.flowPoints)}</section>${studio ? `<section class="wrap section">${heading(t.proof)}${works}</section>` : ''}${faq}${end}`;
  } else if (route === '/planos/') {
    title = `${t.nav[4]} — Nardoto`;
    main = `<section class="wrap page">${intro(t.planIntro)}<div class="offer-grid price-grid"><div id="studio">${priceStudio()}</div><div id="flow">${priceFlow}</div></div></section>${faq}`;
  } else if (route === '/producoes/') {
    title = `${t.nav[2]} — Nardoto`;
    main = `<section class="wrap page">${intro([t.proofLabel, t.proof[1]])}${works}</section>${end}`;
  } else if (route === '/recursos/') {
    title = `${t.nav[3]} — Nardoto`;
    main = `<section class="wrap page">${intro(t.resource)}<div class="resource-groups">${[[0,3],[3,9],[9,12]].map(([start, stop], i) => `<section><h2>${t.groups[i]}</h2>${t.links.slice(start, stop).map(([text, desc, url]) => `<a href="${link(url)}"><span><strong>${text}</strong><small>${desc}</small></span>${icon(url.startsWith('/') ? 'arrow' : 'external')}</a>`).join('')}</section>`).join('')}</div></section>${faq}`;
  } else if (['/studio/assinatura/', '/flow/assinatura/'].includes(route)) {
    const isStudio = route.startsWith('/studio/');
    const intervalIndex = en ? 0 : Math.max(0, ['mensal','trimestral','semestral','anual'].indexOf(search.get('periodo')));
    const interval = ['month', 'quarter', 'semester', 'year'][intervalIndex];
    const target = `${checkout}${isStudio ? `studio.html?moeda=${en ? 'usd' : 'brl'}&amp;interval=${interval}` : 'flow.html'}`;
    const total = isStudio ? (en ? 'US$ 59' : `R$ ${periods[intervalIndex][1]}`) : 'R$ 117';
    const summary = `${t.billing}: ${total} ${isStudio ? periods[intervalIndex][2] : periods[0][2]}.`;
    title = t.preview[0];
    main = `<section class="wrap page preview">${intro(t.preview)}<p class="preview-summary"><strong>${isStudio ? t.studio[0] : t.flow[0]}</strong> · ${summary}</p><div class="actions">${anchor(target, t.preview[2], 'button primary', 'external')}${anchor('/planos/', t.preview[3], 'button secondary')}</div></section>`;
  } else {
    title = t.missing;
    main = `<section class="wrap page">${intro([t.missing, ''])}${anchor('/', t.home, 'button primary')}</section>`;
  }
  const other = pathFor(en ? 'pt' : 'en', route);
  return `<!doctype html><html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="${t.hero[1]}"><title>${title}</title><link rel="icon" href="/media/mark.webp"><link rel="preload" as="font" href="/media/inter.woff2" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script type="module" src="/client.js"></script></head><body>
  <a class="skip" href="#main">${t.skip}</a><header class="masthead"><div class="wrap topbar">${brand}<nav class="main-nav" aria-label="${t.menu}">${navigation}</nav><div class="header-actions"><a class="language" aria-label="${t.switchLabel}" href="${other}" lang="${en ? 'pt-BR' : 'en-US'}">${icon('globe')}${t.switch}</a><a class="account" href="${account}">${t.login}${icon('external')}</a><button class="menu" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="${t.menu}">${icon('menu')}</button></div></div><nav id="mobile-nav" class="mobile-nav wrap" aria-label="${t.menu}" hidden>${navigation}<a href="${account}">${t.login}</a></nav></header>
  <main id="main">${main}</main><footer class="footer"><div class="wrap footer-inner"><div>${brand}<p>${t.footer}</p></div><nav aria-label="Nardoto">${navigation}</nav><div class="legal"><a href="https://nardoto.com.br/termos.html">${t.legal[0]}</a><a href="https://nardoto.com.br/privacidade.html">${t.legal[1]}</a></div></div></footer></body></html>`;
}
