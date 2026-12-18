// Checks the built site in dist/. Run it after a build, with npm run check. It fails if:
// - an address in legacy-urls.txt has no file in dist/;
// - a page or stylesheet loads anything from another host (links to other sites are fine);
// - a text color in brand/tokens.css has too little contrast, or the two copies of the dark colors differ;
// - the home page is over its size limit.
// It reads the markup only: it can't see a request made by a script.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

// The limits
const minContrast = 4.5; // WCAG AA, for normal text
const maxHomeBytes = 200_000;

// --- Old addresses ---
// Other sites link to the addresses in legacy-urls.txt, so each one must still have a file in dist/.

// The file that serves an address: /blog/ is blog/index.html.
export const fileFor = (url) => (url.endsWith('/') ? `${url}index.html` : url).slice(1);

// The addresses in the list: the lines that start with "/". Comments and blank lines are skipped.
export const addresses = (list) =>
  list
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('/'));

// --- Requests to other hosts ---
// Visiting a page must not contact any other site. This finds every address that the browser would load by itself, in
// HTML and in CSS, and keeps those on another host. Ordinary links are ignored: they load only when clicked.

// Own files are written as /path, so a full address (https://… or //…) counts as another host.
const isExternal = (url) => /^\s*(https?:)?\/\//i.test(url);

// The attributes that make a browser load something, by element. <link> depends on its rel, below.
const loads = {
  script: ['src'],
  img: ['src', 'srcset'],
  source: ['src', 'srcset'],
  video: ['src', 'poster'],
  audio: ['src'],
  track: ['src'],
  iframe: ['src'],
  embed: ['src'],
  input: ['src'],
  object: ['data'],
  image: ['href', 'xlink:href'],
  use: ['href', 'xlink:href'],
};
// The kinds of <link> that make the browser contact the address. Others, such as canonical, only describe the page.
const loadingRels = new Set([
  'stylesheet',
  'icon',
  'apple-touch-icon',
  'manifest',
  'preload',
  'modulepreload',
  'prefetch',
  'preconnect',
  'dns-prefetch',
]);

// Every opening tag in a page, as its name and attributes. Comments and the code inside scripts are dropped first, so
// that markup quoted there isn't taken for real tags.
function tags(html) {
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
  return [...markup.matchAll(/<([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)].map(([, name, rest]) => ({
    name: name.toLowerCase(),
    attributes: Object.fromEntries(
      [...rest.matchAll(/([a-z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)].map((m) => [
        m[1].toLowerCase(),
        m[2] ?? m[3] ?? m[4],
      ]),
    ),
  }));
}

// The CSS inside a page's <style> elements.
const styleBlocks = (html) => [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);

// Every address that CSS loads, through url(…) or @import "…".
export function cssUrls(css) {
  return [
    ...[...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)].map((m) => m[1] ?? m[2] ?? m[3]),
    ...[...css.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2]),
  ];
}

// What a stylesheet loads from other hosts.
export const externalInCss = (css) => cssUrls(css).filter(isExternal);

// What a page loads from other hosts: through its tags, its style="…" attributes and its <style> elements.
export function externalInHtml(html) {
  const urls = tags(html).flatMap(({ name, attributes }) => {
    const found = (loads[name] ?? []).flatMap((attribute) => {
      const value = attributes[attribute];
      if (!value) return [];
      // srcset lists several images, each followed by its size: "/a.png 1x, /b.png 2x".
      return attribute === 'srcset' ? value.split(',').map((part) => part.trim().split(/\s+/)[0]) : [value];
    });
    const rels = (attributes.rel ?? '').toLowerCase().split(/\s+/);
    if (name === 'link' && attributes.href && rels.some((rel) => loadingRels.has(rel))) found.push(attributes.href);
    if (attributes.style) found.push(...cssUrls(attributes.style));
    return found;
  });
  return [...urls, ...styleBlocks(html).flatMap(cssUrls)].filter(isExternal);
}

// --- Contrast ---
// Text must be readable in both themes. This reads the color variables in brand/tokens.css and compares each text color
// with each background, using the WCAG formulas.

// How bright a #rrggbb color looks, from 0 (black) to 1 (white).
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// The contrast between two colors, in either order: from 1 (the same) to 21 (black on white).
export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// The #rrggbb variables set in the rule that starts with exactly this selector.
function colors(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`brand/tokens.css has no rule for ${selector}`);
  const rule = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...rule.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]));
}

// The dark colors are written twice in brand/tokens.css: once for the theme button and once for the system setting.
// The contrast is checked on the first copy, and the second must be identical to it.
export function contrastProblems(css) {
  const light = colors(css, ':root');
  const dark = colors(css, ":root[data-theme='dark']");
  const systemDark = colors(css, ":root:not([data-theme='light'])");
  const problems = [];
  for (const [theme, set] of Object.entries({ light, dark })) {
    for (const text of ['ink', 'muted', 'accent']) {
      for (const background of ['paper', 'sheet']) {
        if (!set[text] || !set[background]) {
          problems.push(`${theme}: --${text} or --${background} is missing`);
          continue;
        }
        const ratio = contrast(set[text], set[background]);
        if (ratio < minContrast) {
          problems.push(`${theme}: --${text} on --${background} is ${ratio.toFixed(2)}:1, under ${minContrast}:1`);
        }
      }
    }
  }
  for (const name of new Set([...Object.keys(dark), ...Object.keys(systemDark)])) {
    if (dark[name] !== systemDark[name]) problems.push(`dark: --${name} differs between the toggle and the system theme`);
  }
  return problems;
}

// --- Home page size ---
// Adds up what a first visit to the home page downloads. Each font is split into files by alphabet, and a browser
// fetches only the files whose characters appear on the page, so only those are counted.

// Whether a CSS unicode-range ("U+??,U+131,U+2000-206F") covers any of these characters.
export function coversAny(range, characters) {
  const spans = range.split(',').map((part) => {
    const [from, to] = part.trim().replace(/^U\+/i, '').split('-');
    return [parseInt(from.replaceAll('?', '0'), 16), parseInt((to ?? from).replaceAll('?', 'F'), 16)];
  });
  return characters.some((character) => spans.some(([from, to]) => character >= from && character <= to));
}

// What a first visit downloads: the page, its stylesheets, scripts and images, and the fonts whose characters it uses.
// Text is counted compressed, as GitHub Pages sends it. Icons are left out.
function homeBytes(dist) {
  const read = (url) => readFileSync(join(dist, url));
  const page = read('index.html');
  const html = page.toString();
  const all = tags(html);
  const stylesheets = all.filter((t) => t.name === 'link' && t.attributes.rel === 'stylesheet').map((t) => t.attributes.href);
  const scripts = all.filter((t) => t.name === 'script' && t.attributes.src).map((t) => t.attributes.src);
  const images = all.filter((t) => t.name === 'img' && t.attributes.src).map((t) => t.attributes.src);

  // The characters on the page, then the font files that cover any of them.
  const text = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, '');
  const characters = [...new Set(text)].map((character) => character.codePointAt(0));
  const css = [...stylesheets.map((url) => read(url).toString()), ...styleBlocks(html)].join('\n');
  const fonts = [...css.matchAll(/@font-face\s*\{([^}]*)\}/gi)]
    .filter(([, face]) => coversAny(face.match(/unicode-range:\s*([^;}]+)/i)?.[1] ?? 'U+0-10FFFF', characters))
    .flatMap(([, face]) => cssUrls(face))
    .filter((url) => !url.startsWith('data:')); // already counted, inside the stylesheet

  const sum = (sizes) => sizes.reduce((total, size) => total + size, 0);
  return (
    gzipSync(page).length +
    sum([...stylesheets, ...scripts].map((url) => gzipSync(read(url)).length)) +
    sum([...new Set([...images, ...fonts])].map((url) => read(url).length))
  );
}

// --- Running the checks ---
// Runs all four and collects every problem before failing, so that one run shows everything there is to fix.
function main() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const dist = join(root, 'dist');
  if (!existsSync(join(dist, 'index.html'))) {
    console.error('dist/ has no site in it: run npm run build first');
    process.exit(1);
  }
  const problems = [];

  const old = addresses(readFileSync(join(root, 'legacy-urls.txt'), 'utf8'));
  if (old.length === 0) problems.push('legacy-urls.txt lists no addresses');
  for (const url of old) {
    if (!existsSync(join(dist, fileFor(url)))) problems.push(`${url} was published and is missing from dist/`);
  }

  const files = readdirSync(dist, { recursive: true }).filter((file) => /\.(html|css)$/.test(file));
  for (const file of files) {
    const content = readFileSync(join(dist, file), 'utf8');
    const external = file.endsWith('.css') ? externalInCss(content) : externalInHtml(content);
    for (const url of external) problems.push(`${file} loads ${url} from another host`);
  }

  problems.push(...contrastProblems(readFileSync(join(root, 'brand/tokens.css'), 'utf8')));

  const bytes = homeBytes(dist);
  const size = `${Math.round(bytes / 1000)} KB of ${maxHomeBytes / 1000} KB`;
  if (bytes > maxHomeBytes) problems.push(`the home page is too big: ${size}`);

  if (problems.length > 0) {
    for (const problem of problems) console.error(`✗ ${problem}`);
    process.exit(1);
  }
  console.log(`✓ ${old.length} old addresses are in dist/`);
  console.log(`✓ ${files.length} pages and stylesheets load nothing from another host`);
  console.log(`✓ text colors have at least ${minContrast}:1 contrast in both themes`);
  console.log(`✓ the home page is ${size}`);
}

// Only when run directly: the tests import this file without starting the checks.
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
