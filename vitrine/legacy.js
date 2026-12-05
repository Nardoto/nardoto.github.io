(() => {
  const routes = new Map([
    ['hub', '#tour'], ['inicio', '#tour'], ['apps', '#escolher'],
    ['studio', '/studio/visao-geral/'], ['app-studio', '/studio/visao-geral/'],
    ['flow', '/flow/'], ['app-flow', '/flow/'], ['app-lite', '/lite/'], ['app-editor', '/editor/'],
    ['app-sync', 'https://labs.nardoto.com.br/dashboard.html'], ['cast', '/cast.html'], ['app-cast', '/cast.html'],
    ['lore', '/lore.html'], ['app-lore', '/lore.html'], ['app-ide', 'https://labs.nardoto.com.br/ide.html'],
    ['precos', '/planos/'], ['producoes', '/producoes/'], ['outros', '/recursos/'], ['outros-sec', '/recursos/'],
    ['duvidas', '/recursos/#duvidas'], ['faq', '/recursos/#duvidas'],
    ['avaliacoes', '/studio/#avaliacoes'], ['depoimentos', '/studio/#avaliacoes'],
  ]);
  const localize = path => location.pathname.startsWith('/en/') && /^\/(?:studio\/visao-geral\/|flow\/|planos\/|producoes\/|recursos\/)/.test(path)
    ? `/en${path.replace('/studio/visao-geral/', '/studio/')}` : path;
  function follow() {
    const path = routes.get(location.hash.slice(1));
    if (!path) return;
    const target = new URL(localize(path), location.href);
    if (target.origin === location.origin) target.search = location.search;
    location.replace(target.href);
  }
  window.addEventListener('hashchange', follow);
  follow();
})();
