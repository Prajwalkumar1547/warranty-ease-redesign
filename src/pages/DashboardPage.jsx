import React, { useEffect, useMemo } from 'react';
import {
  ShieldCheck, Clock, FileText, AlertTriangle, Plus, FileScan, HeartPulse,
  ChevronRight, Bell, Upload, PackageCheck
} from 'lucide-react';
import BrandLogoIcon from '../components/BrandLogoIcon';
import { runAutonomousCheckAndAlert } from '../utils/reminderAgents';

const CLOSED = ['RESOLVED', 'CLOSED', 'Resolved', 'Closed'];

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d)) return null;
  return Math.ceil((d.setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
};

const statusClass = (status = 'Active') =>
  status === 'Expired' ? 'bad' : status === 'Expiring Soon' ? 'warn' : status === 'Active' ? 'ok' : 'info';

export default function DashboardPage({
  protections = [],
  claims = [],
  onNavigateToProtections,
  onNavigateToInsurance,
  onNavigateToClaims,
  onOpenAddWarrantyModal,
  onOpenAddInsuranceModal,
  onOpenOcrModal,
  onOpenFileClaimModal,
  onSelectProtectionForDetail,
  onSelectClaimTrack,
  user,
}) {
  useEffect(() => {
    runAutonomousCheckAndAlert(protections, claims);
  }, [protections, claims]);

  const activeCount = protections.filter((p) => p.status === 'Active').length;
  const expiringCount = protections.filter((p) => p.status === 'Expiring Soon').length;
  const expiredCount = protections.filter((p) => p.status === 'Expired').length;
  const openClaims = claims.filter((c) => !CLOSED.includes(c.status));

  // Upcoming reminders = real expiry dates in the next 60 days, soonest first
  const reminders = useMemo(
    () =>
      protections
        .map((p) => ({ p, days: daysUntil(p.expiryDate || p.expiry_date) }))
        .filter((x) => x.days !== null && x.days >= 0 && x.days <= 60)
        .sort((a, b) => a.days - b.days)
        .slice(0, 5),
    [protections]
  );

  const name = user?.name ? user.name.split(' ')[0] : null;

  const stats = [
    { label: 'Total items', value: protections.length, icon: PackageCheck, bg: '#e3ecff', color: '#25397d', go: onNavigateToProtections },
    { label: 'Active warranties', value: activeCount, icon: ShieldCheck, bg: '#e4f7ea', color: '#17803d', go: onNavigateToProtections },
    { label: 'Expiring soon', value: expiringCount, icon: Clock, bg: '#fff1dc', color: '#b45309', go: onNavigateToProtections },
    { label: 'Open claims', value: openClaims.length, icon: FileText, bg: '#efe7ff', color: '#6d28d9', go: onNavigateToClaims },
  ];

  const quick = [
    { label: 'Add warranty', icon: Plus, run: onOpenAddWarrantyModal },
    { label: 'Add insurance', icon: HeartPulse, run: onOpenAddInsuranceModal },
    { label: 'Scan document', icon: FileScan, run: onOpenOcrModal },
    { label: 'Start a claim', icon: AlertTriangle, run: onOpenFileClaimModal },
  ];

  return (
    <div>
      <p style={{ margin: '0 0 1rem', color: 'var(--muted)', fontSize: '.9rem' }}>
        {name ? `Welcome back, ${name}. ` : 'Welcome. '}
        {expiringCount > 0
          ? `${expiringCount} item${expiringCount > 1 ? 's' : ''} expiring soon.`
          : 'Everything looks good right now.'}
      </p>

      <div className="vs-stats">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <button key={s.label} type="button" className="vs-stat" onClick={s.go}>
              <span className="vs-stat-icon" style={{ background: s.bg, color: s.color }}><Icon size={22} /></span>
              <div><b>{s.value}</b><span>{s.label}</span></div>
            </button>
          );
        })}
      </div>

      <div className="vs-grid-2">
        {/* Protections list */}
        <section className="vs-card">
          <div className="vs-card-head">
            <h2>My warranties & policies</h2>
            <div style={{ display: 'flex', gap: '.8rem' }}>
              <button type="button" className="vs-link" onClick={onNavigateToProtections}>Warranties <ChevronRight size={14} /></button>
              <button type="button" className="vs-link" onClick={onNavigateToInsurance}>Insurance <ChevronRight size={14} /></button>
            </div>
          </div>
          {protections.length === 0 ? (
            <div className="vs-empty">
              <Upload size={28} style={{ margin: '0 auto .5rem', display: 'block', color: 'var(--navy)' }} />
              <p style={{ margin: '0 0 1rem' }}>Nothing saved yet. Upload an invoice or add a warranty to start tracking.</p>
              <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="vs-btn-primary" onClick={onOpenAddWarrantyModal}><Plus size={15} /><span>Add warranty</span></button>
                <button type="button" className="vs-pill" onClick={onOpenOcrModal}>Scan a receipt</button>
              </div>
            </div>
          ) : (
            <div className="vs-list">
              {protections.slice(0, 6).map((p) => {
                const left = daysUntil(p.expiryDate || p.expiry_date);
                return (
                  <button key={p.id} type="button" className="vs-row" onClick={() => onSelectProtectionForDetail(p)}>
                    <span className="vs-row-logo"><BrandLogoIcon brand={p.brand} domain={p.logoDomain} size={26} /></span>
                    <span className="vs-row-main">
                      <strong>{p.brand} {p.productName || p.product_name || p.model || ''}</strong>
                      <span>
                        {p.protectionType === 'Insurance' ? 'Insurance' : 'Warranty'} ·{' '}
                        {left === null ? 'No expiry date' : left < 0 ? `Expired ${Math.abs(left)} days ago` : `${left} days left`}
                      </span>
                    </span>
                    <span className={`badge ${statusClass(p.status)}`}>{p.status || 'Active'}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick actions + reminders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <section className="vs-card">
            <h2>Quick actions</h2>
            <div className="vs-quick">
              {quick.map((q) => {
                const Icon = q.icon;
                return (
                  <button key={q.label} type="button" onClick={q.run}><Icon size={20} />{q.label}</button>
                );
              })}
            </div>
          </section>

          <section className="vs-card">
            <div className="vs-card-head"><h2>Upcoming reminders</h2><Bell size={16} color="#667096" /></div>
            {reminders.length === 0 ? (
              <div className="vs-empty" style={{ padding: '.8rem' }}>No expiry dates in the next 60 days.</div>
            ) : (
              <ul className="vs-timeline">
                {reminders.map(({ p, days }) => (
                  <li key={p.id}>
                    <strong>{p.brand} {p.productName || p.model}</strong>
                    <small>{days === 0 ? 'Expires today' : `Expires in ${days} day${days > 1 ? 's' : ''}`} · {p.expiryDate || p.expiry_date}</small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Claims */}
      <section className="vs-card">
        <div className="vs-card-head">
          <h2>Recent claims</h2>
          <button type="button" className="vs-link" onClick={onNavigateToClaims}>View all ({claims.length}) <ChevronRight size={14} /></button>
        </div>
        {claims.length === 0 ? (
          <div className="vs-empty">
            <p style={{ margin: '0 0 .8rem' }}>No claims yet. When something breaks, start a claim and we will help you write the email.</p>
            <button type="button" className="vs-btn-primary" onClick={onOpenFileClaimModal} style={{ margin: '0 auto' }}>Start a claim</button>
          </div>
        ) : (
          <div className="vs-list">
            {claims.slice(0, 4).map((c) => (
              <button key={c.id} type="button" className="vs-row" onClick={() => onSelectClaimTrack(c)}>
                <span className="vs-row-logo"><BrandLogoIcon brand={c.brand} domain={c.logoDomain} size={26} /></span>
                <span className="vs-row-main">
                  <strong>{c.id} · {c.brand} {c.productName || c.model || ''}</strong>
                  <span>{c.issueCategory || c.claimType || 'Claim'}</span>
                </span>
                <span className={`badge ${/approv|resolv|closed/i.test(c.status) ? 'ok' : /reject/i.test(c.status) ? 'bad' : 'info'}`}>{c.status}</span>
              </button>
            ))}
          </div>
        )}
      </section>
      {expiredCount > 0 && (
        <p style={{ fontSize: '.78rem', color: 'var(--muted)', marginTop: '.8rem' }}>{expiredCount} item{expiredCount > 1 ? 's are' : ' is'} expired.</p>
      )}
    </div>
  );
}
