// Mobile QA: overlap between text boxes, sideways scrolling, tiny text, small tap targets,
// content cut off at the screen edge. Usage: node tools/check-mobile.mjs   (server on :3007)
import puppeteer from 'puppeteer';

const WIDTHS = [320, 360, 375, 390, 414, 430, 600, 768, 820];

const audit = () => {
  const out = [];
  const vw = innerWidth;
  const visible = el => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    for (let a = el; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || +c.opacity === 0) return false; }
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  };
  const skip = el => el.closest('[aria-hidden="true"],.sr-only,[data-ticker],svg,dialog:not([open]),.mbar,header,[data-mobile-menu],#mobile-menu') || (el.closest('details:not([open])') && !el.closest('summary'));
  const label = el => (el.innerText || el.value || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 60);

  // text leaf elements
  const leaves = [...document.querySelectorAll('body *')].filter(el =>
    !skip(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && visible(el));

  for (const el of leaves) {
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) out.push(['TINY TEXT ' + fs + 'px', label(el)]);
    // text cut off inside its own box (e.g. an unbreakable line wider than the card)
    if (!el.classList.contains('hit') && el.scrollWidth > el.clientWidth + 1 && !/auto|scroll/.test(getComputedStyle(el).overflowX) && getComputedStyle(el).display !== 'inline') out.push(['CLIPPED', label(el)]);
    // text hidden by an ancestor that clips (overflow hidden), other than intentional horizontal scrollers
    {
      const rg = document.createRange(); rg.selectNodeContents(el);
      const tr = [...rg.getClientRects()].filter(q => q.width > 1);
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const c = getComputedStyle(a);
        if (/auto|scroll/.test(c.overflowX)) break;
        if (/hidden|clip/.test(c.overflowX)) {
          const ar = a.getBoundingClientRect();
          if (tr.some(q => q.right > ar.right + 1 || q.left < ar.left - 1)) out.push(['HIDDEN BY FRAME', label(el)]);
          break;
        }
      }
    }
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) {
      // ignore content inside horizontal scrollers
      let sc = false; for (let a = el.parentElement; a; a = a.parentElement) { const c = getComputedStyle(a); if (/auto|scroll|hidden/.test(c.overflowX) && a.getBoundingClientRect().width <= vw) { sc = true; break; } }
      if (!sc) out.push(['OFF SCREEN', label(el)]);
    }
  }
  // overlap between text leaves that are not nested in each other
  const rects = leaves.map(el => {
    // measure actual text extents using a range
    const rg = document.createRange(); rg.selectNodeContents(el);
    const rs = [...rg.getClientRects()].filter(q => q.width > 1 && q.height > 1);
    return { el, rs };
  });
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const A = rects[i], B = rects[j];
    if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
    let hit = false;
    for (const a of A.rs) { for (const b of B.rs) {
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 3 && oy > 3) { hit = true; break; } } if (hit) break; }
    if (hit) out.push(['OVERLAP', label(A.el) + '  <>  ' + label(B.el)]);
  }
  // tap targets
  for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,label.pick')) {
    if (skip(el) || !visible(el)) continue;
    if (el.closest('p, li') && el.tagName === 'A' && !el.className.includes('btn')) continue; // inline text links
    const t = el.matches('label.pick') ? el.querySelector('span') : el;
    const r = t.getBoundingClientRect();
    const extra = el.classList.contains('hit') ? 24 : 0; // .hit adds an invisible 12px tap margin
    if (r.height + extra < 40 || r.width + extra < 40) out.push(['SMALL TAP ' + Math.round(r.width) + 'x' + Math.round(r.height), label(el)]);
  }
  if (document.documentElement.scrollWidth > vw) out.push(['PAGE SCROLLS SIDEWAYS', document.documentElement.scrollWidth + 'px']);
  return out;
};

const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
let total = 0;
for (const w of WIDTHS) {
  await p.setViewport({ width: w, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3007', { waitUntil: 'networkidle2' });
  await p.evaluate(async () => {
    document.querySelectorAll('.reveal').forEach(e => e.classList.add('visible'));
  });
  await new Promise(r => setTimeout(r, 1200));
  const found = new Map();
  for (const f of await p.evaluate(audit)) found.set(f.join('|'), f);
  console.log(`\n=== ${w}px: ${found.size}`);
  for (const [k, v] of found.values()) console.log(`  [${k}] ${v}`);
  total += found.size;
}
console.log('\nTOTAL ' + total);
await b.close();
