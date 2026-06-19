'use client';
import { useAdmin } from '../../app/admin/_context';
import { Icon } from '@/lib/icons';

export function ModalChoix() {
  const { choiceModal, setChoiceModal, setCreneauModal, setExterneModal } = useAdmin();

  if (!choiceModal) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={e => { if (e.target === e.currentTarget) setChoiceModal(false); }}>
      <div style={{ background: 'white', borderRadius: 'var(--radius)', maxWidth: 460, width: '95vw', boxShadow: '0 8px 40px rgba(0,0,0,.25)' }}>
        <div style={{ padding: '1.1rem 1.4rem .8rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontWeight: 800, fontSize: '1rem' }}>+ Nouvelle réservation</div>
          <button className="btn btn-ghost btn-sm" onClick={() => setChoiceModal(false)}>×</button>
        </div>
        <div style={{ padding: '1.25rem 1.4rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <button style={{ padding: '1.4rem 1rem', border: '2px solid var(--border)', borderRadius: 8, background: 'white', cursor: 'pointer', textAlign: 'center', transition: 'all .15s' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = '#B5121B')} onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
            onClick={() => { setChoiceModal(false); setCreneauModal(true); }}>
            <div style={{ marginBottom: '.4rem', display: 'flex', justifyContent: 'center', color: '#555' }}><Icon.Building size={32} /></div>
            <div style={{ fontWeight: 700, fontSize: '.88rem', marginBottom: '.2rem' }}>Réservation interne</div>
            <div style={{ fontSize: '.74rem', color: '#757575' }}>Réunion, formation, événement CCIJ</div>
          </button>
          <button style={{ padding: '1.4rem 1rem', border: '2px solid var(--border)', borderRadius: 8, background: 'white', cursor: 'pointer', textAlign: 'center', transition: 'all .15s' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = '#B5121B')} onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
            onClick={() => { setChoiceModal(false); setExterneModal(true); }}>
            <div style={{ marginBottom: '.4rem', display: 'flex', justifyContent: 'center', color: '#555' }}><Icon.Users size={32} /></div>
            <div style={{ fontWeight: 700, fontSize: '.88rem', marginBottom: '.2rem' }}>Réservation externe</div>
            <div style={{ fontSize: '.74rem', color: '#757575' }}>Client entreprise / association</div>
          </button>
        </div>
      </div>
    </div>
  );
}
