// Line-break QA: finds single-word lines, lines ending with short words
// (prepositions, articles, conjunctions, particles) and text overflow.
// Usage: node tools/check-lines.mjs [--no-wrap-css]   (server must run on :3007)
//   --no-wrap-css  disables CSS text-wrap balance/pretty to simulate older browsers
import puppeteer from 'puppeteer';

const WIDTHS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];
const noWrapCss = process.argv.includes('--no-wrap-css');

const detect = () => {
  const NB = ' ';
  const SHORT = new Set('a an the to of in on at by for or and nor but as if via per with from into onto than no not our your its my & + – — / vs'.split(' '));
  const out = [];
  const blocks = new Map();
  const isBlockish = el => !/^(inline|contents)$/.test(getComputedStyle(el).display);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (!n.nodeValue.trim() || n.parentElement.closest('script,style,svg,textarea,option,select,[aria-hidden="true"],.sr-only,[data-ticker]')) ? 2 : 1
  });
  for (let n; (n = walker.nextNode());) {
    let blk = n.parentElement; while (!isBlockish(blk)) blk = blk.parentElement;
    const re = /[^ \t\n\r]+/g; let m;
    while ((m = re.exec(n.nodeValue))) {
      const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      const rects = [...r.getClientRects()].filter(x => x.width > 0);
      if (!rects.length) continue;
      const rc = rects[rects.length - 1];
      if (!blocks.has(blk)) blocks.set(blk, []);
      blocks.get(blk).push({ w: m[0], cy: (rc.top + rc.bottom) / 2, h: rc.height, x: rc.left, right: Math.max(...rects.map(q => q.right)) });
    }
  }
  for (const [blk, words] of blocks) {
    const text = words.map(w => w.w).join(' ').replaceAll(NB, ' ').slice(0, 90);
    const lines = [];
    for (const w of words) {
      const L = lines.find(l => Math.abs(l.cy - w.cy) < Math.max(l.h, w.h) * 0.55);
      if (L) L.words.push(w); else lines.push({ cy: w.cy, h: w.h, words: [w] });
    }
    lines.sort((a, b) => a.cy - b.cy);
    if (lines.length > 1) lines.forEach((l, i) => {
      l.words.sort((a, b) => a.x - b.x);
      const lineTxt = l.words.map(w => w.w).join(' ').replaceAll(NB, ' ');
      const tokens = l.words.flatMap(w => w.w.split(NB)).filter(Boolean);
      if (tokens.length === 1) out.push({ kind: 'SINGLE-WORD LINE', line: lineTxt, block: text });
      const last = l.words[l.words.length - 1].w.split(NB).pop().toLowerCase().replace(/^[“"(]+/, '');
      if (i < lines.length - 1 && SHORT.has(last)) out.push({ kind: `ENDS WITH "${last}"`, line: lineTxt, block: text });
    });
    // text running past its block's content box
    const r = blk.getBoundingClientRect(), cs = getComputedStyle(blk);
    if (!/auto|scroll/.test(cs.overflowX) && r.width > 0) {
      const right = r.right - parseFloat(cs.paddingRight) + 2;
      const over = words.find(w => w.right > right);
      if (over) out.push({ kind: 'OVERFLOW', line: over.w.replaceAll(NB, ' '), block: text });
    }
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push({ kind: 'PAGE SCROLLS SIDEWAYS', line: document.documentElement.scrollWidth + 'px', block: '' });
  return out;
};

const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
let total = 0;
for (const w of WIDTHS) {
  await p.setViewport({ width: w, height: 900 });
  await p.goto('http://localhost:3007', { waitUntil: 'networkidle2' });
  if (noWrapCss) await p.addStyleTag({ content: '*{text-wrap-style:auto !important}' });
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  const found = new Map();
  const cats = await p.evaluate(() => [...document.querySelectorAll('[data-cat]')].map(t => t.dataset.cat));
  for (const c of cats) {
    await p.evaluate(c => document.querySelector(`[data-cat="${c}"]`).click(), c);
    await new Promise(r => setTimeout(r, 50));
    for (const f of await p.evaluate(detect)) found.set(f.kind + '|' + f.line + '|' + f.block, f);
  }
  console.log(`\n=== ${w}px: ${found.size} issue(s)`);
  for (const f of found.values()) console.log(`  [${f.kind}] "${f.line}"  <-  ${f.block}`);
  total += found.size;
}
console.log(`\nTOTAL ${total}${noWrapCss ? ' (CSS text-wrap disabled)' : ''}`);
await b.close();
