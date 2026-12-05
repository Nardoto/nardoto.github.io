const ref = new URLSearchParams(location.search).get('ref');
if (ref) {
  for (const link of document.querySelectorAll('a[href]')) {
    const url = new URL(link.href);
    const local = url.origin === location.origin && !link.getAttribute('href').startsWith('#');
    const studioCheckout = url.origin === 'https://labs.nardoto.com.br' && url.pathname === '/checkout-studio.html';
    if (!local && !studioCheckout) continue;
    if (!url.searchParams.has('ref')) url.searchParams.set('ref', ref);
    link.href = url.href;
  }
}
