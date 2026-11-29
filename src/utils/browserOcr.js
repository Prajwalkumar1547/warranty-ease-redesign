/**
 * In-browser OCR (works with NO backend, also on GitHub Pages).
 * Images -> Tesseract.js.  PDFs -> real text layer first, OCR only for scanned pages.
 * All engine files are served from /ocr (no external CDN needed).
 */
const BASE = `${import.meta.env.BASE_URL || '/'}ocr/`;
const MAX_PDF_PAGES = 5;

let workerPromise = null;
let progressCb = null;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      return createWorker('eng', 1, {
        workerPath: `${BASE}worker.min.js`,
        corePath: BASE,
        langPath: BASE,
        gzip: true,
        workerBlobURL: false,
        logger: (m) => {
          if (progressCb && m.status === 'recognizing text') progressCb(Math.round((m.progress || 0) * 100));
        },
      });
    })().catch((e) => { workerPromise = null; throw e; });
  }
  return workerPromise;
}

async function recognize(imageLike) {
  const worker = await getWorker();
  const { data } = await worker.recognize(imageLike);
  return { text: data.text || '', confidence: (data.confidence || 0) / 100 };
}

async function pdfToText(file, onStatus) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = `${BASE}pdf.worker.min.mjs`;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = Math.min(pdf.numPages, MAX_PDF_PAGES);
  let all = '';
  let confSum = 0;
  let confN = 0;
  for (let i = 1; i <= pages; i++) {
    onStatus && onStatus(`Reading page ${i} of ${pages}…`);
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let text = content.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
    if (text.length >= 40) {
      all += text + '\n';
      confSum += 0.98; confN += 1; // true embedded text
    } else {
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const r = await recognize(canvas);
      all += r.text + '\n';
      confSum += r.confidence; confN += 1;
    }
  }
  return { text: all, confidence: confN ? confSum / confN : 0, pages, truncated: pdf.numPages > pages };
}

/** @returns {Promise<{text:string, confidence:number, engine:string}>} */
export async function runBrowserOcr(file, { onProgress, onStatus } = {}) {
  progressCb = onProgress || null;
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (isPdf) {
    const r = await pdfToText(file, onStatus);
    return { ...r, engine: 'In-browser PDF reader' };
  }
  onStatus && onStatus('Reading text from image…');
  const url = URL.createObjectURL(file);
  try {
    const r = await recognize(url);
    return { ...r, engine: 'In-browser OCR (Tesseract)' };
  } finally {
    URL.revokeObjectURL(url);
  }
}
