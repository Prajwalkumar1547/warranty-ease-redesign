import React, { useState, useRef, useEffect } from 'react';
import { Search, Plus, Bell, FileScan, ChevronDown, User, ShieldAlert, Building2, Lock, X } from 'lucide-react';

const TITLES = {
  dashboard: 'Dashboard',
  protections: 'Products & Warranties',
  insurance: 'Insurance',
  claims: 'Claims',
  documents: 'Documents',
  notifications: 'Notifications',
  repairs: 'Repairs',
  support: 'Support Directory',
  shops: 'Deals',
  settings: 'Settings',
  admin_dashboard: 'Operator Console',
  company_portal: 'Company Portal',
};

export default function Topbar({
  activeTab,
  setActiveTab,
  protections = [],
  claims = [],
  user,
  alertCount = 0,
  currentRole = 'customer',
  activeCompanyName = 'Brand',
  onOpenAddModal,
  onOpenOcrModal,
  onOpenUnifiedAuth,
  onOpenGoogleAuth,
  onSwitchRole,
  onSelectProtection,
  onSelectClaim,
}) {
  const [query, setQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [showRole, setShowRole] = useState(false);
  const searchRef = useRef(null);
  const roleRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowResults(false);
      if (roleRef.current && !roleRef.current.contains(e.target)) setShowRole(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const q = query.trim().toLowerCase();
  const protHits = q
    ? protections.filter((p) =>
        [p.brand, p.productName, p.model, p.serialNumber, p.category].some((v) => (v || '').toString().toLowerCase().includes(q))
      ).slice(0, 5)
    : [];
  const claimHits = q
    ? claims.filter((c) =>
        [c.id, c.brand, c.productName, c.model, c.issueCategory, c.status].some((v) => (v || '').toString().toLowerCase().includes(q))
      ).slice(0, 4)
    : [];

  const title = TITLES[activeTab] || 'WarrantyEase';
  const displayName =
    currentRole === 'admin' ? 'Admin' : currentRole === 'company' ? activeCompanyName : user?.name || 'Guest';
  const initial = (displayName || 'G').trim().charAt(0).toUpperCase();

  return (
    <header className="vs-topbar">
      <div className="vs-top-title">
        <h1>{title}</h1>
        <div className="vs-crumbs">
          <button type="button" onClick={() => setActiveTab(currentRole === 'admin' ? 'admin_dashboard' : currentRole === 'company' ? 'company_portal' : 'dashboard')}>Home</button>
          <span>/</span><strong>{title}</strong>
        </div>
      </div>

      <div className="vs-search" ref={searchRef}>
        <Search size={16} />
        <input
          type="search"
          placeholder="Search products, claims…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
          onFocus={() => setShowResults(true)}
          aria-label="Search"
        />
        {query && (
          <button type="button" className="vs-search-clear" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>
        )}
        {showResults && q && (
          <div className="vs-results">
            {protHits.length === 0 && claimHits.length === 0 && <div className="vs-result-empty">No matches for “{query}”</div>}
            {protHits.length > 0 && <div className="vs-result-label">Products & policies</div>}
            {protHits.map((p) => (
              <button key={p.id} type="button" className="vs-result" onClick={() => { setShowResults(false); setQuery(''); onSelectProtection && onSelectProtection(p); }}>
                <strong>{p.brand} {p.productName || p.model}</strong>
                <span>{p.status || 'Active'}</span>
              </button>
            ))}
            {claimHits.length > 0 && <div className="vs-result-label">Claims</div>}
            {claimHits.map((c) => (
              <button key={c.id} type="button" className="vs-result" onClick={() => { setShowResults(false); setQuery(''); onSelectClaim && onSelectClaim(c); }}>
                <strong>{c.id} · {c.brand}</strong>
                <span>{c.status}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="vs-top-actions">
        {currentRole === 'customer' && (
          <>
            <button type="button" className="vs-btn-primary" onClick={onOpenAddModal}>
              <Plus size={16} /><span>Add Warranty</span>
            </button>
            <button type="button" className="vs-icon-btn" onClick={onOpenOcrModal} title="Scan a receipt or document" aria-label="Scan document">
              <FileScan size={18} />
            </button>
          </>
        )}
        <button type="button" className="vs-icon-btn" onClick={() => setActiveTab('notifications')} title="Notifications" aria-label="Notifications">
          <Bell size={18} />
          {alertCount > 0 && <i className="vs-badge-dot" />}
        </button>

        <div className="vs-role" ref={roleRef}>
          <button type="button" className="vs-avatar-btn" onClick={() => setShowRole(!showRole)} aria-label="Account menu">
            <span className="vs-avatar">{initial}</span>
            <ChevronDown size={14} />
          </button>
          {showRole && (
            <div className="vs-menu">
              <div className="vs-menu-head">{displayName}{user?.email ? <small>{user.email}</small> : null}</div>
              <button type="button" onClick={() => { setShowRole(false); onSwitchRole && onSwitchRole('customer'); }}>
                <User size={15} /> Customer view
              </button>
              <button type="button" onClick={() => { setShowRole(false); onOpenUnifiedAuth && onOpenUnifiedAuth('admin'); }}>
                <ShieldAlert size={15} /> Operator console <Lock size={12} />
              </button>
              <button type="button" onClick={() => { setShowRole(false); onOpenUnifiedAuth && onOpenUnifiedAuth('company'); }}>
                <Building2 size={15} /> Brand partner portal <Lock size={12} />
              </button>
              <hr />
              <button type="button" onClick={() => { setShowRole(false); onOpenGoogleAuth && onOpenGoogleAuth(); }}>
                <User size={15} /> {user ? 'Switch account' : 'Sign in'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
