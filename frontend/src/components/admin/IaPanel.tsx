'use client';
import { useAdmin } from '../../app/admin/_context';
import { Icon } from '@/lib/icons';
import { useRef } from 'react';

export function IaPanel() {
  const { iaOpen, setIaOpen, iaMsgs, iaInput, setIaInput, sendIaMsg, reservations, setDetailRes, setActiveTab } = useAdmin();

  function handleMsgClick(e: React.MouseEvent) {
    const el = (e.target as HTMLElement).closest('[data-res-id]') as HTMLElement | null;
    if (!el) return;
    const id = el.dataset.resId;
    const r = reservations.find(x => x.id === id);
    if (r) { setDetailRes(r); setActiveTab('reservations'); }
  }

  return (
    <>
          <button onClick={() => setIaOpen(o => !o)} style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', width: 50, height: 50, borderRadius: '50%', background: 'linear-gradient(135deg,#B5121B 0%,#7a0f17 100%)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '1.3rem', boxShadow: '0 4px 18px rgba(181,18,27,.4)', zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon.Sparkles size={22} /></button>
      <div style={{ position: 'fixed', top: 0, right: iaOpen ? 0 : -410, width: 390, height: '100vh', background: 'white', borderLeft: '1px solid #e5e7eb', boxShadow: '-4px 0 28px rgba(0,0,0,.15)', zIndex: 901, display: 'flex', flexDirection: 'column', transition: 'right .3s ease' }}>
        <div style={{ padding: '.8rem .95rem', display: 'flex', alignItems: 'center', gap: '.6rem', background: 'linear-gradient(135deg,#1c1c2e 0%,#2d1f3d 100%)', color: 'white', flexShrink: 0 }}>
            <span style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center' }}><Icon.Sparkles size={20} /></span>
          <span style={{ fontWeight: 700, fontSize: '.9rem', flex: 1 }}>Assistant IA</span>
          <button onClick={() => setIaOpen(false)} style={{ background: 'rgba(255,255,255,.15)', border: 'none', color: 'white', width: 26, height: 26, borderRadius: '50%', cursor: 'pointer', fontSize: '.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '.9rem', display: 'flex', flexDirection: 'column', gap: '.65rem' }} onClick={handleMsgClick}>
          {iaMsgs.map((m, i) => (
            m.html
              ? <div key={i} style={{ maxWidth: '94%', padding: '.55rem .9rem', borderRadius: '14px 14px 14px 4px', fontSize: '.8rem', lineHeight: 1.65, alignSelf: 'flex-start', background: '#f3f4f6', color: '#111', border: '1px solid #DCDCDC' }} dangerouslySetInnerHTML={{ __html: m.text }} />
              : <div key={i} style={{ maxWidth: '88%', padding: '.48rem .82rem', borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px', fontSize: '.8rem', lineHeight: 1.5, alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', background: m.role === 'user' ? '#B5121B' : '#f3f4f6', color: m.role === 'user' ? 'white' : '#111', border: m.role === 'bot' ? '1px solid #e5e7eb' : 'none' }}>{m.text}</div>
          ))}
        </div>
        <div style={{ padding: '.65rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.45rem' }}>
          <textarea style={{ flex: 1, border: '1.5px solid #e5e7eb', borderRadius: 6, padding: '.4rem .65rem', fontSize: '.8rem', resize: 'none', maxHeight: 90, minHeight: 34, background: '#f9fafb', fontFamily: 'inherit' }} placeholder="Posez une question…" rows={1} value={iaInput} onChange={e => setIaInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendIaMsg(); } }} />
          <button onClick={sendIaMsg} style={{ background: '#B5121B', color: 'white', border: 'none', borderRadius: 6, padding: '.4rem .8rem', cursor: 'pointer', fontSize: '.8rem', fontWeight: 700 }}>↑</button>
        </div>
      </div>
    </>
  );
}
