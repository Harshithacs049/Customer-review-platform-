import React, { useEffect, useState } from 'react';
import { getActiveAlerts } from '../utils/api';

const CATEGORIES = ['General','Electronics','Food & Beverage','Fashion','Home & Kitchen','Beauty & Personal Care'];

export default function Sidebar({ currentPage: active, onNavigate: onNav = () => {}, category, onCategoryChange: onCategory = () => {} }) {
  const [criticalCount, setCriticalCount] = useState(0);

  useEffect(() => {
    const check = () => getActiveAlerts(category||null)
      .then(r => setCriticalCount(r.alerts?.filter(a=>a.severity==='critical').length || 0))
      .catch(()=>{});
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [category]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard',     icon: '📊' },
    { id: 'alerts',    label: 'Alert Center',  icon: '🔔', badge: criticalCount },
    { id: 'analyze',   label: 'Analyze Review (EN/HI/KN)',icon: '🔍' },
    { id: 'upload',    label: 'Bulk Upload',   icon: '📤' },
    { id: 'chatbot',   label: 'Ask Reviews',   icon: '💬' },
    { id: 'trends',    label: 'Trends',        icon: '📈' },
    { id: 'reviews',   label: 'All Reviews',   icon: '🗂️' },
    { id: 'reports',   label: 'Reports',       icon: '📄' },
  ];

  return (
    <aside style={{ width: 220, minHeight: '100vh', background: '#0d1220',
                    borderRight: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex', flexDirection: 'column', padding: '1.5rem 0' }}>
      <div style={{ padding: '0 1.5rem 2rem' }}>
        <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.5rem', color: '#4f6ef7' }}>
          Review<span style={{ color: '#fff' }}>IQ</span>
          <span style={{ fontSize: '0.6rem', background: '#4f6ef7', color: '#fff',
                         borderRadius: 4, padding: '1px 6px', marginLeft: 8, verticalAlign: 'middle' }}>v2</span>
        </div>
        <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: 2 }}>AI Review Intelligence</div>
      </div>

      <div style={{ padding: '0 1rem 1.5rem' }}>
        <div style={{ fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase',
                      letterSpacing: '0.1em', marginBottom: 8 }}>Product Category</div>
        <select value={category} onChange={e => onCategory(e.target.value)}
          style={{ width: '100%', background: '#131929', border: '1px solid rgba(255,255,255,0.1)',
                   color: '#e2e8f0', borderRadius: 8, padding: '6px 10px', fontSize: '0.8rem', cursor: 'pointer' }}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <nav style={{ flex: 1 }}>
        {navItems.map(item => (
          <button key={item.id} onClick={() => onNav(item.id)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between',
                     width: '100%', padding: '10px 1.5rem',
                     background: active === item.id ? 'rgba(79,110,247,0.12)' : 'transparent',
                     borderTop: 'none', borderRight: 'none', borderBottom: 'none',
                     borderLeft: active === item.id ? '3px solid #4f6ef7' : '3px solid transparent',
                     color: active === item.id ? '#4f6ef7' : '#94a3b8',
                     fontSize: '0.875rem', fontWeight: active === item.id ? 600 : 400,
                     cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s', outline: 'none' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>{item.icon}</span>{item.label}
            </span>
            {item.badge > 0 && (
              <span style={{ background: '#e74c3c', color: '#fff', borderRadius: 10,
                             padding: '1px 7px', fontSize: '0.65rem', fontWeight: 700 }}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.06)',
                    fontSize: '0.7rem', color: '#475569' }}>
        <div style={{ fontWeight: 600, color: '#64748b', marginBottom: 4 }}>Team Triple Vibes</div>
        <div>Anvita · Inchara · Rashmi · Harshitha</div>
        <div style={{ marginTop: 2 }}>JNNCE · Hack Malenadu 26</div>
      </div>
    </aside>
  );
}
