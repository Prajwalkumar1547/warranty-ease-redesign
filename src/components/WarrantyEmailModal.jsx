import React, { useState, useEffect } from 'react';
import { X, Mail, Send, Copy, CheckCircle2, Sparkles, ExternalLink, AlertTriangle, Download } from 'lucide-react';
import { isValidEmail, copyText, openMailApp, openGmailCompose, downloadEmailAsText } from '../utils/emailUtils';
import { getStoredGoogleUser } from '../utils/googleAuth';

const BRAND_EMAIL_MAP = {
  'Apple': 'support@apple.com',
  'Samsung': 'support@samsung.com',
  'Sony': 'support@sony.com',
  'LG': 'support@lg.com',
  'Dell': 'support@dell.com',
  'HP': 'support@hp.com',
  'Lenovo': 'support@lenovo.com',
  'Asus': 'support@asus.com',
  'Acer': 'support@acer.com',
  'Bosch': 'support@bosch.com',
  'Dyson': 'support@dyson.com',
  'Logitech': 'support@logitech.com',
  'Bose': 'support@bose.com',
  'JBL': 'support@jbl.com',
  'OnePlus': 'support@oneplus.com',
  'Xiaomi': 'support@mi.com',
  'Realme': 'care@realme.com',
  'Oppo': 'support@oppo.com',
  'Vivo': 'support@vivo.com',
  'Nokia': 'support@nokia.com',
  'Motorola': 'support@motorola.com',
  'Google': 'support@google.com',
  'Microsoft': 'support@microsoft.com',
  'Canon': 'support@canon.com',
  'Nikon': 'support@nikon.com',
  'Toyota': 'support@toyota.co.in',
  'Honda': 'customercare@honda-siel.com',
  'Maruti Suzuki': 'customercare@maruti.co.in',
  'Hyundai': 'customercare@hyundai.in',
  'Whirlpool': 'support@whirlpool.in',
};

export default function WarrantyEmailModal({ isOpen, onClose, brand, claim, protection }) {
  const [copied, setCopied] = useState(false);
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [toEmail, setToEmail] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const item = claim || protection;
    if (!item && !brand) return;

    const brandName = brand || item?.brand || 'Brand';
    const productName = item?.productName || item?.model || 'Product';
    const serialNum = item?.serialNumber || 'Serial number not provided on invoice';
    const purchaseDate = item?.purchaseDate || 'Not recorded';
    const issueDesc = item?.issueCategory
      ? `Issue: ${item.issueCategory}. ${item?.userIssueDescription || ''}`
      : `I am requesting warranty service for my ${brandName} ${productName}.`;

    const subject = `Warranty Service Request — ${brandName} ${productName}`;
    const body = claim?.claimBody
      ? claim.claimBody
      : `Dear ${brandName} Customer Support Team,

I am writing to formally request warranty service for the following product:

Product: ${brandName} ${productName}
Model / Serial No: ${serialNum}
Purchase Date: ${purchaseDate}
Warranty Status: Manufacturer Warranty Period

Issue Reported:
${issueDesc}

I have attached relevant purchase proof and warranty documents for your reference.
Please acknowledge receipt of this email and provide next steps for warranty resolution.

Regards,
${getStoredGoogleUser()?.name || '[Your name]'}`;

    setCustomSubject(subject);
    setCustomBody(body);
    setNotice('');
    const key = brandName;
    setToEmail(BRAND_EMAIL_MAP[key] || `support@${key.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`);
  }, [isOpen, brand, claim, protection]);

  if (!isOpen) return null;

  const item = claim || protection;
  const brandName = brand || item?.brand || 'Brand';
  const myEmail = (getStoredGoogleUser()?.email || '').trim();
  const emailOk = isValidEmail(toEmail);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 7000); };

  const handleCopy = async () => {
    const ok = await copyText(`To: ${toEmail}\nSubject: ${customSubject}\n\n${customBody}`);
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 3000); }
    else flash('Could not copy automatically — select the text and copy it manually.');
  };

  const handleMailApp = async () => {
    if (!emailOk) return flash('Please enter a valid recipient email address.');
    const res = await openMailApp({ to: toEmail, cc: isValidEmail(myEmail) ? myEmail : '', subject: customSubject, body: customBody });
    flash(res.truncated ? 'Mail app opened. The email was long, so the full text was copied — paste it into the body.' : 'Mail app opened. Review the draft and press Send.');
  };

  const handleGmail = () => {
    if (!emailOk) return flash('Please enter a valid recipient email address.');
    openGmailCompose({ to: toEmail, cc: isValidEmail(myEmail) ? myEmail : '', subject: customSubject, body: customBody });
    flash('Gmail opened in a new tab. Review the draft and press Send.');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Mail size={22} color="#2563eb" />
            <div>
              <h2 className="modal-title">AI Warranty Email Sender</h2>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                Send a pre-filled warranty claim email directly to {brandName} support
              </p>
            </div>
          </div>
          <button className="btn btn-secondary btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 800 }}>To (support email)</label>
            <input type="email" className="form-control" value={toEmail} onChange={(e) => setToEmail(e.target.value)}
              placeholder="support@brand.com" aria-invalid={!emailOk} style={!emailOk && toEmail ? { borderColor: '#dc2626' } : undefined} />
            <p style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.3rem' }}>
              This is a suggested address for {brandName}. Please confirm it on the brand's official website or warranty card before sending.
            </p>
          </div>

          <div style={{ background: '#fefce8', border: '1px solid #fde68a', borderRadius: '0.75rem', padding: '0.65rem 0.85rem', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <AlertTriangle size={16} color="#b45309" style={{ marginTop: '0.1rem', flexShrink: 0 }} />
            <p style={{ fontSize: '0.75rem', color: '#78350f', margin: 0 }}>
              WarrantyEase never sends emails for you. It opens your own email app or Gmail with this draft filled in, and you press Send.
            </p>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 800 }}>Email Subject</label>
            <input type="text" className="form-control" value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <label className="form-label" style={{ fontWeight: 800, marginBottom: 0 }}>Email Body (AI Generated — Factual Only)</label>
              <span style={{ fontSize: '0.7rem', background: '#dcfce7', color: '#15803d', padding: '0.15rem 0.5rem', borderRadius: '12px', fontWeight: 700 }}>Editable draft</span>
            </div>
            <textarea className="form-control" rows={10} style={{ fontFamily: 'monospace', fontSize: '0.78rem', background: '#f8fafc' }}
              value={customBody} onChange={(e) => setCustomBody(e.target.value)} />
            <p style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.3rem' }}>
              Please check every detail before sending. The draft only uses information saved in your record.
            </p>
          </div>
        </div>

        {notice && (
          <div style={{ margin: '0 1.5rem 0.75rem', background: '#eef2ff', color: '#25397d', borderRadius: '0.75rem', padding: '0.6rem 0.85rem', fontSize: '0.8rem', fontWeight: 600 }} role="status">{notice}</div>
        )}
        <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={handleCopy}>
              {copied ? <CheckCircle2 size={16} color="#16a34a" /> : <Copy size={16} />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => downloadEmailAsText({ to: toEmail, subject: customSubject, body: customBody })}>
              <Download size={16} /><span>Save</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleGmail} disabled={!emailOk}>
              <ExternalLink size={16} /><span>Open Gmail</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={handleMailApp} disabled={!emailOk}>
              <Send size={16} /><span>Open Mail App</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
