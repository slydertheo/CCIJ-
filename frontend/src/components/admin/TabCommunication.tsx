'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useAdmin } from '../../app/admin/_context';
import { Icon } from '@/lib/icons';
import { STATUT_CONFIG, SLOT_LABEL } from '../../app/admin/_types';

type Msg = { id: string; authorRole: string; authorName: string; text: string; createdAt: string };

export function TabCommunication() {
  const {
    threads, reservations, prestataires, activeThread, setActiveThread,
    currentThread, msgInput, setMsgInput, sendAdminMsg, createDirectThread, unreadCount,
  } = useAdmin();

  // vue: 'reservations' | 'prestataires'
  const [vue, setVue] = useState<'reservations' | 'prestataires'>('reservations');

  // Panel gauche Client ↔ CJ
  const [clientThreadId, setClientThreadId]           = useState<string | null>(null);
  const [clientMessages, setClientMessages]           = useState<Msg[]>([]);

  // Panel droit côté réservation (CJ ↔ Prestataire lié à une resa)
  const [resaPrestThreadId, setResaPrestThreadId]     = useState<string | null>(null);
  const [resaPrestMessages, setResaPrestMessages]     = useState<Msg[]>([]);
  const [resaPrestMsg, setResaPrestMsg]               = useState('');
  const [resaSelectedPrest, setResaSelectedPrest]     = useState('');
  const [resaAssociating, setResaAssociating]         = useState(false);

  // Pour les canaux directs prestataires
  const [activePrestThread, setActivePrestThread] = useState<string | null>(null);
  const [prestThreadMessages, setPrestThreadMessages] = useState<Msg[]>([]);
  const [prestMsg, setPrestMsg] = useState('');
  const [newPrestId, setNewPrestId] = useState('');
  const [newPrestSujet, setNewPrestSujet] = useState('');
  const [creating, setCreating] = useState(false);

  // Threads directs prestataires (est_direct_prest = true ou pas de reservation_id)
  const prestThreads = threads.filter(t => t.est_direct_prest || (!t.reservation_id && t.prestataire_id));

  // Réservations à afficher dans la sidebar (actives + ayant un thread ou toutes)
  const resasWithThreads = reservations.filter(r =>
    r.statut !== 'annulee' && r.statut !== 'cloturee'
  ).sort((a, b) => a.date.localeCompare(b.date));

  const loadResaPrestMsgs = async (threadId: string) => {
    try {
      const msgs = await apiFetch<Msg[]>(`/threads/${threadId}/messages`);
      setResaPrestMessages(Array.isArray(msgs) ? msgs : []);
    } catch { setResaPrestMessages([]); }
  };

  const loadClientMsgs = async (threadId: string) => {
    try {
      const msgs = await apiFetch<Msg[]>(`/threads/${threadId}/messages`);
      setClientMessages(Array.isArray(msgs) ? msgs : []);
    } catch { setClientMessages([]); }
  };

  const handleSelectResa = async (resaId: string) => {
    setActiveThread(resaId);
    setResaPrestMsg('');
    setClientMessages([]);
    setClientThreadId(null);
    setResaPrestThreadId(null);
    setResaPrestMessages([]);
    setResaSelectedPrest('');

    // Charger les threads de cette réservation directement depuis l'API
    try {
      const resaThreads = await apiFetch<{id:string; reservation_id:string|null; prestataire_id:string|null; est_direct_prest:boolean}[]>(
        `/threads?reservationId=${resaId}`
      );
      if (Array.isArray(resaThreads)) {
        const clientT = resaThreads.find(t => !t.prestataire_id);
        const prestT  = resaThreads.find(t => !!t.prestataire_id && !t.est_direct_prest);
        if (clientT) { setClientThreadId(clientT.id); await loadClientMsgs(clientT.id); }
        if (prestT)  { setResaPrestThreadId(prestT.id); setResaSelectedPrest(prestT.prestataire_id ?? ''); await loadResaPrestMsgs(prestT.id); }
      }
    } catch { /* ignore */ }
  };

  const handleAssociatePrest = async () => {
    if (!activeThread || !resaSelectedPrest) return;
    setResaAssociating(true);
    const prest = prestataires.find(p => p.id === resaSelectedPrest);
    const res = reservations.find(r => r.id === activeThread);
    const sujet = `${res?.id ?? activeThread} — ${prest?.nom ?? resaSelectedPrest}`;
    const d = await apiFetch<{ id: string }>('/threads', { method: 'POST', body: { reservationId: activeThread, prestId: resaSelectedPrest, sujet, estDirectPrest: false } });
    setResaPrestThreadId(d.id);
    await loadResaPrestMsgs(d.id);
    setResaAssociating(false);
  };

  // Envoie un message côté Client ↔ CJ — crée le thread si nécessaire
  const handleSendClientMsg = async () => {
    const text = msgInput.trim();
    if (!activeThread || !text) return;
    let tid = clientThreadId;
    if (!tid) {
      const d = await apiFetch<{ id: string }>('/threads', { method: 'POST', body: { reservationId: activeThread, sujet: activeThread, estDirectPrest: false } });
      tid = d.id;
      setClientThreadId(tid);
    }
    await apiFetch(`/threads/${tid}/messages`, { method: 'POST', body: { authorRole: 'admin', authorName: 'CJ', text } });
    setMsgInput('');
    await loadClientMsgs(tid);
  };

  const sendResaPrestMsg = async (text: string) => {
    if (!resaPrestThreadId || !text.trim()) return;
    await apiFetch(`/threads/${resaPrestThreadId}/messages`, { method: 'POST', body: { authorRole: 'admin', authorName: 'CJ', text: text.trim() } });
    setResaPrestMsg('');
    await loadResaPrestMsgs(resaPrestThreadId);
  };

  const loadPrestMessages = async (threadId: string) => {
    setActivePrestThread(threadId);
    try {
      const msgs = await apiFetch<typeof prestThreadMessages>(`/threads/${threadId}/messages`);
      setPrestThreadMessages(Array.isArray(msgs) ? msgs : []);
    } catch { setPrestThreadMessages([]); }
  };

  const sendPrestMsg = async (text: string) => {
    if (!activePrestThread || !text.trim()) return;
    await apiFetch(`/threads/${activePrestThread}/messages`, { method: 'POST', body: { authorRole: 'admin', authorName: 'CJ', text: text.trim() } });
    setPrestMsg('');
    const msgs = await apiFetch<typeof prestThreadMessages>(`/threads/${activePrestThread}/messages`);
    setPrestThreadMessages(Array.isArray(msgs) ? msgs : []);
  };

  const handleCreateDirect = async () => {
    if (!newPrestId) return;
    setCreating(true);
    const prest = prestataires.find(p => p.id === newPrestId);
    const sujet = newPrestSujet.trim() || `Canal direct — ${prest?.nom ?? newPrestId}`;
    const id = await createDirectThread(newPrestId, sujet);
    setNewPrestId(''); setNewPrestSujet(''); setCreating(false);
    await loadPrestMessages(id);
  };

  return (
    <div>
      <div style={{ marginBottom: '.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '.45rem' }}><Icon.MessageSquare size={15} /> Communication</h2>
          <p style={{ margin: '.18rem 0 0', fontSize: '.82rem', color: '#6b7280' }}>Le client est au centre — CJ à gauche, prestataires à droite</p>
        </div>
        {/* Toggle vue */}
        <div style={{ display: 'flex', gap: '.35rem', background: '#f3f4f6', borderRadius: 8, padding: '.25rem' }}>
          <button onClick={() => setVue('reservations')} style={{ padding: '.35rem .9rem', borderRadius: 6, border: 'none', fontWeight: vue === 'reservations' ? 700 : 400, background: vue === 'reservations' ? 'white' : 'transparent', color: vue === 'reservations' ? '#B5121B' : '#6b7280', cursor: 'pointer', fontSize: '.82rem', boxShadow: vue === 'reservations' ? '0 1px 3px rgba(0,0,0,.1)' : 'none', display: 'flex', alignItems: 'center', gap: '.35rem' }}>
            <Icon.Calendar size={13} /> Réservations {unreadCount > 0 && <span style={{ background: '#B5121B', color: 'white', borderRadius: 999, fontSize: '.65rem', padding: '.05rem .35rem', fontWeight: 800 }}>{unreadCount}</span>}
          </button>
          <button onClick={() => setVue('prestataires')} style={{ padding: '.35rem .9rem', borderRadius: 6, border: 'none', fontWeight: vue === 'prestataires' ? 700 : 400, background: vue === 'prestataires' ? 'white' : 'transparent', color: vue === 'prestataires' ? '#166534' : '#6b7280', cursor: 'pointer', fontSize: '.82rem', boxShadow: vue === 'prestataires' ? '0 1px 3px rgba(0,0,0,.1)' : 'none', display: 'flex', alignItems: 'center', gap: '.35rem' }}>
            <Icon.Briefcase size={13} /> Prestataires <span style={{ fontSize: '.72rem', color: '#6b7280', fontWeight: 400 }}>({prestThreads.length})</span>
          </button>
        </div>
      </div>
{/* ══ VUE RÉSERVATIONS ══ */}
      {vue === 'reservations' && (() => {
        const activeRes = reservations.find(r => r.id === activeThread);
        const sc = activeRes ? (STATUT_CONFIG[activeRes.statut] ?? { label: activeRes.statut, color: '#999' }) : null;
        const linkedPrest = resaPrestThreadId ? prestataires.find(p => p.id === resaSelectedPrest) : null;
        return (
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'grid', gridTemplateColumns: '260px 1fr', height: 'calc(100vh - 195px)' }}>

          {/* ── Sidebar réservations ── */}
          <div style={{ borderRight: '1px solid #e5e7eb', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '.5rem .85rem', fontWeight: 700, fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.05em', color: '#6b7280', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Réservations actives</span>
              {unreadCount > 0 && <span style={{ background: '#B5121B', color: 'white', borderRadius: 999, fontSize: '.65rem', padding: '.08rem .4rem', fontWeight: 800 }}>{unreadCount}</span>}
            </div>
            {resasWithThreads.length === 0 ? (
              <div style={{ padding: '.85rem', color: '#6b7280', fontStyle: 'italic', fontSize: '.8rem' }}>Aucune réservation active.</div>
            ) : resasWithThreads.map(r => {
              const t = threads.find(th => th.reservation_id === r.id && !th.prestataire_id);
              const unread = t?.unread_admin ?? 0;
              const last = t?.messages?.[t.messages.length - 1];
              const rsc = STATUT_CONFIG[r.statut] ?? { label: r.statut, color: '#999' };
              const hasPrest = threads.some(th => th.reservation_id === r.id && th.prestataire_id && !th.est_direct_prest);
              const d = r.date ? new Date(r.date + 'T00:00') : null;
              return (
                <div key={r.id} onClick={() => handleSelectResa(r.id)} style={{ padding: '.65rem .85rem', cursor: 'pointer', borderBottom: '1px solid #f3f4f6', background: activeThread === r.id ? '#fde8e8' : 'transparent', borderLeft: activeThread === r.id ? '3px solid #B5121B' : '3px solid transparent', transition: 'background .1s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.2rem' }}>
                    {d && (
                      <div style={{ background: activeThread === r.id ? '#B5121B' : '#e5e7eb', color: activeThread === r.id ? 'white' : '#374151', borderRadius: 5, padding: '.12rem .35rem', textAlign: 'center', minWidth: 32, flexShrink: 0 }}>
                        <div style={{ fontSize: '.82rem', fontWeight: 900, lineHeight: 1 }}>{d.getDate()}</div>
                        <div style={{ fontSize: '.58rem', opacity: .8 }}>{d.toLocaleString('fr-FR', { month: 'short' })}</div>
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.client?.societe || `${r.client?.prenom} ${r.client?.nom}`}
                      </div>
                      {r.client?.societe && <div style={{ fontSize: '.68rem', color: '#6b7280' }}>{r.client.prenom} {r.client.nom}</div>}
                    </div>
                    {unread > 0 && <span style={{ background: '#B5121B', color: 'white', borderRadius: 999, fontSize: '.62rem', fontWeight: 800, padding: '.05rem .35rem', flexShrink: 0 }}>{unread}</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.3rem', flexWrap: 'wrap' }}>
                    <span style={{ background: rsc.color + '22', color: rsc.color, borderRadius: 999, padding: '.08rem .45rem', fontSize: '.65rem', fontWeight: 700 }}>{rsc.label}</span>
                    <span style={{ fontSize: '.65rem', color: '#6b7280' }}>{(r.creneaux ?? []).map((c: string) => SLOT_LABEL[c] ?? c).join(' + ')}</span>
                    {hasPrest && <span title="Prestataire associé" style={{ fontSize: '.62rem', background: '#dcfce7', color: '#15803d', borderRadius: 999, padding: '.05rem .35rem', fontWeight: 700 }}> prest.</span>}
                  </div>
                  {last && <div style={{ fontSize: '.65rem', color: '#9ca3af', marginTop: '.18rem', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{last.text}</div>}
                </div>
              );
            })}
          </div>

          {/* ── Hub principal ── */}
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
            {/* Bandeau info réservation sélectionnée */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '.55rem 1rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', gap: '.5rem', flexWrap: 'wrap' }}>
              {activeRes ? (
                <span style={{ padding: '.28rem .9rem', borderRadius: 999, fontSize: '.82rem', fontWeight: 700, background: '#daeeff', color: '#1565C0', border: '2px solid #2563a8' }}>
                  {activeRes.client?.societe || `${activeRes.client?.prenom} ${activeRes.client?.nom}`}
                </span>
              ) : (
                <span style={{ padding: '.28rem .9rem', borderRadius: 999, fontSize: '.82rem', fontWeight: 700, background: '#f3f4f6', color: '#9ca3af', border: '1.5px solid #e5e7eb' }}>Client</span>
              )}
              <span style={{ color: '#9ca3af', fontSize: '.85rem' }}>——⟷——</span>
              <span style={{ padding: '.28rem .85rem', borderRadius: 999, fontSize: '.78rem', fontWeight: 700, background: '#fde8e8', color: '#B5121B', border: '1.5px solid #B5121B' }}>CJ</span>
              {linkedPrest && (
                <>
                  <span style={{ color: '#9ca3af', fontSize: '.85rem' }}>——⟷——</span>
                  <span style={{ padding: '.28rem .85rem', borderRadius: 999, fontSize: '.78rem', fontWeight: 700, background: '#dcfce7', color: '#15803d', border: '1.5px solid #22c55e' }}>{linkedPrest.nom}</span>
                </>
              )}
              {activeRes && sc && (
                <span style={{ marginLeft: 'auto', background: sc.color + '22', color: sc.color, borderRadius: 999, padding: '.15rem .6rem', fontSize: '.72rem', fontWeight: 700 }}>
                  {activeRes.id} · {sc.label} · {new Date(activeRes.date + 'T00:00').toLocaleDateString('fr-CH')}
                </span>
              )}
            </div>

            {/* Panels */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', flex: 1, minHeight: 0, overflow: 'hidden' }}>

              {/* Panel Client ↔ CJ */}
              <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid #e5e7eb', minHeight: 0, overflow: 'hidden' }}>
                <div style={{ padding: '.45rem .85rem', display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.78rem', fontWeight: 700, borderBottom: '1px solid #e5e7eb', background: '#fef9f9', color: '#B5121B' }}>
                  <span>{activeRes ? (activeRes.client?.societe || `${activeRes.client?.prenom} ${activeRes.client?.nom}`) : 'Client'}</span>
                  <span style={{ opacity: .45 }}>⟷</span><span>CJ</span>
                </div>
                <div style={{ flex: 1, padding: '.9rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '.6rem', minHeight: 0 }}>
                  {!activeThread
                    ? <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>Sélectionnez une réservation.</div>
                    : !clientMessages.length
                      ? <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>Aucun message pour l&apos;instant.</div>
                      : clientMessages.map(msg => { const role = msg.authorRole ?? ''; const name = msg.authorName ?? role; const ts = msg.createdAt ?? ''; return (
                        <div key={msg.id} style={{ maxWidth: '85%', alignSelf: role === 'admin' ? 'flex-end' : 'flex-start' }}>
                          <div style={{ fontSize: '.66rem', color: '#6b7280', marginBottom: '.15rem', textAlign: role === 'admin' ? 'right' : 'left' }}>{name} · {ts ? new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</div>
                          <div style={{ padding: '.45rem .75rem', borderRadius: 10, fontSize: '.82rem', lineHeight: 1.45, background: role === 'admin' ? '#B5121B' : '#f3f4f6', color: role === 'admin' ? 'white' : '#111', border: role !== 'admin' ? '1px solid #e5e7eb' : 'none' }}>{msg.text}</div>
                        </div>
                      ); })
                  }
                </div>
                <div style={{ padding: '.5rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.4rem' }}>
                  <textarea className="form-control" rows={2} placeholder="Répondre au client…" style={{ flex: 1, resize: 'none', fontSize: '.8rem' }} value={msgInput} onChange={e => setMsgInput(e.target.value)} disabled={!activeThread} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendClientMsg(); } }} />
                  <button className="btn btn-primary" style={{ fontSize: '.8rem' }} onClick={handleSendClientMsg} disabled={!activeThread || !msgInput.trim()}>Envoyer ↑</button>
                </div>
              </div>

              {/* Panel CJ ↔ Prestataire (lié à la résa) */}
              <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
                <div style={{ padding: '.45rem .85rem', display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.78rem', fontWeight: 700, borderBottom: '1px solid #e5e7eb', background: '#f0fdf4', color: '#166534' }}>
                  <span>CJ</span><span style={{ opacity: .45 }}>⟷</span>
                  <span>{linkedPrest ? linkedPrest.nom : 'Prestataire'}</span>
                  {!resaPrestThreadId && activeThread && prestataires.length > 0 && (
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '.35rem', alignItems: 'center' }}>
                      <select style={{ fontSize: '.73rem', border: '1px solid #bbf7d0', borderRadius: 4, padding: '.15rem .35rem', background: 'white', color: '#166534' }}
                        value={resaSelectedPrest} onChange={e => setResaSelectedPrest(e.target.value)}>
                        <option value="">— Associer —</option>
                        {prestataires.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                      </select>
                      {resaSelectedPrest && (
                        <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none', fontSize: '.72rem', padding: '.18rem .5rem', whiteSpace: 'nowrap' }}
                          onClick={handleAssociatePrest} disabled={resaAssociating}>
                          {resaAssociating ? '…' : 'Ouvrir'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div style={{ flex: 1, padding: '.9rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '.6rem', minHeight: 0 }}>
                  {!activeThread
                    ? <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>Sélectionnez une réservation.</div>
                    : !resaPrestThreadId
                      ? (
                        <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>
                          <div style={{ marginBottom: '.5rem', display: 'flex', justifyContent: 'center', color: '#999' }}><Icon.Briefcase size={20} /></div>
                          <div>Associez un prestataire à cette réservation pour ouvrir un canal dédié.</div>
                        </div>
                      )
                      : !resaPrestMessages.length
                        ? <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>Aucun message.</div>
                        : resaPrestMessages.map(msg => (
                          <div key={msg.id} style={{ maxWidth: '85%', alignSelf: msg.authorRole === 'admin' ? 'flex-end' : 'flex-start' }}>
                            <div style={{ fontSize: '.66rem', color: '#6b7280', marginBottom: '.15rem', textAlign: msg.authorRole === 'admin' ? 'right' : 'left' }}>{msg.authorName} · {new Date(msg.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>
                            <div style={{ padding: '.45rem .75rem', borderRadius: 10, fontSize: '.82rem', lineHeight: 1.45, background: msg.authorRole === 'admin' ? '#16a34a' : '#f0fdf4', color: msg.authorRole === 'admin' ? 'white' : '#166534', border: msg.authorRole !== 'admin' ? '1px solid #bbf7d0' : 'none' }}>{msg.text}</div>
                          </div>
                        ))
                  }
                </div>
                {resaPrestThreadId && (
                  <div style={{ padding: '.5rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.4rem' }}>
                    <textarea className="form-control" rows={2} placeholder={`Message à ${linkedPrest?.nom ?? 'prestataire'}…`} style={{ flex: 1, resize: 'none', fontSize: '.8rem' }}
                      value={resaPrestMsg} onChange={e => setResaPrestMsg(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendResaPrestMsg(resaPrestMsg); } }} />
                    <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none', fontSize: '.8rem' }}
                      onClick={() => sendResaPrestMsg(resaPrestMsg)} disabled={!resaPrestMsg.trim()}>Envoyer ↑</button>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
        );
      })()}

      {/* ══ VUE PRESTATAIRES ══ */}
      {vue === 'prestataires' && (
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'grid', gridTemplateColumns: '240px 1fr', height: 'calc(100vh - 195px)' }}>
          {/* Liste des canaux directs */}
          <div style={{ borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '.55rem .85rem', fontWeight: 700, fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.05em', color: '#166534', borderBottom: '1px solid #e5e7eb', background: '#f0fdf4' }}>
              Canaux CJ ↔ Prestataires
            </div>
            {/* Créer nouveau canal */}
            <div style={{ padding: '.65rem .75rem', borderBottom: '1px solid #e5e7eb', background: '#fafafa' }}>
              <div style={{ fontSize: '.72rem', fontWeight: 700, color: '#374151', marginBottom: '.4rem' }}>Nouveau canal</div>
              <select className="form-control" style={{ fontSize: '.78rem', marginBottom: '.35rem' }} value={newPrestId} onChange={e => setNewPrestId(e.target.value)}>
                <option value="">— Prestataire —</option>
                {prestataires.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
              </select>
              <input className="form-control" style={{ fontSize: '.78rem', marginBottom: '.35rem' }} placeholder="Sujet (optionnel)" value={newPrestSujet} onChange={e => setNewPrestSujet(e.target.value)} />
              <button className="btn btn-primary btn-sm" style={{ width: '100%', fontSize: '.75rem' }} onClick={handleCreateDirect} disabled={!newPrestId || creating}>
                {creating ? 'Création…' : '+ Ouvrir le canal'}
              </button>
            </div>
            {/* Liste */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {!prestThreads.length ? (
                <div style={{ padding: '.75rem', color: '#6b7280', fontStyle: 'italic', fontSize: '.8rem' }}>Aucun canal direct.</div>
              ) : prestThreads.map(t => {
                const prest = prestataires.find(p => p.id === t.prestataire_id);
                return (
                  <div key={t.id} onClick={() => loadPrestMessages(t.id)} style={{ padding: '.6rem .85rem', cursor: 'pointer', borderBottom: '1px solid #e5e7eb', background: activePrestThread === t.id ? '#f0fdf4' : 'transparent', borderLeft: activePrestThread === t.id ? '3px solid #16a34a' : '3px solid transparent', fontSize: '.8rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '.78rem', marginBottom: '.12rem', display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block', flexShrink: 0 }} />
                      {prest?.nom ?? t.prestataire_id ?? t.sujet}
                    </div>
                    <div style={{ fontSize: '.7rem', color: '#6b7280', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{t.sujet || 'Canal direct'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Zone de conversation */}
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: '.6rem 1rem', background: '#f0fdf4', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '.65rem' }}>
              <span style={{ padding: '.28rem .75rem', borderRadius: 999, fontSize: '.78rem', fontWeight: 700, background: '#fde8e8', color: '#B5121B', border: '1.5px solid #B5121B' }}>CJ</span>
              <span style={{ color: '#9ca3af' }}>⟷</span>
              {activePrestThread ? (
                <span style={{ padding: '.28rem .75rem', borderRadius: 999, fontSize: '.78rem', fontWeight: 700, background: '#dcfce7', color: '#166534', border: '1.5px solid #22c55e' }}>
                  {prestataires.find(p => p.id === prestThreads.find(t => t.id === activePrestThread)?.prestataire_id)?.nom ?? 'Prestataire'}
                </span>
              ) : (
                <span style={{ fontSize: '.8rem', color: '#9ca3af', fontStyle: 'italic' }}>Sélectionnez un canal</span>
              )}
            </div>

            {/* Messages */}
            <div style={{ flex: 1, padding: '.9rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '.6rem', minHeight: 0 }}>
              {!activePrestThread ? (
                <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>
                  <div style={{ marginBottom: '.5rem', display: 'flex', justifyContent: 'center' }}><Icon.Briefcase size={24} /></div>
                  Sélectionnez ou créez un canal pour commencer.
                </div>
              ) : !prestThreadMessages.length ? (
                <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', margin: 'auto', fontSize: '.83rem' }}>Aucun message pour l&apos;instant.</div>
              ) : prestThreadMessages.map(msg => (
                <div key={msg.id} style={{ maxWidth: '80%', alignSelf: msg.authorRole === 'admin' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ fontSize: '.68rem', color: '#6b7280', marginBottom: '.18rem', textAlign: msg.authorRole === 'admin' ? 'right' : 'left' }}>
                    {msg.authorName} · {new Date(msg.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div style={{ padding: '.5rem .8rem', borderRadius: 11, fontSize: '.82rem', lineHeight: 1.45, background: msg.authorRole === 'admin' ? '#B5121B' : '#f0fdf4', color: msg.authorRole === 'admin' ? 'white' : '#166534', border: msg.authorRole !== 'admin' ? '1px solid #bbf7d0' : 'none' }}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <div style={{ padding: '.55rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.45rem' }}>
              <textarea className="form-control" rows={2} placeholder="Message au prestataire…" style={{ flex: 1, resize: 'none', fontSize: '.8rem' }}
                value={prestMsg} onChange={e => setPrestMsg(e.target.value)} disabled={!activePrestThread}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendPrestMsg(prestMsg); } }}
              />
              <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none', fontSize: '.8rem' }}
                onClick={() => sendPrestMsg(prestMsg)} disabled={!activePrestThread || !prestMsg.trim()}>
                Envoyer ↑
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
