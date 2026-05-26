import { promises as fs } from 'fs';
import * as path from 'path';
import puppeteer, { Browser } from 'puppeteer';
import { PDFDocument } from 'pdf-lib';

const TEMPLATES_DIR = path.resolve(__dirname, '../../templates');
const OUTPUT_DIR = path.resolve(__dirname, 'output');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'draft.pdf');

const PAGE_ORDER = [
  'cover',
  'full-image-top',
  'full-image-bottom',
  'full-image',
  'text-only',
  'two-images',
  'final',
];

async function renderPage(browser: Browser, templateName: string): Promise<Uint8Array> {
  const htmlPath = path.join(TEMPLATES_DIR, `${templateName}.html`);
  const html = await fs.readFile(htmlPath, 'utf-8');

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  const pdfBuffer = await page.pdf({
    format: 'A5',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  await page.close();
  return pdfBuffer;
}

async function mergePdfs(buffers: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await PDFDocument.load(buf);
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

async function main() {
  console.log('Запуск Puppeteer...');
  const browser = await puppeteer.launch({ headless: true });

  try {
    const pageBuffers: Uint8Array[] = [];
    for (const name of PAGE_ORDER) {
      console.log(`Рендерим: ${name}`);
      pageBuffers.push(await renderPage(browser, name));
    }

    console.log('Склеиваем PDF...');
    const merged = await mergePdfs(pageBuffers);

    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    await fs.writeFile(OUTPUT_FILE, merged);

    console.log(`Готово: ${OUTPUT_FILE}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
