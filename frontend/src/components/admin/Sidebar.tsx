'use client';
import { useAdmin } from '../../app/admin/_context';
import { TABS } from '../../app/admin/_types';
import { Icon } from '@/lib/icons';

export function Sidebar() {
  const { login, router, activeTab, setActiveTab, avatarMenuOpen, setAvatarMenuOpen, pending, unreadCount } = useAdmin();
  return (
    <aside style={{ width: 216, background: '#1a1a1a', color: '#ccc', display: 'flex', flexDirection: 'column', flexShrink: 0, zIndex: 50 }}>
      <div style={{ padding: '1.25rem 1rem', display: 'flex', alignItems: 'center', gap: '.65rem', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
        <div style={{ width: 34, height: 34, background: '#B5121B', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '.9rem', color: 'white', flexShrink: 0 }}>CJ</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: '.88rem', color: 'white' }}>CJ Backoffice</div>
          <div style={{ fontSize: '.66rem', opacity: .5 }}>Espace métier</div>
        </div>
      </div>
      <nav style={{ flex: 1, overflowY: 'auto', padding: '.65rem .4rem' }}>
        {TABS.map(t => {
          const Ic = Icon[t.icon as keyof typeof Icon];
          return (
          <div key={t.id}>
            {t.section && <div style={{ padding: '.5rem .75rem .15rem', fontSize: '.63rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.07em', color: 'rgba(255,255,255,.3)', marginTop: '.3rem' }}>{t.section}</div>}
            <button onClick={() => setActiveTab(t.id)} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.45rem .75rem', borderRadius: 6, border: 'none', background: activeTab === t.id ? 'rgba(181,18,27,.28)' : 'transparent', color: activeTab === t.id ? 'white' : '#aaa', fontWeight: activeTab === t.id ? 700 : 400, fontSize: '.83rem', cursor: 'pointer', marginBottom: '.1rem', transition: 'all .15s', borderLeft: activeTab === t.id ? '3px solid #B5121B' : '3px solid transparent' }}>
              {Ic && <Ic size={14} />}{t.label}
              {t.id === 'communication' && unreadCount > 0 && <span style={{ marginLeft: 'auto', background: '#B5121B', color: 'white', borderRadius: 999, fontSize: '.63rem', padding: '.08rem .38rem', fontWeight: 800 }}>{unreadCount}</span>}
              {t.id === 'reservations' && pending.length > 0 && <span style={{ marginLeft: 'auto', background: '#f59e0b', color: 'white', borderRadius: 999, fontSize: '.63rem', padding: '.08rem .38rem', fontWeight: 800 }}>{pending.length}</span>}
            </button>
          </div>
          );
        })}
      </nav>
      <div style={{ padding: '.7rem .9rem', borderTop: '1px solid rgba(255,255,255,.08)', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
          <div style={{ flex: 1, fontSize: '.75rem', overflow: 'hidden' }}>
            <div style={{ fontWeight: 700, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{login}</div>
            <div style={{ opacity: .45, fontSize: '.67rem' }}>Administrateur</div>
          </div>
          <button onClick={() => setAvatarMenuOpen(o => !o)} title="Mon compte" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '.22rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', width: 32, height: 32, color: '#aaa', flexShrink: 0 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>
          </button>
        </div>
        {avatarMenuOpen && (
          <div style={{ position: 'absolute', bottom: 'calc(100% + .4rem)', right: '.5rem', minWidth: 195, background: 'white', border: '1px solid #e5e7eb', borderRadius: 10, boxShadow: '0 6px 24px rgba(0,0,0,.2)', zIndex: 999, overflow: 'hidden' }} onClick={() => setAvatarMenuOpen(false)}>
            <div style={{ padding: '.5rem .85rem .38rem', fontSize: '.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: '#6b7280', borderBottom: '1px solid #e5e7eb' }}>{login}</div>
            {(() => {
              const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
              const LINK_LABELS: Record<string, { label: string; icon: keyof typeof Icon }> = {
                '/':             { label: 'Site réservation',    icon: 'Globe' },
                '/client':       { label: 'Espace client',       icon: 'User' },
                '/prestataires': { label: 'Espace prestataires', icon: 'Briefcase' },
                '/nettoyage':    { label: 'Planning nettoyage',  icon: 'Droplet' },
              };
              return ['/', '/client', '/prestataires', '/nettoyage'].map(path => {
                const { label, icon } = LINK_LABELS[path];
                const Ic = Icon[icon];
                return (
                  <a key={path} href={`${base}${path}`} style={{ display: 'flex', alignItems: 'center', gap: '.55rem', padding: '.55rem .85rem', fontSize: '.88rem', color: '#1a1a1a', textDecoration: 'none' }}>
                    {Ic && <Ic size={14} />}{label}
                  </a>
                );
              });
            })()}
            <div style={{ borderTop: '1px solid #e5e7eb', margin: '.2rem 0' }} />
            <button onClick={() => { sessionStorage.clear(); router.replace('/login'); }} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '.55rem', padding: '.6rem .85rem', fontSize: '.88rem', color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>Déconnexion</button>
          </div>
        )}
      </div>
    </aside>
  );
}
