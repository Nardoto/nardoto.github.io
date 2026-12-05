const menu = document.querySelector('.menu');
const mobileNav = document.querySelector('#mobile-nav');
const setMenu = (open) => {
  menu.setAttribute('aria-expanded', String(open));
  mobileNav.hidden = !open;
};
menu.addEventListener('click', () => setMenu(mobileNav.hidden));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:850px)').addEventListener('change', () => setMenu(false));

const tablist = document.querySelector('[data-tour]');
if (tablist) {
  const tabs = [...tablist.querySelectorAll('[data-tab]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', document.querySelector('#tour').getAttribute('aria-label'));
  const select = (index, focus = false) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(index === i));
      tab.tabIndex = index === i ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  };
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener('click', (event) => { event.preventDefault(); select(i); });
    tab.addEventListener('keydown', (event) => {
      const next = { ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+tabs.length-1)%tabs.length, Home:0, End:tabs.length-1, ' ':i }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    });
  });
  const panelIndex = panels.findIndex(panel => `#${panel.id}` === location.hash);
  select(panelIndex < 0 ? 1 : panelIndex);
}

const periodButtons = [...document.querySelectorAll('[data-period]')];
const interval = new Map([['mensal', 'month'], ['trimestral', 'quarter'], ['semestral', 'semester'], ['anual', 'year']]);
for (const button of periodButtons) {
  button.addEventListener('click', () => {
    periodButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelector('[data-studio-price]').textContent = button.dataset.price;
    document.querySelector('[data-studio-bill]').textContent = button.dataset.bill;
    const purchase = document.querySelector('.studio-sub');
    const url = new URL(purchase.href);
    url.searchParams.set('interval', interval.get(button.dataset.period));
    purchase.href = url.href;
  });
}
