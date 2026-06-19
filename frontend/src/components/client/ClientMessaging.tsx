'use client';

import { useClient } from './ClientContext';

export default function ClientMessaging() {
  const { threads, activeThread, setActiveThread, currentThread, msgInput, setMsgInput, sendMsg } = useClient();

  return (
    <>
      <div className="section-head" style={{ marginTop: '1.75rem' }}>
        <h3>Messagerie avec l&apos;administration</h3>
        <span className="count">{threads.length}</span>
      </div>

      <div className="comm-layout">
        {/* Sidebar */}
        <div className="comm-sidebar">
          <div className="comm-sidebar-head">
            <strong>Conversations</strong>
          </div>
          <div className="comm-thread-list">
            {!threads.length ? (
              <div className="comm-empty">Aucune conversation disponible.</div>
            ) : threads.map(t => {
              const tid     = t.reservation_id ?? t.id;
              const lastMsg = t.messages?.[t.messages.length - 1];
              return (
                <div
                  key={tid}
                  className={`comm-thread-item${activeThread === tid ? ' active' : ''}`}
                  onClick={() => setActiveThread(tid)}
                >
                  <div className="comm-thread-item-top">
                    <strong>{tid}</strong>
                    {t.unread_client > 0 && <span className="comm-unread">{t.unread_client}</span>}
                  </div>
                  <div className="comm-thread-preview">{lastMsg?.text ?? 'Aucun message'}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Thread */}
        <div className="comm-thread">
          <div className="comm-thread-head">
            <div>
              <strong>{activeThread ?? 'Selectionnez une conversation'}</strong>
              <div className="text-muted" style={{ fontSize: '.75rem' }}>
                Historique des echanges admin / client
              </div>
            </div>
          </div>

          <div className="comm-thread-body">
            {!currentThread ? (
              <div className="comm-empty">Choisissez une reservation pour consulter l&apos;historique.</div>
            ) : !currentThread.messages?.length ? (
              <div className="comm-empty">Aucun message pour cette conversation.</div>
            ) : currentThread.messages.map(msg => (
              <div key={msg.id} className={`comm-message ${msg.author_role === 'client' ? 'client' : 'admin'}`}>
                <div className="comm-message-head">
                  <span>{msg.author_name}</span>
                  <span className="comm-message-time">
                    {new Date(msg.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="comm-message-text">{msg.text}</div>
              </div>
            ))}
          </div>

          <div className="comm-compose">
            <textarea
              className="form-control"
              rows={2}
              placeholder="Ecrire un message a l'administration..."
              value={msgInput}
              onChange={e => setMsgInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } }}
            />
            <button className="btn btn-primary" type="button" onClick={sendMsg}>Envoyer</button>
          </div>
        </div>
      </div>
    </>
  );
}
