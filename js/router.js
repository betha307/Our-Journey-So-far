/* ==========================================================================
   THE BEAUTIFUL ACCIDENT — chapter router
   Hash-based cinematic routing over static semantic HTML.
   Without JavaScript every view stays visible in reading order (see CSS).
   ========================================================================== */

const ROUTES = ['/', '/origin', '/signal', '/voice', '/mystery', '/plan',
  '/meeting', '/hands', '/frames', '/motion', '/archive', '/disciplines', '/testimony', '/letter'];

const views = [...document.querySelectorAll('.view')];
const railLinks = [...document.querySelectorAll('[data-rail]')];
const topnavLinks = [...document.querySelectorAll('.topnav a')];
const chapterHud = document.getElementById('chapterHud');
const wipe = document.getElementById('routeWipe');

const scrollPositions = new Map();
let currentRoute = null;
let firstRender = true;
let wipeTimer = 0;

const routeFromHash = () => {
  const hash = window.location.hash;
  if (!hash || hash === '#' || hash === '#top') return '/';
  if (!hash.startsWith('#/')) return null; /* in-page anchors (#main) are left alone */
  const path = hash.slice(1); /* "#/origin" -> "/origin" */
  return ROUTES.includes(path) ? path : '/';
};

const railKey = (route) => (route === '/' ? 'hub' : route.slice(1));

const showView = (route, { focus = true } = {}) => {
  const nextHash = route === '/' ? '#/' : `#${route}`;
  const nextView = views.find((view) => view.dataset.route === nextHash) || views[0];
  const prevView = views.find((view) => view.classList.contains('is-active'));

  if (prevView === nextView && currentRoute === route) return;

  /* remember where we were inside the outgoing view */
  if (prevView) {
    scrollPositions.set(currentRoute, window.scrollY);
    prevView.classList.remove('is-active');
  }

  nextView.classList.add('is-active');
  currentRoute = route;
  document.body.dataset.route = nextHash;
  document.title = nextView.dataset.title || 'The Beautiful Accident — An Archive of Us';

  /* chapter HUD + navigation states */
  const key = railKey(route);
  const index = ROUTES.indexOf(route);
  if (chapterHud) chapterHud.textContent = route === '/' ? 'CORE' : `CH ${String(index).padStart(2, '0')} / 13`;
  railLinks.forEach((link) => link.classList.toggle('is-active', link.dataset.rail === key));
  topnavLinks.forEach((link) => {
    const target = link.getAttribute('href');
    link.classList.toggle('is-active', target === nextHash);
  });

  /* cinematic gold sweep — fast, never obstructive */
  if (!firstRender && wipe && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    wipe.classList.remove('is-sweeping');
    void wipe.offsetWidth; /* restart the animation */
    wipe.classList.add('is-sweeping');
    window.clearTimeout(wipeTimer);
    wipeTimer = window.setTimeout(() => wipe.classList.remove('is-sweeping'), 700);
  }

  /* scroll: restore the chapter's position, or start at the top */
  const saved = scrollPositions.get(route) || 0;
  window.scrollTo({ top: saved, behavior: 'auto' });

  /* let the 3D core re-compose itself for this chapter */
  window.archiveScene?.setChapter?.(nextHash);

  /* focus the chapter heading for keyboard / screen-reader users */
  if (focus && !firstRender) {
    const heading = nextView.querySelector('h1, h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  firstRender = false;
};

const navigate = () => {
  const route = routeFromHash();
  if (route === null) return; /* plain in-page anchor — keep the current view */
  showView(route, { focus: false });
};

window.addEventListener('hashchange', navigate);

export const startRouter = () => {
  /* initial route (supports deep links like /#/letter from the QR card) */
  const route = routeFromHash();
  showView(route === null ? '/' : route, { focus: false });
};

export const goTo = (route) => {
  const hash = route === '/' ? '#/' : `#${route}`;
  if (window.location.hash === hash) showView(route);
  else window.location.hash = hash;
};
