'use client';

import { usePrestataires } from './PrestContext';

export default function PrestMessaging() {
  const { threads, activeThread, setActiveThread, currentThread, msgInput, setMsgInput, sendMsg } = usePrestataires();

  return (
    <div className="card mb-2">
      <div className="card-header"><span>&#128172;</span><h3>Messagerie &#8212; &#201;quipe CJ</h3></div>
      <div className="prest-msg-grid">
        {/* Thread list */}
        <div className="prest-msg-sidebar">
          <div className="prest-msg-sidebar-header">Mes &#233;v&#233;nements</div>
          {!threads.length
            ? <div style={{ padding: '.75rem', fontSize: '.82rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Aucune conversation.</div>
            : threads.map(t => {
              const tid = t.reservation_id ?? t.id;
              const last = t.messages?.[t.messages.length - 1];
              return (
                <div key={tid} onClick={() => setActiveThread(tid)}
                  className={`prest-thread-item${activeThread === tid ? ' active' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.2rem' }}>
                    <strong>{tid}</strong>
                    {(t.unread_prest ?? 0) > 0 && (
                      <span className="prest-thread-badge">{t.unread_prest}</span>
                    )}
                  </div>
                  <div className="prest-thread-last">{last?.text ?? 'Aucun message'}</div>
                </div>
              );
            })
          }
        </div>

        {/* Chat pane */}
        <div className="prest-msg-pane">
          <div className="prest-msg-title">
            {activeThread ?? 'S\u00E9lectionnez un \u00E9v\u00E9nement'}
          </div>
          <div className="prest-msg-scroll">
            {!currentThread
              ? <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '.83rem', textAlign: 'center', margin: 'auto' }}>Choisissez un &#233;v&#233;nement.</div>
              : !currentThread.messages?.length
              ? <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '.83rem', textAlign: 'center', margin: 'auto' }}>Aucun message.</div>
              : currentThread.messages.map(msg => (
                <div key={msg.id}
                  className={`prest-bubble${msg.author_role === 'prestataire' ? ' mine' : ' theirs'}`}>
                  <div className="prest-bubble-meta">
                    {msg.author_name} &#183; {new Date(msg.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  {msg.text}
                </div>
              ))
            }
          </div>
          <div className="prest-compose">
            <textarea className="form-control" rows={2}
              placeholder="Votre message &#224; l&apos;&#233;quipe CJ&#8230;"
              style={{ flex: 1, resize: 'none' }}
              value={msgInput} onChange={e => setMsgInput(e.target.value)}
              disabled={!activeThread}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } }}
            />
            <button className="btn btn-primary" onClick={sendMsg} disabled={!activeThread}>
              Envoyer &#8593;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
