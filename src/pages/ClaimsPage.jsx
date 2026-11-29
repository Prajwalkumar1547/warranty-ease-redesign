import React, { useState } from 'react';
import { Plus, Mail, Trash2, ChevronDown, ChevronUp, Check, Info } from 'lucide-react';
import BrandLogoIcon from '../components/BrandLogoIcon';

const STEPS = ['Prepare', 'Send', 'Review', 'Decision', 'Fix', 'Done'];

// Plain-language meaning + what the customer should do next
const META = {
  DRAFT: { label: 'Not sent yet', tone: 'info', step: 0, next: 'Write the email to the brand and send it from your own email app. Then mark it as sent.' },
  SUBMITTED: { label: 'Sent to brand', tone: 'info', step: 1, next: 'Wait for the brand to reply. If nothing comes in 3–5 working days, send a follow-up.' },
  UNDER_REVIEW: { label: 'Brand is reviewing', tone: 'warn', step: 2, next: 'The brand is checking your claim. Keep your invoice and photos ready.' },
  MORE_INFORMATION_REQUIRED: { label: 'Brand needs more info', tone: 'bad', step: 2, next: 'Reply to the brand with the missing documents or details they asked for.' },
  APPROVED: { label: 'Approved', tone: 'ok', step: 3, next: 'Follow the brand’s instructions for repair, replacement or payment.' },
  REJECTED: { label: 'Rejected', tone: 'bad', step: 3, next: 'Ask the brand for the reason in writing. You can send an escalation email.' },
  ASSIGNED_TO_SERVICE_CENTRE: { label: 'At service centre', tone: 'warn', step: 4, next: 'Keep the job sheet or receipt from the service centre.' },
  IN_REPAIR: { label: 'Being repaired', tone: 'warn', step: 4, next: 'Ask for an expected date. Mark it done when you have the product back.' },
  REPLACEMENT_PROCESS: { label: 'Replacement in progress', tone: 'warn', step: 4, next: 'Check the new product before signing for delivery.' },
  RESOLVED: { label: 'Resolved', tone: 'ok', step: 5, next: 'All done. Keep the paperwork for your records.' },
  CLOSED: { label: 'Closed', tone: 'ok', step: 5, next: 'This claim is closed.' },
};

// Statuses the customer can pick when updating by hand
const CHOICES = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'MORE_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED', 'IN_REPAIR', 'REPLACEMENT_PROCESS', 'RESOLVED', 'CLOSED'];

const norm = (s = '') => String(s).toUpperCase().replace(/\s+/g, '_');
const metaOf = (c) => META[norm(c.status)] || { label: c.status || 'Unknown', tone: 'info', step: 0, next: '' };
const isOpen = (c) => !['RESOLVED', 'CLOSED', 'REJECTED'].includes(norm(c.status));
const needsAction = (c) => ['DRAFT', 'MORE_INFORMATION_REQUIRED'].includes(norm(c.status));
const fmt = (d) => { try { return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };

function Stepper({ step }) {
  return (
    <ol className="cl-steps" aria-label="Claim progress">
      {STEPS.map((label, i) => (
        <li key={label} className={i < step ? 'done' : i === step ? 'now' : ''}>
          <span>{i < step ? <Check size={12} /> : i + 1}</span>
          <em>{label}</em>
        </li>
      ))}
    </ol>
  );
}

function ClaimCard({ claim, onSelectClaimTrack, onDeleteClaim, onUpdateClaimStatus, onEmailBrand }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(norm(claim.status));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const m = metaOf(claim);
  const product = claim.product_name || claim.productName || claim.model || '';
  const events = [...(claim.events || claim.timeline || [])].reverse();

  const save = async (newStatus = status) => {
    if (!onUpdateClaimStatus) return;
    setSaving(true);
    const res = await onUpdateClaimStatus(claim.id, newStatus, note.trim());
    setSaving(false);
    if (res) { setSaved('Status saved.'); setNote(''); setStatus(newStatus); setTimeout(() => setSaved(''), 3000); }
    else setSaved('Could not save. Please try again.');
  };

  return (
    <article className="vs-card cl-card">
      <header className="cl-head">
        <span className="vs-row-logo"><BrandLogoIcon brand={claim.brand} domain={claim.logoDomain} size={26} /></span>
        <div className="vs-row-main">
          <strong>{claim.brand} {product}</strong>
          <span>{claim.id} · {claim.issue_category || claim.issueCategory || 'Claim'} · {fmt(claim.created_at)}</span>
        </div>
        <span className={`badge ${m.tone}`}>{m.label}</span>
      </header>

      <Stepper step={m.step} />

      <p className="cl-next"><Info size={15} /> <span><b>Next step:</b> {m.next}</span></p>

      <div className="cl-actions">
        {norm(claim.status) === 'DRAFT' && (
          <>
            <button type="button" className="vs-btn-primary" onClick={() => onEmailBrand && onEmailBrand(claim)}><Mail size={15} /><span>Write email</span></button>
            <button type="button" className="vs-pill" disabled={saving} onClick={() => save('SUBMITTED')}>I sent it</button>
          </>
        )}
        {norm(claim.status) !== 'DRAFT' && (
          <button type="button" className="vs-pill" onClick={() => onEmailBrand && onEmailBrand(claim)}><Mail size={14} /> Follow-up email</button>
        )}
        <button type="button" className="vs-pill" onClick={() => setOpen(!open)}>
          {open ? <>Hide details <ChevronUp size={14} /></> : <>Update status & history <ChevronDown size={14} /></>}
        </button>
      </div>

      {open && (
        <div className="cl-more">
          <div className="cl-update">
            <label htmlFor={`st-${claim.id}`}>What is the latest news from the brand?</label>
            <select id={`st-${claim.id}`} value={status} onChange={(e) => setStatus(e.target.value)}>
              {CHOICES.map((k) => <option key={k} value={k}>{META[k].label}</option>)}
            </select>
            <input type="text" placeholder="Add a note (optional) e.g. “They asked for the serial photo”" value={note} onChange={(e) => setNote(e.target.value)} />
            <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="vs-btn-primary" disabled={saving} onClick={() => save()}>{saving ? 'Saving…' : 'Save update'}</button>
              {saved && <span role="status" style={{ fontSize: '.8rem', color: '#17803d', fontWeight: 700 }}>{saved}</span>}
            </div>
            <small>You update this yourself. WarrantyEase does not receive live updates from the brand.</small>
          </div>

          <h4 style={{ margin: '1rem 0 .5rem', fontSize: '.85rem' }}>History</h4>
          {events.length === 0 ? <p className="vs-empty" style={{ padding: '.5rem' }}>No updates yet.</p> : (
            <ul className="vs-timeline">
              {events.slice(0, 8).map((e, i) => (
                <li key={e.id || i}>
                  {e.description || e.note || e.stage || 'Update'}
                  <small>{e.actor_role === 'customer' || !e.actor_role ? 'Updated by you' : e.actor_name || e.actor_role} · {fmt(e.created_at || e.date)}</small>
                </li>
              ))}
            </ul>
          )}
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.6rem' }}>
            <button type="button" className="vs-link" onClick={() => onSelectClaimTrack(claim)}>Open full details</button>
            <button type="button" className="vs-link" style={{ color: '#c62828' }} onClick={() => onDeleteClaim(claim.id)}><Trash2 size={13} /> Delete claim</button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function ClaimsPage({ claims = [], onOpenFileClaimModal, onSelectClaimTrack, onDeleteClaim, onUpdateClaimStatus, onEmailBrand }) {
  const [filter, setFilter] = useState('all');
  const counts = { all: claims.length, action: claims.filter(needsAction).length, open: claims.filter(isOpen).length, done: claims.filter((c) => !isOpen(c)).length };
  const list = claims.filter((c) => filter === 'all' || (filter === 'action' && needsAction(c)) || (filter === 'open' && isOpen(c)) || (filter === 'done' && !isOpen(c)));

  return (
    <div>
      <style>{`
        .cl-card{margin-bottom:1rem}
        .cl-head{display:flex;align-items:center;gap:.8rem;margin-bottom:1rem}
        .cl-steps{list-style:none;display:grid;grid-template-columns:repeat(6,1fr);gap:.3rem;padding:0;margin:0 0 1rem}
        .cl-steps li{display:flex;flex-direction:column;align-items:center;gap:.3rem;position:relative;font-size:.7rem;color:#667096}
        .cl-steps li::before{content:'';position:absolute;top:12px;left:-50%;width:100%;height:2px;background:#e3e8f2;z-index:0}
        .cl-steps li:first-child::before{display:none}
        .cl-steps span{position:relative;z-index:1;width:26px;height:26px;border-radius:50%;background:#e3e8f2;display:grid;place-items:center;font-weight:800;font-size:.72rem}
        .cl-steps li.done span{background:#25397d;color:#fff}.cl-steps li.done::before,.cl-steps li.now::before{background:#25397d}
        .cl-steps li.now span{background:#fff;border:2px solid #25397d;color:#25397d}.cl-steps li.now em{color:#25397d;font-weight:800}
        .cl-steps em{font-style:normal;font-weight:600;text-align:center}
        .cl-next{display:flex;gap:.5rem;align-items:flex-start;background:#f3f6fc;border-radius:.9rem;padding:.7rem .9rem;font-size:.84rem;margin:0 0 1rem}
        .cl-next svg{flex-shrink:0;margin-top:2px;color:#25397d}
        .cl-actions{display:flex;gap:.5rem;flex-wrap:wrap}
        .cl-more{border-top:1px solid #e3e8f2;margin-top:1rem;padding-top:1rem}
        .cl-update{display:flex;flex-direction:column;gap:.5rem;max-width:520px}
        .cl-update label{font-weight:700;font-size:.84rem}
        .cl-update select,.cl-update input{border:1px solid #d6ddec;border-radius:.8rem;padding:.6rem .8rem;font-size:.86rem;background:#fff}
        .cl-update small{color:#667096;font-size:.74rem}
        @media(max-width:560px){.cl-steps em{font-size:.6rem}}
      `}</style>

      <div className="vs-pill-row">
        <button type="button" className="vs-btn-primary" onClick={onOpenFileClaimModal}><Plus size={16} /><span>Start a claim</span></button>
        {[['all', 'All'], ['action', 'Needs your action'], ['open', 'In progress'], ['done', 'Finished']].map(([id, label]) => (
          <button key={id} type="button" className="vs-pill" onClick={() => setFilter(id)}
            style={filter === id ? { background: '#25397d', color: '#fff' } : undefined}>{label} ({counts[id === 'action' ? 'action' : id]})</button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="vs-card vs-empty">
          <p style={{ margin: '0 0 1rem' }}>{claims.length === 0 ? 'No claims yet. When a product breaks, start a claim. We guide you step by step and help write the email.' : 'No claims in this view.'}</p>
          {claims.length === 0 && <button type="button" className="vs-btn-primary" style={{ margin: '0 auto' }} onClick={onOpenFileClaimModal}>Start a claim</button>}
        </div>
      ) : (
        list.map((c) => (
          <ClaimCard key={c.id} claim={c} onSelectClaimTrack={onSelectClaimTrack} onDeleteClaim={onDeleteClaim}
            onUpdateClaimStatus={onUpdateClaimStatus} onEmailBrand={onEmailBrand} />
        ))
      )}
    </div>
  );
}
