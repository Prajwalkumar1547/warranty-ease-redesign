import React, { useState, useRef, useEffect } from 'react';
import {
  Shield, Home, Smartphone, FolderArchive, Settings, Bot, Wrench, Headphones,
  Tag, LogOut, User, HeartPulse, Bell, ShieldAlert, Building2, ShieldCheck,
  FileText, HelpCircle, MoreHorizontal, X
} from 'lucide-react';

// Sidebar menu per role. Only pages that really exist in the app are listed.
function getMenu(currentRole) {
  if (currentRole === 'admin') {
    return {
      main: [
        { id: 'admin_dashboard', label: 'Operator Console', icon: ShieldAlert },
        { id: 'claims', label: 'All Claims', icon: FileText },
        { id: 'protections', label: 'Warranties', icon: Smartphone },
        { id: 'insurance', label: 'Insurance', icon: HeartPulse },
        { id: 'documents', label: 'Documents', icon: FolderArchive },
      ],
      others: [{ id: 'settings', label: 'Platform Settings', icon: Settings }],
    };
  }
  if (currentRole === 'company') {
    return {
      main: [
        { id: 'company_portal', label: 'Company Portal', icon: Building2 },
        { id: 'claims', label: 'Claims Queue', icon: FileText },
        { id: 'protections', label: 'Registered Products', icon: ShieldCheck },
        { id: 'documents', label: 'Evidence Docs', icon: FolderArchive },
      ],
      others: [{ id: 'settings', label: 'Company Settings', icon: Settings }],
    };
  }
  return {
    main: [
      { id: 'dashboard', label: 'Dashboard', icon: Home },
      { id: 'documents', label: 'Documents', icon: FolderArchive },
      { id: 'protections', label: 'Products & Warranties', icon: Smartphone },
      { id: 'insurance', label: 'Insurance', icon: HeartPulse },
      { id: 'claims', label: 'Claims', icon: FileText },
      { id: 'repairs', label: 'Repairs', icon: Wrench },
      { id: 'support', label: 'Support Directory', icon: Headphones },
      { id: 'shops', label: 'Deals', icon: Tag },
      { id: 'notifications', label: 'Notifications', icon: Bell },
    ],
    others: [{ id: 'settings', label: 'Settings', icon: Settings }],
  };
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  currentRole = 'customer',
  user,
  alertCount = 0,
  onOpenAgentCenter,
  onOpenGoogleAuth,
  onSwitchRole,
}) {
  const [showMore, setShowMore] = useState(false);
  const sheetRef = useRef(null);
  const menu = getMenu(currentRole);

  useEffect(() => {
    if (!showMore) return;
    const close = (e) => {
      if (sheetRef.current && !sheetRef.current.contains(e.target)) setShowMore(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showMore]);

  const go = (id) => {
    setActiveTab(id);
    setShowMore(false);
  };

  const homeTab =
    currentRole === 'admin' ? 'admin_dashboard' : currentRole === 'company' ? 'company_portal' : 'dashboard';

  const handleLogout = () => {
    if (currentRole !== 'customer') {
      onSwitchRole && onSwitchRole('customer');
    } else if (user) {
      onOpenGoogleAuth && onOpenGoogleAuth(); // opens the sign-out / switch account dialog
    } else {
      onOpenGoogleAuth && onOpenGoogleAuth();
    }
  };

  const NavButton = ({ item }) => {
    const Icon = item.icon;
    return (
      <button
        type="button"
        className={`vs-item ${activeTab === item.id ? 'active' : ''}`}
        onClick={() => go(item.id)}
        aria-current={activeTab === item.id ? 'page' : undefined}
      >
        <Icon size={17} />
        <span>{item.label}</span>
        {item.id === 'notifications' && alertCount > 0 && <em className="vs-dot">{alertCount}</em>}
      </button>
    );
  };

  // Bottom bar on mobile: first 4 items + More
  const mobilePrimary = menu.main.slice(0, 4);
  const mobileRest = [...menu.main.slice(4), ...menu.others];

  return (
    <>
      <aside className="vs-sidebar" aria-label="Main navigation">
        <button type="button" className="vs-brand" onClick={() => go(homeTab)}>
          <span className="vs-brand-mark"><Shield size={18} fill="#fff" strokeWidth={1.5} /></span>
          <span className="vs-brand-name">WarrantyEase</span>
        </button>

        <div className="vs-group-label">Main</div>
        <nav className="vs-nav">
          {menu.main.map((item) => <NavButton key={item.id} item={item} />)}
        </nav>

        <div className="vs-group-label">Others</div>
        <nav className="vs-nav">
          {menu.others.map((item) => <NavButton key={item.id} item={item} />)}
          <button type="button" className="vs-item" onClick={onOpenAgentCenter}>
            <Bot size={17} /><span>AI Agents</span>
          </button>
          <button
            type="button"
            className="vs-item"
            onClick={() => go(currentRole === 'customer' ? 'support' : 'settings')}
          >
            <HelpCircle size={17} /><span>Help & Support</span>
          </button>
        </nav>

        <div className="vs-spacer" />
        <button type="button" className="vs-item vs-logout" onClick={handleLogout}>
          <LogOut size={17} />
          <span>{currentRole !== 'customer' ? 'Exit portal' : user ? 'Switch account' : 'Sign in'}</span>
        </button>
      </aside>

      {/* Mobile bottom bar */}
      <nav className="vs-bottombar" aria-label="Mobile navigation">
        {mobilePrimary.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`vs-bb-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => go(item.id)}
            >
              <Icon size={20} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
        <button type="button" className={`vs-bb-item ${showMore ? 'active' : ''}`} onClick={() => setShowMore(!showMore)}>
          <MoreHorizontal size={20} /><span>More</span>
        </button>
      </nav>

      {showMore && (
        <div className="vs-sheet-backdrop">
          <div className="vs-sheet" ref={sheetRef}>
            <div className="vs-sheet-head">
              <strong>Menu</strong>
              <button type="button" onClick={() => setShowMore(false)} aria-label="Close menu"><X size={18} /></button>
            </div>
            {mobileRest.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" className="vs-sheet-item" onClick={() => go(item.id)}>
                  <Icon size={18} /><span>{item.label}</span>
                </button>
              );
            })}
            <button type="button" className="vs-sheet-item" onClick={() => { setShowMore(false); onOpenAgentCenter && onOpenAgentCenter(); }}>
              <Bot size={18} /><span>AI Agents</span>
            </button>
            <button type="button" className="vs-sheet-item" onClick={() => { setShowMore(false); handleLogout(); }}>
              <LogOut size={18} /><span>{currentRole !== 'customer' ? 'Exit portal' : user ? 'Switch account' : 'Sign in'}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
