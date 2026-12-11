# GTA Plumbing Service — website

Single-page static site (no build step): `index.html` + `assets/`.

## Deploy

1. **GitHub:** create a repository (private recommended) and push this folder.
2. **Vercel:** *Add New → Project → Import* the repository. Leave every setting as detected:
   `vercel.json` already tells Vercel there is nothing to install or build and to serve the folder as is.
3. **Domain:** in Vercel → Project → Settings → Domains, add `www.gta-plumbing.com` and `gta-plumbing.com`
   (set the apex to redirect to `www`, which is the canonical address used in the SEO tags).

## Before launch

- **Form:** set `data-endpoint` on the form in `index.html` (search for `data-endpoint=""`) to a form backend URL,
  e.g. Formspree. Without it, sending a request opens the visitor's email app.
- **Domain in tags:** if the final domain is not `www.gta-plumbing.com`, replace it in `index.html`, `robots.txt` and `sitemap.xml`.
- **Placeholders:** testimonials and project photos are placeholders until the client provides real ones.
- After going live: submit `https://www.gta-plumbing.com/sitemap.xml` in Google Search Console,
  and check the link preview with the Facebook Sharing Debugger.

## Local development

```
npm install            # puppeteer (QA tools) and tailwindcss (CSS build)
npm run build:css      # rebuild assets/css/tw.css after changing any Tailwind class in index.html
node serve.mjs         # http://localhost:3007
node tools/check-mobile.mjs   # mobile layout audit (overlaps, clipping, tap targets)
node tools/check-lines.mjs    # line-break audit (single-word lines, hanging short words)
```

Styles: Tailwind is compiled to `assets/css/tw.css` (config in `tailwind.config.cjs`) instead of the CDN.
The compiled file is committed and deployed as-is, so run `npm run build:css` before every push that touches classes.
