'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useAdmin } from '../../app/admin/_context';
import { Icon } from '@/lib/icons';

/* ── Tab SVG icons (14×14, monochrome stroke) ── */
const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: '-2px', flexShrink: 0 }}>{children}</svg>
);
const IcUsers       = () => <Svg><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></Svg>;
const IcShield      = () => <Svg><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></Svg>;
const IcDroplet     = () => <Svg><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></Svg>;
const IcBriefcase   = () => <Svg><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></Svg>;
const IcList        = () => <Svg><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></Svg>;

interface StaffUser {
  id: number; login: string; roles: string[]; actif: boolean; cree_le: string;
}
interface ClientUser {
  id: number; email: string; prenom: string; nom: string; societe: string; tel: string; actif: boolean; cree_le: string;
}

const ALL_ROLES = ['admin', 'nettoyage', 'prestataire', 'client'] as const;
const ROLE_LABEL: Record<string, string> = { admin: 'Admin', nettoyage: 'Nettoyage', prestataire: 'Prestataire', client: 'Client' };
const ROLE_COLOR: Record<string, { bg: string; color: string }> = {
  admin:       { bg: '#1a1a1a', color: '#fff' },
  nettoyage:   { bg: '#dcfce7', color: '#15803d' },
  prestataire: { bg: '#dbeafe', color: '#1d4ed8' },
  client:      { bg: '#fee2e2', color: '#b91c1c' },
};
const TABS: { id: string; label: string; icon: React.ReactNode }[] = [
  { id: 'tous',        label: 'Tous',        icon: <IcUsers /> },
  { id: 'admin',       label: 'Admin',       icon: <IcShield /> },
  { id: 'nettoyage',   label: 'Nettoyage',   icon: <IcDroplet /> },
  { id: 'prestataire', label: 'Prestataire', icon: <IcBriefcase /> },
  { id: 'client',      label: 'Clients',     icon: <IcList /> },
];
const thS: React.CSSProperties = { padding: '.42rem .75rem', textAlign: 'left', fontWeight: 700, fontSize: '.77rem', color: '#374151', whiteSpace: 'nowrap', background: '#f9fafb', borderBottom: '2px solid #e5e7eb' };
const tdS: React.CSSProperties = { padding: '.48rem .75rem', verticalAlign: 'middle', fontSize: '.82rem', borderBottom: '1px solid #f3f4f6' };
const btnIco = (extra?: React.CSSProperties): React.CSSProperties => ({
  background: 'none', border: 'none', cursor: 'pointer', padding: '3px 4px',
  color: '#6b7280', borderRadius: 4, lineHeight: 0, display: 'inline-flex', alignItems: 'center', ...extra,
});

export function SectionUtilisateurs() {
  const { login: currentLogin } = useAdmin();
  const [tab, setTab]           = useState('tous');
  const [users, setUsers]       = useState<StaffUser[]>([]);
  const [clients, setClients]   = useState<ClientUser[]>([]);
  const [loading, setLoading]   = useState(true);
  const [loadErr, setLoadErr]   = useState('');

  // Reset password
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [resetPwd, setResetPwd]       = useState('');
  const [resetMsg, setResetMsg]       = useState<{ ok: boolean; text: string } | null>(null);

  // Role editing
  const [editRoleTarget, setEditRoleTarget] = useState<string | null>(null);
  const [editRoles, setEditRoles]           = useState<string[]>([]);
  const [editRoleActif, setEditRoleActif]   = useState(true);
  const [editRoleMsg, setEditRoleMsg]       = useState<{ ok: boolean; text: string } | null>(null);

  // Add user
  const [addForm, setAddForm] = useState({ login: '', roles: ['nettoyage'] as string[], password: '', confirm: '' });
  const [addMsg, setAddMsg]   = useState<{ ok: boolean; text: string } | null>(null);

  // Staff search
  const [staffSearch, setStaffSearch]       = useState('');

  // Clients: search + CRUD
  const [clientSearch, setClientSearch]     = useState('');
  const [editClientId, setEditClientId]     = useState<number | null>(null);
  const [editClientForm, setEditClientForm] = useState({ email: '', prenom: '', nom: '', societe: '', tel: '', actif: true });
  const [clientResetId, setClientResetId]   = useState<number | null>(null);
  const [clientResetPwd, setClientResetPwd] = useState('');
  const [clientMsg, setClientMsg]           = useState<{ ok: boolean; text: string } | null>(null);
  const [addClientForm, setAddClientForm]   = useState({ email: '', prenom: '', nom: '', societe: '', tel: '', password: '', confirm: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ud, cd] = await Promise.all([
        apiFetch<{ users: StaffUser[] }>('/auth/users'),
        apiFetch<{ clients: ClientUser[] }>('/auth/clients'),
      ]);
      setUsers(ud.users); setClients(cd.clients); setLoadErr('');
    } catch (e) { setLoadErr((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadAll(); }, []);

  /* ── Filtrage ── */
  const filteredStaff = (tab === 'tous' || tab === 'client' ? users : users.filter(u => u.roles.includes(tab)))
    .filter(u => !staffSearch || u.login.toLowerCase().includes(staffSearch.toLowerCase()));

  const filteredClients = clients.filter(c => {
    const q = clientSearch.toLowerCase();
    return !q || c.email.toLowerCase().includes(q) || c.nom.toLowerCase().includes(q)
      || c.prenom.toLowerCase().includes(q) || (c.societe || '').toLowerCase().includes(q);
  });

  /* ── Actions ── */
  const handleReset = async () => {
    if (!resetTarget) return;
    setResetMsg(null);
    if (resetPwd.length < 8) { setResetMsg({ ok: false, text: 'Minimum 8 caractères.' }); return; }
    try {
      await apiFetch(`/auth/users/${resetTarget}/password`, { method: 'PUT', body: { new_password: resetPwd } });
      setResetMsg({ ok: true, text: 'Mot de passe mis à jour.' });
      setResetTarget(null); setResetPwd('');
    } catch (e) { setResetMsg({ ok: false, text: (e as Error).message }); }
  };

  const openRoleEdit = (u: StaffUser) => {
    setEditRoleTarget(u.login); setEditRoles([...u.roles]); setEditRoleActif(u.actif); setEditRoleMsg(null);
  };
  const toggleEditRole = (role: string) => {
    setEditRoles(prev => prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]);
  };
  const saveRoles = async () => {
    if (!editRoleTarget) return;
    if (!editRoles.length) { setEditRoleMsg({ ok: false, text: 'Au moins un rôle requis.' }); return; }
    const body: Record<string, unknown> = { roles: editRoles };
    if (editRoleTarget !== currentLogin) body.actif = editRoleActif;
    try {
      await apiFetch(`/auth/users/${editRoleTarget}`, { method: 'PATCH', body });
      setEditRoleMsg({ ok: true, text: 'Modifications enregistrées.' });
      setEditRoleTarget(null); loadAll();
    } catch (e) { setEditRoleMsg({ ok: false, text: (e as Error).message }); }
  };

  const handleDelete = async (login: string) => {
    if (!confirm(`Supprimer définitivement « ${login} » ?`)) return;
    try { await apiFetch(`/auth/users/${login}`, { method: 'DELETE' }); loadAll(); }
    catch (e) { alert((e as Error).message); }
  };

  const handleAdd = async () => {
    setAddMsg(null);
    if (!addForm.login.trim() || !addForm.password) { setAddMsg({ ok: false, text: 'Login et mot de passe requis.' }); return; }
    if (!addForm.roles.length)                       { setAddMsg({ ok: false, text: 'Sélectionnez au moins un rôle.' }); return; }
    if (addForm.password !== addForm.confirm)         { setAddMsg({ ok: false, text: 'Les mots de passe ne correspondent pas.' }); return; }
    if (addForm.password.length < 8)                  { setAddMsg({ ok: false, text: 'Minimum 8 caractères.' }); return; }
    try {
      await apiFetch('/auth/users', { method: 'POST', body: { login: addForm.login.trim(), roles: addForm.roles, password: addForm.password } });
      setAddMsg({ ok: true, text: `Utilisateur « ${addForm.login.trim()} » créé.` });
      setAddForm({ login: '', roles: ['nettoyage'], password: '', confirm: '' });
      loadAll();
    } catch (e) { setAddMsg({ ok: false, text: (e as Error).message }); }
  };

  /* ── Client actions ── */
  const openEditClient = (c: ClientUser) => {
    setEditClientId(c.id);
    setEditClientForm({ email: c.email, prenom: c.prenom, nom: c.nom, societe: c.societe, tel: c.tel, actif: c.actif });
    setClientResetId(null); setClientResetPwd('');
    setClientMsg(null);
  };

  const saveEditClient = async () => {
    if (!editClientId) return;
    try {
      await apiFetch(`/auth/clients/${editClientId}`, { method: 'PATCH', body: editClientForm });
      setClientMsg({ ok: true, text: 'Client mis à jour.' });
      setEditClientId(null); loadAll();
    } catch (e) { setClientMsg({ ok: false, text: (e as Error).message }); }
  };

  const handleClientResetPwd = async () => {
    if (!clientResetId) return;
    if (clientResetPwd.length < 8) { setClientMsg({ ok: false, text: 'Minimum 8 caractères.' }); return; }
    try {
      await apiFetch(`/auth/clients/${clientResetId}/password`, { method: 'PUT', body: { new_password: clientResetPwd } });
      setClientMsg({ ok: true, text: 'Mot de passe réinitialisé.' });
      setClientResetId(null); setClientResetPwd('');
    } catch (e) { setClientMsg({ ok: false, text: (e as Error).message }); }
  };

  const handleDeleteClient = async (id: number, email: string) => {
    if (!confirm(`Supprimer définitivement le compte de « ${email} » ?`)) return;
    try {
      await apiFetch(`/auth/clients/${id}`, { method: 'DELETE' });
      setClientMsg({ ok: true, text: `Compte « ${email} » supprimé.` });
      loadAll();
    } catch (e) { setClientMsg({ ok: false, text: (e as Error).message }); }
  };

  const handleAddClient = async () => {
    setClientMsg(null);
    if (!addClientForm.email.trim() || !addClientForm.password) {
      setClientMsg({ ok: false, text: 'Email et mot de passe requis.' }); return;
    }
    if (addClientForm.password !== addClientForm.confirm) {
      setClientMsg({ ok: false, text: 'Les mots de passe ne correspondent pas.' }); return;
    }
    if (addClientForm.password.length < 8) {
      setClientMsg({ ok: false, text: 'Minimum 8 caractères.' }); return;
    }
    try {
      await apiFetch('/auth/clients', { method: 'POST', body: {
        email: addClientForm.email.trim(), prenom: addClientForm.prenom.trim(),
        nom: addClientForm.nom.trim(), societe: addClientForm.societe.trim(),
        tel: addClientForm.tel.trim(), password: addClientForm.password,
      }});
      setClientMsg({ ok: true, text: `Client « ${addClientForm.email.trim()} » créé.` });
      setAddClientForm({ email: '', prenom: '', nom: '', societe: '', tel: '', password: '', confirm: '' });
      loadAll();
    } catch (e) { setClientMsg({ ok: false, text: (e as Error).message }); }
  };

  return (
    <div className="card">
        <div className="card-header"><h3>Gestion des utilisateurs</h3></div>
      <div className="card-body" style={{ padding: '1rem 1.25rem' }}>

        {/* Feedback messages */}
        {(resetMsg || editRoleMsg) && (() => {
          const msg = resetMsg || editRoleMsg!;
          return (
            <div style={{ marginBottom: '.75rem', background: msg.ok ? '#dcfce7' : '#fee2e2', color: msg.ok ? '#15803d' : '#b91c1c', borderRadius: 6, padding: '.5rem .9rem', fontSize: '.83rem', fontWeight: 600 }}>
              {msg.text}
            </div>
          );
        })()}

        {/* ── Tab bar ── */}
        <div style={{ display: 'flex', gap: '.3rem', marginBottom: '1rem', borderBottom: '2px solid #e5e7eb', paddingBottom: '.3rem', flexWrap: 'wrap' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              border: 'none', borderRadius: '6px 6px 0 0', padding: '.35rem .85rem',
              fontSize: '.8rem', fontWeight: tab === t.id ? 700 : 400,
              background: tab === t.id ? '#1a1a1a' : 'transparent',
              color: tab === t.id ? '#fff' : '#6b7280',
              cursor: 'pointer', transition: 'all .15s',
              borderBottom: tab === t.id ? '2px solid #1a1a1a' : '2px solid transparent',
              marginBottom: '-2px', display: 'inline-flex', alignItems: 'center', gap: '.35rem',
            }}>{t.icon}{t.label}
              {t.id !== 'client' && t.id !== 'tous' && (
                <span style={{ marginLeft: '.4rem', background: 'rgba(255,255,255,.25)', borderRadius: 999, padding: '.05rem .35rem', fontSize: '.7rem' }}>
                  {users.filter(u => u.roles.includes(t.id)).length}
                </span>
              )}
              {t.id === 'client' && <span style={{ marginLeft: '.4rem', fontSize: '.7rem', opacity: .7 }}>({clients.length})</span>}
            </button>
          ))}
        </div>

        {loadErr && <p style={{ color: '#ef4444', fontSize: '.83rem' }}>{loadErr}</p>}
        {loading && <p style={{ color: '#6b7280', fontSize: '.83rem' }}>Chargement…</p>}

        {/* ── Clients tab ── */}
        {tab === 'client' && !loading && (
          <div>
            {/* Client feedback */}
            {clientMsg && (
              <div style={{ marginBottom: '.75rem', background: clientMsg.ok ? '#dcfce7' : '#fee2e2', color: clientMsg.ok ? '#15803d' : '#b91c1c', borderRadius: 6, padding: '.5rem .9rem', fontSize: '.83rem', fontWeight: 600 }}>
                {clientMsg.text}
              </div>
            )}

            {/* Search */}
            <div style={{ position: 'relative', marginBottom: '.85rem' }}>
              <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none', lineHeight: 0 }}>
                <Icon.Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Rechercher par email, nom, société…"
                value={clientSearch}
                onChange={e => setClientSearch(e.target.value)}
                style={{ paddingLeft: 28, fontSize: '.82rem' }}
              />
            </div>

            {/* Add client form — always visible */}
            <div style={{ background: '#f9fafb', borderRadius: 8, padding: '.9rem 1rem', border: '1px solid #e5e7eb', marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, fontSize: '.83rem', marginBottom: '.65rem', color: '#374151' }}>Nouveau client</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: '.55rem' }}>
                  {([
                    { label: 'Email *',        key: 'email',    type: 'email'    },
                    { label: 'Prénom',          key: 'prenom',   type: 'text'     },
                    { label: 'Nom',             key: 'nom',      type: 'text'     },
                    { label: 'Société',         key: 'societe',  type: 'text'     },
                    { label: 'Tél',             key: 'tel',      type: 'tel'      },
                    { label: 'Mot de passe *',  key: 'password', type: 'password' },
                    { label: 'Confirmer *',     key: 'confirm',  type: 'password' },
                  ] as { label: string; key: keyof typeof addClientForm; type: string }[]).map(f => (
                    <div key={f.key} className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '.77rem' }}>{f.label}</label>
                      <input
                        className="form-control" type={f.type}
                        value={addClientForm[f.key]}
                        onChange={e => setAddClientForm(p => ({ ...p, [f.key]: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter') handleAddClient(); }}
                      />
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: '.65rem', display: 'flex', gap: '.5rem' }}>
                  <button className="btn btn-primary btn-sm" onClick={handleAddClient}>Créer le client</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => {
                    setAddClientForm({ email: '', prenom: '', nom: '', societe: '', tel: '', password: '', confirm: '' });
                  }}>Effacer</button>
                </div>
              </div>

            {/* Client table */}
            <div style={{ overflowX: 'auto', marginBottom: '1.25rem' }}>
              {filteredClients.length === 0
                ? <p style={{ fontSize: '.83rem', color: '#6b7280' }}>{clients.length === 0 ? 'Aucun compte client enregistré.' : 'Aucun résultat pour cette recherche.'}</p>
                : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={thS}>Email</th>
                        <th style={thS}>Nom</th>
                        <th style={thS}>Société</th>
                        <th style={thS}>Tél</th>
                        <th style={thS}>Statut</th>
                        <th style={thS}>Inscrit le</th>
                        <th style={{ ...thS, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClients.map(c => {
                        if (editClientId === c.id) {
                          return (
                            <tr key={c.id} style={{ background: '#f8fafc' }}>
                              <td colSpan={7} style={{ ...tdS, padding: '.75rem' }}>
                                {/* Edit fields */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))', gap: '.5rem', marginBottom: '.6rem' }}>
                                  {([
                                    { label: 'Email',   key: 'email',   type: 'email' },
                                    { label: 'Prénom',  key: 'prenom',  type: 'text'  },
                                    { label: 'Nom',     key: 'nom',     type: 'text'  },
                                    { label: 'Société', key: 'societe', type: 'text'  },
                                    { label: 'Tél',     key: 'tel',     type: 'tel'   },
                                  ] as { label: string; key: keyof Omit<typeof editClientForm, 'actif'>; type: string }[]).map(f => (
                                    <div key={f.key}>
                                      <label style={{ fontSize: '.7rem', color: '#6b7280', fontWeight: 600, display: 'block', marginBottom: '.15rem' }}>{f.label}</label>
                                      <input
                                        className="form-control" type={f.type}
                                        value={editClientForm[f.key]}
                                        onChange={e => setEditClientForm(p => ({ ...p, [f.key]: e.target.value }))}
                                      />
                                    </div>
                                  ))}
                                  <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '.2rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '.35rem', cursor: 'pointer', fontSize: '.82rem', fontWeight: 600 }}>
                                      <input
                                        type="checkbox"
                                        checked={editClientForm.actif}
                                        onChange={e => setEditClientForm(p => ({ ...p, actif: e.target.checked }))}
                                      />
                                      Compte actif
                                    </label>
                                  </div>
                                </div>
                                {/* Password reset */}
                                {clientResetId === c.id ? (
                                  <div style={{ display: 'flex', gap: '.35rem', alignItems: 'center', marginBottom: '.5rem' }}>
                                    <input
                                      type="password" className="form-control"
                                      placeholder="Nouveau mot de passe (min. 8)"
                                      style={{ width: 210, fontSize: '.77rem' }}
                                      value={clientResetPwd}
                                      onChange={e => setClientResetPwd(e.target.value)}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') handleClientResetPwd();
                                        if (e.key === 'Escape') { setClientResetId(null); setClientResetPwd(''); }
                                      }}
                                    />
                                    <button className="btn btn-primary btn-sm" style={{ fontSize: '.72rem' }} onClick={handleClientResetPwd}>OK</button>
                                    <button className="btn btn-ghost btn-sm" style={{ fontSize: '.72rem' }} onClick={() => { setClientResetId(null); setClientResetPwd(''); }}>Annuler</button>
                                  </div>
                                ) : (
                                  <button
                                    className="btn btn-outline btn-sm"
                                    style={{ fontSize: '.72rem', marginBottom: '.5rem', display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}
                                    onClick={() => setClientResetId(c.id)}
                                  >
                                    <Icon.Key size={12} /> Réinitialiser MDP
                                  </button>
                                )}
                                <div style={{ display: 'flex', gap: '.5rem', marginTop: '.25rem' }}>
                                  <button className="btn btn-primary btn-sm" onClick={saveEditClient}>Enregistrer</button>
                                  <button className="btn btn-ghost btn-sm" onClick={() => { setEditClientId(null); setClientResetId(null); setClientResetPwd(''); }}>Annuler</button>
                                </div>
                              </td>
                            </tr>
                          );
                        }
                        return (
                          <tr key={c.id} style={{ opacity: c.actif ? 1 : 0.55 }}>
                            <td style={tdS}>{c.email}</td>
                            <td style={tdS}>{c.prenom} {c.nom}</td>
                            <td style={tdS}>{c.societe || '—'}</td>
                            <td style={tdS}>{c.tel || '—'}</td>
                            <td style={tdS}>
                              <span style={{ background: c.actif ? '#dcfce7' : '#fee2e2', color: c.actif ? '#16a34a' : '#ef4444', borderRadius: 999, padding: '.1rem .5rem', fontSize: '.72rem', fontWeight: 700 }}>
                                {c.actif ? 'Actif' : 'Inactif'}
                              </span>
                            </td>
                            <td style={tdS}>{new Date(c.cree_le).toLocaleDateString('fr-CH')}</td>
                            <td style={{ ...tdS, textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button style={btnIco()} onClick={() => openEditClient(c)} title="Modifier">
                                <Icon.Edit size={14} />
                              </button>
                              <button style={btnIco({ color: '#ef4444' })} onClick={() => handleDeleteClient(c.id, c.email)} title="Supprimer">
                                <Icon.Trash size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )
              }
            </div>
          </div>
        )}

        {/* ── Staff table ── */}
        {tab !== 'client' && !loading && (
          <div>
            {/* Staff search */}
            <div style={{ position: 'relative', marginBottom: '.85rem' }}>
              <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none', lineHeight: 0 }}>
                <Icon.Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Rechercher par login…"
                value={staffSearch}
                onChange={e => setStaffSearch(e.target.value)}
                style={{ paddingLeft: 28, fontSize: '.82rem' }}
              />
            </div>
          <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
            {filteredStaff.length === 0
              ? <p style={{ fontSize: '.83rem', color: '#6b7280' }}>Aucun utilisateur dans cet espace.</p>
              : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={thS}>Login</th><th style={thS}>Espaces (rôles)</th>
                      <th style={thS}>Statut</th><th style={thS}>Créé le</th><th style={thS}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.map(u => (
                      <tr key={u.id} style={{ opacity: u.actif ? 1 : 0.5 }}>
                        <td style={tdS}>
                          <code style={{ background: '#f3f4f6', padding: '.1rem .38rem', borderRadius: 4, fontSize: '.79rem' }}>{u.login}</code>
                          {u.login === currentLogin && <span style={{ marginLeft: '.4rem', fontSize: '.68rem', color: '#6b7280' }}>(vous)</span>}
                        </td>
                        <td style={tdS}>
                          {editRoleTarget === u.login ? (
                            <div style={{ display: 'flex', gap: '.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                              {ALL_ROLES.map(r => (
                                <label key={r} style={{ display: 'flex', alignItems: 'center', gap: '.25rem', cursor: 'pointer', fontSize: '.8rem', fontWeight: editRoles.includes(r) ? 700 : 400 }}>
                                  <input type="checkbox" checked={editRoles.includes(r)} onChange={() => toggleEditRole(r)} style={{ cursor: 'pointer' }} />
                                  {ROLE_LABEL[r]}
                                </label>
                              ))}
                              {u.login !== currentLogin && (
                                <label style={{ display: 'flex', alignItems: 'center', gap: '.25rem', cursor: 'pointer', fontSize: '.8rem', marginLeft: '.5rem' }}>
                                  <input type="checkbox" checked={editRoleActif} onChange={e => setEditRoleActif(e.target.checked)} style={{ cursor: 'pointer' }} />
                                  Actif
                                </label>
                              )}
                              <button className="btn btn-primary btn-sm" style={{ fontSize: '.72rem', padding: '.18rem .55rem' }} onClick={saveRoles}>OK</button>
                              <button className="btn btn-ghost btn-sm" style={{ fontSize: '.72rem' }} onClick={() => { setEditRoleTarget(null); setEditRoleMsg(null); }}>Annuler</button>
                              {editRoleMsg && <span style={{ color: editRoleMsg.ok ? '#16a34a' : '#ef4444', fontSize: '.72rem' }}>{editRoleMsg.text}</span>}
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '.3rem', alignItems: 'center', flexWrap: 'wrap' }}>
                              {u.roles.map(r => (
                                <span key={r} style={{ background: ROLE_COLOR[r]?.bg ?? '#e5e7eb', color: ROLE_COLOR[r]?.color ?? '#374151', borderRadius: 999, padding: '.1rem .55rem', fontSize: '.72rem', fontWeight: 700 }}>
                                  {ROLE_LABEL[r] ?? r}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td style={tdS}>
                          <span style={{ background: u.actif ? '#dcfce7' : '#fee2e2', color: u.actif ? '#16a34a' : '#ef4444', borderRadius: 999, padding: '.1rem .5rem', fontSize: '.72rem', fontWeight: 700 }}>
                            {u.actif ? 'Actif' : 'Inactif'}
                          </span>
                        </td>
                        <td style={tdS}>{new Date(u.cree_le).toLocaleDateString('fr-CH')}</td>
                        <td style={{ ...tdS, whiteSpace: 'nowrap' }}>
                          {resetTarget === u.login ? (
                            <div style={{ display: 'flex', gap: '.35rem', alignItems: 'center' }}>
                              <input type="password" className="form-control" placeholder="Nouveau MDP (min. 8)" autoFocus
                                style={{ width: 190, fontSize: '.77rem', padding: '.2rem .45rem', height: 'auto' }}
                                value={resetPwd} onChange={e => setResetPwd(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleReset(); if (e.key === 'Escape') { setResetTarget(null); setResetPwd(''); } }} />
                              <button className="btn btn-primary btn-sm" style={{ fontSize: '.72rem', padding: '.18rem .55rem' }} onClick={handleReset}>OK</button>
                              <button className="btn btn-ghost btn-sm" style={{ fontSize: '.72rem' }} onClick={() => { setResetTarget(null); setResetPwd(''); setResetMsg(null); }}>Annuler</button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '.15rem', alignItems: 'center' }}>
                              <button style={btnIco()} onClick={() => { setResetTarget(u.login); setResetPwd(''); setResetMsg(null); }} title="Réinitialiser le mot de passe">
                                <Icon.Key size={14} />
                              </button>
                              <button style={btnIco()} onClick={() => openRoleEdit(u)} title="Modifier les rôles / activer-désactiver">
                                <Icon.Edit size={14} />
                              </button>
                              {u.login !== currentLogin && (
                                <button style={btnIco({ color: '#ef4444' })} onClick={() => handleDelete(u.login)} title="Supprimer">
                                  <Icon.Trash size={14} />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </div>
          </div>
        )}
        {tab !== 'client' && (
          <div style={{ background: '#f9fafb', borderRadius: 8, padding: '1rem 1.1rem', border: '1px solid #e5e7eb' }}>
            <div style={{ fontWeight: 700, fontSize: '.83rem', marginBottom: '.75rem', color: '#374151' }}>Nouvel utilisateur</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '.65rem', alignItems: 'end' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Login</label>
                <input className="form-control" placeholder="ex: jean.dupont" value={addForm.login} onChange={e => setAddForm(p => ({ ...p, login: e.target.value }))} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Espaces (rôles)</label>
                <div style={{ display: 'flex', gap: '.55rem', flexWrap: 'wrap', marginTop: '.25rem' }}>
                  {ALL_ROLES.map(r => (
                    <label key={r} style={{ display: 'flex', alignItems: 'center', gap: '.2rem', cursor: 'pointer', fontSize: '.8rem' }}>
                      <input type="checkbox"
                        checked={addForm.roles.includes(r)}
                        onChange={() => setAddForm(p => ({ ...p, roles: p.roles.includes(r) ? p.roles.filter(x => x !== r) : [...p.roles, r] }))}
                      />
                      {ROLE_LABEL[r]}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Mot de passe</label>
                <input className="form-control" type="password" placeholder="Min. 8 caractères" value={addForm.password} onChange={e => setAddForm(p => ({ ...p, password: e.target.value }))} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Confirmer</label>
                <input className="form-control" type="password" placeholder="Répéter" value={addForm.confirm}
                  onChange={e => setAddForm(p => ({ ...p, confirm: e.target.value }))}
                  onKeyDown={e => { if (e.key === 'Enter') handleAdd(); }} />
              </div>
            </div>
            {addMsg && (
              <p style={{ margin: '.5rem 0 0', fontSize: '.8rem', color: addMsg.ok ? '#16a34a' : '#ef4444', fontWeight: 600 }}>
                {addMsg.text}
              </p>
            )}
            <button className="btn btn-primary btn-sm" style={{ marginTop: '.75rem', fontSize: '.8rem' }} onClick={handleAdd}>
              Créer l&apos;utilisateur
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


