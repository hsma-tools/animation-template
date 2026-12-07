// Checks the documentation site (docs/) before it is built. Run by `npm run docs:build`.
//   - every link to another page and every #anchor resolves (VitePress checks pages, not anchors);
//   - every option the tools read (opt('name') or '--name' in tools/*.mjs) is in docs/reference/commands.md;
//   - no page is called claude.md in any case: Claude Code would read it as a CLAUDE.md instruction file on
//     Windows and macOS, whose file names ignore case.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const problems = [];

// VitePress's heading slugs.
const slug = (s) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase();
const plain = (s) => s.replace(/`([^`]*)`/g, '$1').replace(/\*\*?([^*]+)\*\*?/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();

const pages = fs
  .readdirSync(DOCS, { recursive: true })
  .map((f) => String(f).split(path.sep).join('/'))
  .filter((f) => f.endsWith('.md') && !f.startsWith('node_modules/') && !f.startsWith('.vitepress/'));

for (const f of pages) if (/(^|\/)claude\.md$/i.test(f)) problems.push(`docs/${f}: rename it (Claude Code would read it as CLAUDE.md)`);

const anchors = {};
const bodies = {};
for (const f of pages) {
  const md = fs.readFileSync(path.join(DOCS, f), 'utf8').replace(/\r\n/g, '\n');
  bodies[f] = md;
  const set = new Set();
  let fence = false;
  for (const line of md.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && line.match(/^#{1,6}\s+(.*?)\s*$/);
    if (m) set.add(slug(plain(m[1])));
  }
  anchors[f] = set;
}

/** The page a link points at, from page `from`, or null when it isn't a docs page. */
function target(from, href) {
  let p = href;
  if (p.startsWith('/')) p = p.slice(1);
  else p = path.posix.join(path.posix.dirname(from), p);
  p = path.posix.normalize(p).replace(/\.(md|html)$/, '');
  for (const c of [p === '' || p === '.' ? 'index' : p, `${p}/index`]) if (pages.includes(`${c}.md`)) return `${c}.md`;
  return null;
}

for (const f of pages) {
  const md = bodies[f].replace(/```[\s\S]*?```/g, '');
  for (const [, raw] of md.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    if (/^(https?:|mailto:)/.test(raw)) continue;
    const [href, hash] = raw.split('#');
    if (href.startsWith('/shots/')) {
      if (!fs.existsSync(path.join(DOCS, 'public', href))) problems.push(`docs/${f}: missing image ${href} (npm run docs:shots)`);
      continue;
    }
    const page = href ? target(f, href) : f;
    if (!page) {
      problems.push(`docs/${f}: link to a page that doesn't exist: ${raw}`);
      continue;
    }
    if (hash && !anchors[page].has(hash)) problems.push(`docs/${f}: no heading #${hash} in docs/${page}`);
  }
}

// Options the tools read, against the commands reference.
const commands = bodies['reference/commands.md'] ?? '';
const SKIP = new Set(['help']);
for (const tool of ['render', 'frames', 'site', 'align', 'status', 'icons', 'contrast']) {
  const src = fs.readFileSync(path.join(ROOT, 'tools', `${tool}.mjs`), 'utf8');
  const names = new Set([...src.matchAll(/\bopt\('([\w-]+)'/g), ...src.matchAll(/['"`]--([a-z][\w-]+)['"`]/g)].map((m) => m[1]));
  for (const n of names) if (!SKIP.has(n) && !commands.includes(`--${n}`)) problems.push(`tools/${tool}.mjs reads --${n}, which docs/reference/commands.md doesn't mention`);
}

if (problems.length) {
  console.error(`Docs check: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Docs check: ${pages.length} pages, links, anchors and tool options all fine.`);
