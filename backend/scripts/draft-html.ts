import { promises as fs } from 'fs';
import * as path from 'path';
import puppeteer from 'puppeteer';

const TEMPLATES_DIR = path.resolve(__dirname, '../../templates');
const OUTPUT_DIR = path.resolve(__dirname, 'output');
const OUTPUT_HTML = path.join(OUTPUT_DIR, 'draft.html');
const OUTPUT_PDF = path.join(OUTPUT_DIR, 'draft.html.pdf');

const PAGE_ORDER = [
  'cover',
  'full-image-top',
  'full-image-bottom',
  'full-image',
  'text-only',
  'two-images',
  'final',
];

function extract(html: string, tag: 'style' | 'body'): string[] {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

async function buildHtml(): Promise<string> {
  const styles: string[] = [];
  const bodies: string[] = [];

  for (const name of PAGE_ORDER) {
    const raw = await fs.readFile(path.join(TEMPLATES_DIR, `${name}.html`), 'utf-8');
    styles.push(`<!-- styles: ${name} -->\n<style>${extract(raw, 'style').join('\n')}</style>`);
    bodies.push(`<!-- page: ${name} -->\n${extract(raw, 'body').join('\n')}`);
  }

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>Draft book</title>
  <style>
    /* override: гарантируем разрыв страницы между .page */
    .page { break-after: page; }
    .page:last-child { break-after: auto; }
    /* override: 7 шаблонов задают html,body фиксированной A5 — это убивает скролл в браузере */
    html, body {
      width: auto !important;
      height: auto !important;
      overflow: auto !important;
      background: #888 !important;
    }
    /* в браузере — лёгкий зазор между листами для наглядности; в PDF не виден (break-after режет) */
    .page { margin: 8mm auto !important; box-shadow: 0 4px 24px rgba(0,0,0,0.25) !important; }
    @media print {
      .page { margin: 0 !important; box-shadow: none !important; }
    }
  </style>
${styles.join('\n')}
</head>
<body>
${bodies.join('\n')}
</body>
</html>`;
}

async function renderPdf(html: string): Promise<Uint8Array> {
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    return await page.pdf({
      format: 'A5',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
  } finally {
    await browser.close();
  }
}

async function main() {
  console.log('Склеиваем HTML...');
  const html = await buildHtml();

  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_HTML, html, 'utf-8');
  console.log(`HTML: ${OUTPUT_HTML}`);

  console.log('Рендерим PDF из единого HTML...');
  const pdf = await renderPdf(html);
  await fs.writeFile(OUTPUT_PDF, pdf);
  console.log(`PDF:  ${OUTPUT_PDF}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
