const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Menu ----------
const burger = document.querySelector('.burger');
const menu = document.getElementById('menu');
const behindMenu = [document.querySelector('main'), document.querySelector('footer')];

function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  behindMenu.forEach((el) => { el.inert = open; });
  if (open) menu.querySelector('a').focus();
}
const menuIsOpen = () => document.body.classList.contains('menu-open');

burger.hidden = false;
burger.addEventListener('click', () => setMenu(!menuIsOpen()));
// The bar too: the name links to #top
[menu, document.querySelector('.bar')].forEach((area) => area.addEventListener('click', (e) => {
  if (e.target.closest('a') && menuIsOpen()) setMenu(false);
}));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuIsOpen()) { setMenu(false); burger.focus(); }
});

// ---------- Scroll progress ----------
const progress = document.querySelector('.progress');
const bar = document.querySelector('.bar');
function onScroll() {
  const h = document.documentElement;
  progress.style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight || 1)})`;
  bar.classList.toggle('scrolled', h.scrollTop > 8);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- Fade in on scroll ----------
// threshold 0, not a percentage: tall elements (an open job) would appear late
const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  e.target.querySelectorAll('.meter').forEach((m) => m.classList.add('in'));
  e.target.querySelectorAll('[data-count]').forEach(countUp);
  reveal.unobserve(e.target);
}), { threshold: 0, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rv').forEach((el) => reveal.observe(el));

function countUp(el) {
  if (reduceMotion) return;
  const to = Number(el.dataset.count);
  const start = performance.now();
  const duration = 1200;
  (function tick(now) {
    const k = Math.min(1, (now - start) / duration);
    el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(tick);
  })(start);
}

// ---------- Timeline ----------
const jobs = [...document.querySelectorAll('.tl-item')];
const allButton = document.getElementById('toggle-all');
const isOpen = (li) => li.classList.contains('is-open');

function setJob(li, open) {
  li.classList.toggle('is-open', open);
  li.querySelector('.tl-toggle').setAttribute('aria-expanded', String(open));
}
function syncAllButton() {
  allButton.textContent = jobs.every(isOpen) ? allButton.dataset.collapse : allButton.dataset.expand;
}

jobs.forEach((li) => {
  setJob(li, isOpen(li));   // the HTML says aria-expanded="true" for all (true without JS)
  li.querySelector('.tl-toggle').addEventListener('click', () => { setJob(li, !isOpen(li)); syncAllButton(); });
});
allButton.hidden = false;
allButton.addEventListener('click', () => {
  const open = !jobs.every(isOpen);
  jobs.forEach((li) => setJob(li, open));
  syncAllButton();
});
syncAllButton();

// ---------- Current section in the menu ----------
const menuLinks = [...menu.querySelectorAll('li a')];
const current = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) menuLinks.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${e.target.id}`)));
}), { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach((s) => current.observe(s));

// ---------- Light / dark switch ----------
// Saved only while it differs from the device: switching back to the device's theme forgets the choice.
const root = document.documentElement;
const deviceDark = matchMedia('(prefers-color-scheme: dark)');
const themeButtons = document.querySelectorAll('.js-theme');
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : deviceDark.matches);
const syncThemeButtons = () => themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(isDark())));

function setTheme(dark) {
  if (dark === deviceDark.matches) delete root.dataset.theme;
  else root.dataset.theme = dark ? 'dark' : 'light';
  try {
    if (root.dataset.theme) localStorage.setItem('theme', root.dataset.theme);
    else localStorage.removeItem('theme');
  } catch { /* storage blocked: works until the page is closed */ }
  syncThemeButtons();
}
themeButtons.forEach((b) => {
  b.hidden = false;
  b.addEventListener('click', () => { setTheme(!isDark()); b.classList.add('just-switched'); });
  const resume = () => b.classList.remove('just-switched');
  b.addEventListener('mouseleave', resume);
  b.addEventListener('blur', resume);
});
deviceDark.addEventListener('change', syncThemeButtons);
syncThemeButtons();

// ---------- Save as PDF ----------
document.querySelectorAll('.js-print').forEach((button) => {
  button.hidden = false;
  button.addEventListener('click', () => { setMenu(false); window.print(); });
});
