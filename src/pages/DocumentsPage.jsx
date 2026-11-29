import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Search, Download, Eye, FileScan, Plus, X, FileImage, HardDrive, Cloud, AlertCircle } from 'lucide-react';
import { getDocumentUrl, downloadDocument } from '../utils/docStore';

const isIns = (d) => /insurance|policy/i.test(`${d.documentType || ''} ${d.folder || ''}`);

function Thumb({ doc }) {
  const [url, setUrl] = useState(null);
  const isImage = /^image\//.test(doc.mimeType || '') || /\.(png|jpe?g|webp)$/i.test(doc.fileName || '');
  useEffect(() => {
    let alive = true;
    if (isImage) getDocumentUrl(doc).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [doc.id, doc.storage]);
  return (
    <div className="doc-thumb">
      {url ? <img src={url} alt="" /> : isImage ? <FileImage size={30} /> : <FileText size={30} />}
    </div>
  );
}

function PreviewModal({ doc, onClose }) {
  const [url, setUrl] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    getDocumentUrl(doc).then((u) => { if (alive) { setUrl(u); setLoaded(true); } });
    return () => { alive = false; };
  }, [doc.id]);
  const isPdf = /pdf/i.test(doc.mimeType || '') || /\.pdf$/i.test(doc.fileName || '');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div><h3 style={{ margin: 0 }}>{doc.fileName}</h3><small style={{ color: '#667096' }}>{doc.documentType} · {doc.productName || ''}</small></div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">
          {!loaded ? <p>Loading…</p> : !url ? (
            <div className="vs-empty"><AlertCircle size={26} style={{ margin: '0 auto .5rem', display: 'block' }} />
              The file itself is not available on this device. It may have been saved on another device or browser.</div>
          ) : isPdf ? (
            <iframe src={url} title={doc.fileName} style={{ width: '100%', height: 520, border: '1px solid #e3e8f2', borderRadius: 12 }} />
          ) : (
            <img src={url} alt={doc.fileName} style={{ maxWidth: '100%', maxHeight: 520, display: 'block', margin: '0 auto', borderRadius: 12 }} />
          )}
          {doc.ocrText ? (
            <details style={{ marginTop: '1rem' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '.85rem' }}>Text read from this document</summary>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: '.78rem', background: '#f5f7fb', padding: '.8rem', borderRadius: 10, maxHeight: 220, overflow: 'auto' }}>{doc.ocrText}</pre>
            </details>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function DocumentsPage({ protections = [], onOpenOcrModal, onOpenAddModal }) {
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('all');
  const [preview, setPreview] = useState(null);
  const [notice, setNotice] = useState('');

  // Only REAL stored files. Nothing is invented for items that have no file.
  const docs = useMemo(
    () => protections.flatMap((p) => (p.documents || []).filter((d) => d && d.id).map((d) => ({
      ...d, brand: d.brand || p.brand, productName: d.productName || p.productName || p.model, serialNumber: p.serialNumber,
    }))),
    [protections]
  );
  const withoutFile = protections.filter((p) => !(p.documents || []).some((d) => d && d.id));

  const shown = docs.filter((d) => {
    if (folder === 'warranty' && isIns(d)) return false;
    if (folder === 'insurance' && !isIns(d)) return false;
    const hay = `${d.fileName} ${d.brand} ${d.productName} ${d.documentType}`.toLowerCase();
    return !q.trim() || hay.includes(q.trim().toLowerCase());
  });

  const onDownload = async (d) => {
    const ok = await downloadDocument(d);
    if (!ok) { setNotice('This file is not available on this device.'); setTimeout(() => setNotice(''), 5000); }
  };

  const ocrBadge = (d) =>
    d.ocrStatus === 'Read'
      ? <span className="badge ok">Text read{d.ocrConfidence ? ` · ${d.ocrConfidence}%` : ''}</span>
      : <span className="badge info">Not scanned</span>;

  return (
    <div>
      <style>{`
        .doc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:1rem}
        .doc-card{background:#fff;border-radius:1.25rem;padding:1rem;box-shadow:0 4px 18px rgba(37,57,125,.05);display:flex;flex-direction:column;gap:.55rem}
        .doc-thumb{height:130px;border-radius:1rem;background:#eef2f8;display:grid;place-items:center;overflow:hidden;color:#667096}
        .doc-thumb img{width:100%;height:100%;object-fit:cover}
        .doc-card h4{margin:0;font-size:.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .doc-card small{color:#667096;font-size:.74rem}
        .doc-actions{display:flex;gap:.4rem;margin-top:auto}
        .doc-actions button{flex:1;display:flex;align-items:center;justify-content:center;gap:.3rem;border:0;border-radius:999px;padding:.5rem;font-size:.78rem;font-weight:700;cursor:pointer;background:#eef2ff;color:#25397d}
      `}</style>

      <div className="vs-pill-row">
        <button type="button" className="vs-btn-primary" onClick={onOpenOcrModal}><FileScan size={16} /><span>Scan or upload</span></button>
        <button type="button" className="vs-pill" onClick={onOpenAddModal}><Plus size={14} /> Add manually</button>
        {[['all', 'All'], ['warranty', 'Invoices & warranties'], ['insurance', 'Insurance']].map(([id, label]) => (
          <button key={id} type="button" className="vs-pill" onClick={() => setFolder(id)}
            style={folder === id ? { background: '#25397d', color: '#fff' } : undefined}>{label}</button>
        ))}
        <div className="vs-search" style={{ width: 240 }}>
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents…" aria-label="Search documents" />
        </div>
      </div>

      {notice && <div className="vs-card" style={{ marginBottom: '1rem', color: '#b45309' }} role="status">{notice}</div>}

      {shown.length === 0 ? (
        <div className="vs-card vs-empty">
          <FileScan size={30} style={{ margin: '0 auto .6rem', display: 'block', color: '#25397d' }} />
          <p style={{ margin: '0 0 1rem' }}>
            {docs.length === 0 ? 'No documents yet. Scan an invoice, warranty card or policy and it is saved here with its text.' : 'No documents match your search.'}
          </p>
          {docs.length === 0 && <button type="button" className="vs-btn-primary" style={{ margin: '0 auto' }} onClick={onOpenOcrModal}><FileScan size={16} /><span>Scan a document</span></button>}
        </div>
      ) : (
        <div className="doc-grid">
          {shown.map((d) => (
            <div key={d.id} className="doc-card">
              <Thumb doc={d} />
              <h4 title={d.fileName}>{d.fileName}</h4>
              <small>{d.documentType}{d.productName ? ` · ${d.productName}` : ''}</small>
              <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {ocrBadge(d)}
                <small style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  {d.storage === 'server' ? <><Cloud size={12} /> Saved on server</> : <><HardDrive size={12} /> This device</>}
                </small>
              </div>
              <small>{d.uploadDate}{d.fileSize ? ` · ${d.fileSize}` : ''}</small>
              <div className="doc-actions">
                <button type="button" onClick={() => setPreview(d)}><Eye size={14} /> View</button>
                <button type="button" onClick={() => onDownload(d)}><Download size={14} /> Save</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {withoutFile.length > 0 && (
        <p style={{ fontSize: '.8rem', color: '#667096', marginTop: '1rem' }}>
          {withoutFile.length} saved item{withoutFile.length > 1 ? 's have' : ' has'} no file attached. Scan the invoice to keep proof with the warranty.
        </p>
      )}
      {preview && <PreviewModal doc={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
