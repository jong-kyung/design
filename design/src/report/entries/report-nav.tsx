import { observeSections } from '../observeSections.js';
// Keep native anchors usable offline and let the browser own fragment navigation.
for (const nav of document.querySelectorAll('nav[data-nkzw-report-nav]')) {
  const sections = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')).flatMap(
    (link) => {
      const target = document.getElementById(link.hash.slice(1));
      return target ? [{ link, target }] : [];
    },
  );
  if (!sections.length) {
    continue;
  }

  observeSections(
    sections.map(({ target }) => target),
    (index) => {
      const { link } = sections[index];
      if (link.getAttribute('aria-current') !== 'location') {
        nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
        link.setAttribute('aria-current', 'location');
      }
    },
  );
}
