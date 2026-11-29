/**
 * Document file storage.
 *  1) Backend running  -> file saved on the server (backend/uploads) + OCR text saved in the database.
 *  2) Backend offline   -> file saved in this browser (IndexedDB), NOT as a giant text string.
 * Either way the protection only keeps a small reference { id, storage, fileName, ... }.
 */
const DB_NAME = 'warrantyease-files';
const STORE = 'files';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const tx = async (mode, fn) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : undefined);
    t.onerror = () => reject(t.error);
  });
};

export const formatBytes = (n) => {
  if (!n && n !== 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
};

async function sha256(file) {
  try {
    const buf = await file.arrayBuffer();
    const h = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}

/** Save a file. Returns a small reference object (never the file itself). */
export async function saveDocument(file, meta = {}) {
  const base = {
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSizeBytes: file.size,
    fileSize: formatBytes(file.size),
    documentType: meta.documentType || 'Document',
    uploadDate: new Date().toISOString().split('T')[0],
    ocrEngine: meta.ocrEngine || null,
    ocrConfidence: meta.ocrConfidence != null ? Math.round(meta.ocrConfidence * 100) : null,
    ocrStatus: meta.ocrText ? 'Read' : 'Not read',
    ocrText: (meta.ocrText || '').slice(0, 6000),
  };

  // 1) Try the server
  try {
    const fd = new FormData();
    fd.append('file', file);
    if (meta.protectionId) fd.append('protection_id', meta.protectionId);
    if (meta.claimId) fd.append('claim_id', meta.claimId);
    if (meta.documentType) fd.append('document_type', meta.documentType);
    if (meta.ocrEngine) fd.append('ocr_engine', meta.ocrEngine);
    if (meta.ocrConfidence != null) fd.append('ocr_confidence', String(meta.ocrConfidence));
    if (meta.ocrText) fd.append('ocr_text', meta.ocrText);
    if (meta.extracted) fd.append('extracted_json', JSON.stringify(meta.extracted));
    const res = await fetch('/api/documents', { method: 'POST', body: fd, signal: AbortSignal.timeout(20000) });
    if (res.ok) {
      const d = await res.json();
      return { ...base, id: d.id, storage: 'server', duplicate: !!d.duplicate };
    }
  } catch { /* offline -> device storage */ }

  // 2) Device storage (IndexedDB)
  const hash = await sha256(file);
  const id = `doc-${hash ? hash.slice(0, 16) : Date.now()}`;
  let duplicate = false;
  try {
    const existing = await tx('readonly', (s) => s.get(id));
    duplicate = !!existing;
    if (!existing) await tx('readwrite', (s) => s.put({ id, blob: file, name: file.name, type: file.type }));
  } catch (e) {
    return { ...base, id, storage: 'none', error: 'Could not store the file on this device.' };
  }
  return { ...base, id, storage: 'device', duplicate };
}

const urlCache = new Map();

/** Returns a URL the browser can show or download, or null if the file is not available. */
export async function getDocumentUrl(doc, { download = false } = {}) {
  if (!doc || !doc.id) return null;
  if (doc.storage === 'server') return `/api/documents/${doc.id}/file${download ? '?download=true' : ''}`;
  if (doc.storage === 'device') {
    if (urlCache.has(doc.id)) return urlCache.get(doc.id);
    try {
      const rec = await tx('readonly', (s) => s.get(doc.id));
      if (rec?.blob) {
        const u = URL.createObjectURL(rec.blob);
        urlCache.set(doc.id, u);
        return u;
      }
    } catch { /* ignore */ }
  }
  return null;
}

export async function deleteDocumentFile(doc) {
  if (!doc?.id) return;
  if (doc.storage === 'server') {
    try { await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' }); } catch { /* ignore */ }
  } else if (doc.storage === 'device') {
    try { await tx('readwrite', (s) => s.delete(doc.id)); } catch { /* ignore */ }
    urlCache.delete(doc.id);
  }
}

export async function downloadDocument(doc) {
  const url = await getDocumentUrl(doc, { download: true });
  if (!url) return false;
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.fileName || 'document';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}
