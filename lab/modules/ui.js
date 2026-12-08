export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || (value === false && !name.startsWith('aria-'))) continue;
    if (name === 'class') node.className = value;
    else if (name.startsWith('on') && typeof value === 'function') node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true && !name.startsWith('aria-') ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

const paths = {
  home: ['M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-4.8v-6h-5.4v6H4.5A1.5 1.5 0 0 1 3 19.5z'],
  chart: ['M3.5 20.5h17', 'M6.5 16.5v-5m5.5 5v-9m5.5 9v-13'],
  book: ['M12 6c-2.9-2.2-6-2.7-9-1.7v14.5c3-1 6.1-.5 9 1.7 2.9-2.2 6-2.7 9-1.7V4.3c-3-1-6.1-.5-9 1.7Zm0 0v14.5'],
  sliders: ['M4 6h8m4 0h4M4 12h3m4 0h9M4 18h12m3 0h1', 'M12 4v4m-5 2v4m9 2v4'],
  calculator: ['M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z', 'M8 8h8m-8 5h1m2.5 0h1m2.5 0h1m-8 4h1m2.5 0h1m2.5 0h1'],
  wrench: ['M21 5.6a5.4 5.4 0 0 1-6.7 6.7L7 19.6a2.1 2.1 0 0 1-3-3l7.3-7.3A5.4 5.4 0 0 1 18 2.6l-3 3 .6 2.2 2.4.8z'],
  checklist: ['M9 6h11M9 12h11M9 18h11M3 5.8l1.1 1.2L6 4.8m-3 7 1.1 1.2L6 10.8m-3 7 1.1 1.2L6 16.8'],
  heart: ['M20.8 8.6c0 4.4-5.4 8.2-8.8 11.1-3.4-2.9-8.8-6.7-8.8-11.1C3.2 5.7 5.1 4 7.6 4c2 0 3.4 1.1 4.4 2.6C13 5.1 14.4 4 16.4 4c2.5 0 4.4 1.7 4.4 4.6z'],
  user: ['M16 7.2a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4.5 20v-1.1a5.9 5.9 0 0 1 5.9-5.9h3.2a5.9 5.9 0 0 1 5.9 5.9V20'],
  sun: ['M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4'],
  moon: ['M20.7 14A8.6 8.6 0 0 1 10 3.3 8.7 8.7 0 1 0 20.7 14z'],
  chevron: ['m9 6 6 6-6 6'],
  down: ['m6 9 6 6 6-6'],
  search: ['M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15 15l4.5 4.5'],
  coin: ['M19 7c0 1.7-3.1 3-7 3s-7-1.3-7-3 3.1-3 7-3 7 1.3 7 3Zm0 0v5c0 1.7-3.1 3-7 3s-7-1.3-7-3V7m14 5v5c0 1.7-3.1 3-7 3s-7-1.3-7-3v-5'],
  swords: ['m3 3 4 .4 13 13-3.8 3.8-13-13zM21 3l-4 .4-5.6 5.7m-1.7 5.6-4.5 4.5-2.1-2.1 6.3-6.3M5.8 13.8l4.4 4.4m6-2.4 4.4 4.4'],
  shop: ['m3 8 2.2-4h13.6L21 8v2.5c0 2-3 2.8-4.5 1.2-1.2 1.5-3.5 1.5-4.5 0-1 1.5-3.3 1.5-4.5 0C6 13.3 3 12.5 3 10.5zM5 13v7h14v-7m-9 7v-4h4v4'],
  calendar: ['M4 6h16v14H4zM4 10h16M8 4v4m8-4v4'],
  plus: ['M12 5v14M5 12h14'],
  close: ['m6 6 12 12M18 6 6 18'],
  check: ['m5 12 4 4L19 6'],
  download: ['M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4'],
  upload: ['M12 15V3m-4 4 4-4 4 4M4 16v4h16v-4'],
  shield: ['M12 3 5 6v5c0 4.3 2.4 7.5 7 10 4.6-2.5 7-5.7 7-10V6z','m8.8 11.5 2 2 4.4-4.4'],
  refresh: ['M19.5 9A8 8 0 1 0 20 14m.5-10v5H15'],
  clock: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z','M12 7.5v5l3.2 2'],
  file: ['M6 3.8h8l4 4V20H6zm8 0v4h4m-9 4h6m-6 3.5h6'],
  globe: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0ZM3.5 12h17M12 3.5c4.1 4.1 4.1 12.9 0 17-4.1-4.1-4.1-12.9 0-17z'],
  package: ['m3.5 7 8.5-4 8.5 4v10L12 21l-8.5-4zm0 0 8.5 4 8.5-4M12 11v10m-4.2-16 8.5 4'],
  spark: ['M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z'],
  info: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0zM12 10.8v5m0-7.6h.01'],
  chevrons: ['m8 5 4 4 4-4m-8 14 4-4 4 4'],
  external: ['M14 4h6v6m0-6-9 9m8 0v6H5V5h6'],
  lock: ['M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M6 10.5h12v9H6zM12 14v2'],
  flask: ['M9 3h6m-5 0v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3M8.5 14h7'],
  diamond: ['M7 4h10l4 6-9 10-9-10zm-4 6h18m-14-6 5 16 5-16'],
  card: ['M7 4.5h10v15H7zM10 8h4m-4 4h4m-4 4h2'],
  layers: ['m3 10 9-5 9 5-9 5zm0 4 9 5 9-5'],
};

const aliases = {bar: 'chart', activity: 'chart', list: 'checklist', accounts: 'user', account: 'user', build: 'sliders', settings: 'sliders', filter: 'sliders', wallet: 'coin', money: 'coin', loot: 'package', archive: 'package', sword: 'swords', market: 'shop', storefront: 'shop', bookmark: 'heart', tool: 'wrench', arrow: 'chevron', briefcase: 'package', bottle: 'flask', potion: 'flask', anvil: 'wrench', gem: 'diamond', trinket: 'diamond', cards: 'card', scroll: 'file'};

export function icon(name, size = 20) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'ui-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.65');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const definition of paths[aliases[name] || name] || paths.info) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', definition);
    svg.append(path);
  }
  return svg;
}

export const local = {
  get(name, fallback) {
    try { return JSON.parse(localStorage.getItem(`roweb:${name}`)) ?? fallback; }
    catch { return fallback; }
  },
  set(name, value) {
    try { localStorage.setItem(`roweb:${name}`, JSON.stringify(value)); return true; }
    catch { return false; }
  },
};

export function downloadBlob(blob, name) {
  const link = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

export function pageHeading(title, description, trailing) {
  return el('header', { class: 'page-heading' }, el('div', {}, el('h1', {}, title), description && el('p', { class: 'muted' }, description)), trailing);
}
