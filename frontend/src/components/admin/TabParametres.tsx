'use client';
import { useState, useEffect, useCallback } from 'react';
import { type CateringOption, DEFAULT_CATERING_OPTIONS } from '@/lib/data';
import { apiFetch } from '@/lib/api';
import { useAdmin } from '../../app/admin/_context';
import { SectionUtilisateurs } from './SectionUtilisateurs';
import { Icon } from '@/lib/icons';

export function TabParametres() {
  const {
    config, cfgForm, setCfgForm, cfgSaved, saveConfig, saveTypesEvt,
    typesEvt, setTypesEvt, newTypeEvt, setNewTypeEvt,
    editingTypeIdx, setEditingTypeIdx, editingTypeVal, setEditingTypeVal,
    newCateringOpt, setNewCateringOpt, editingCatIdx, setEditingCatIdx,
    editingCatVal, setEditingCatVal,
  } = useAdmin();

  type CfgKey = keyof typeof cfgForm;

  /* ── Rabais permanents clients ── */
  interface ClientRabais { id: string; nom: string; prenom: string; societe: string; email: string; rabais_pct: number; }
  const [clients, setClients]         = useState<ClientRabais[]>([]);
  const [rabaisEdit, setRabaisEdit]   = useState<Record<string, string>>({});
  const [rabaisMsg, setRabaisMsg]     = useState<Record<string, { ok: boolean; text: string }>>({});
  const [rabaisSearch, setRabaisSearch] = useState('');

  const loadClients = useCallback(async () => {
    try { const data = await apiFetch<ClientRabais[]>('/clients'); setClients(Array.isArray(data) ? data : []); }
    catch { /* ignore */ }
  }, []);
  useEffect(() => { loadClients(); }, [loadClients]);

  const saveRabaisClient = async (id: string) => {
    const raw = (rabaisEdit[id] ?? '').replace(',', '.');
    const pct = parseFloat(raw);
    if (isNaN(pct) || pct < 0 || pct >= 100) {
      setRabaisMsg(m => ({ ...m, [id]: { ok: false, text: 'Valeur invalide (0–99)' } })); return;
    }
    try {
      await apiFetch(`/clients/${id}`, { method: 'PATCH', body: { rabais_pct: pct } });
      setClients(cs => cs.map(c => c.id === id ? { ...c, rabais_pct: pct } : c));
      setRabaisEdit(e => { const n = { ...e }; delete n[id]; return n; });
      setRabaisMsg(m => ({ ...m, [id]: { ok: true, text: 'Enregistré' } }));
      setTimeout(() => setRabaisMsg(m => { const n = { ...m }; delete n[id]; return n; }), 2500);
    } catch (err) {
      setRabaisMsg(m => ({ ...m, [id]: { ok: false, text: (err as Error).message } }));
    }
  };

  const filteredClients = clients.filter(c => {
    const q = rabaisSearch.toLowerCase();
    return !q || c.email.toLowerCase().includes(q) || c.nom.toLowerCase().includes(q)
      || (c.societe || '').toLowerCase().includes(q);
  });

  const thR: React.CSSProperties = { padding: '.4rem .7rem', textAlign: 'left', fontWeight: 700, fontSize: '.75rem', color: '#374151', background: '#f9fafb', borderBottom: '2px solid #e5e7eb', whiteSpace: 'nowrap' };
  const tdR: React.CSSProperties = { padding: '.45rem .7rem', fontSize: '.8rem', borderBottom: '1px solid #f3f4f6', verticalAlign: 'middle' };

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '.45rem' }}><Icon.Settings size={15} /> Paramètres CJ</h2>
        <p style={{ margin: '.18rem 0 0', fontSize: '.82rem', color: '#6b7280' }}>Coordonnées institutionnelles, bancaires et fiscales affichées sur les factures</p>
      </div>
      <div style={{ display: 'grid', gap: '1.25rem' }}>
        {/* Identité */}
        <div className="card">
          <div className="card-header"><h3>Identité de l&apos;organisation</h3></div>
          <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {([['nom', 'Nom court'], ['nom_long', 'Nom complet'], ['adresse1', 'Adresse ligne 1'], ['adresse2', 'Adresse ligne 2'], ['tel', 'Téléphone'], ['email', 'Email'], ['site', 'Site web'], ['tva_num', 'N° TVA']] as [CfgKey, string][]).map(([k, l]) => (
              <div key={k} className="form-group" style={{ margin: 0 }}>
                <label className="form-label">{l}</label>
                <input className="form-control" type={k === 'email' ? 'email' : 'text'} value={(cfgForm[k] as string) ?? ''} onChange={e => setCfgForm(f => ({ ...f, [k]: e.target.value }))} />
              </div>
            ))}
          </div>
        </div>
        {/* Bancaire */}
        <div className="card">
          <div className="card-header"><h3>Coordonnées bancaires</h3></div>
          <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {([['banque', 'Banque'], ['iban', 'IBAN'], ['bic', 'BIC / SWIFT']] as [CfgKey, string][]).map(([k, l]) => (
              <div key={k} className="form-group" style={{ margin: 0 }}>
                <label className="form-label">{l}</label>
                <input className="form-control" type="text" value={(cfgForm[k] as string) ?? ''} onChange={e => setCfgForm(f => ({ ...f, [k]: e.target.value }))} />
              </div>
            ))}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Délai de paiement (jours)</label>
              <input className="form-control" type="number" min={1} max={120} value={cfgForm.delai_paiement ?? ''} onChange={e => setCfgForm(f => ({ ...f, delai_paiement: Number(e.target.value) }))} />
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '.65rem', alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={saveConfig}>Enregistrer</button>
          {cfgSaved && <span style={{ color: '#16a34a', fontSize: '.83rem' }}>Enregistré — prise en compte immédiate sur les prochaines factures.</span>}
        </div>
        {/* Types de réservation */}
        <div className="card">
          <div className="card-header"><h3>Types de réservation</h3></div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.35rem', marginBottom: '.75rem' }}>
              {typesEvt.map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.55rem', background: '#f9fafb', borderRadius: 6, padding: '.38rem .7rem', border: '1px solid #e5e7eb' }}>
                  {editingTypeIdx === i
                    ? <input autoFocus className="form-control" style={{ flex: 1, fontSize: '.83rem', padding: '.15rem .4rem', height: 'auto' }} value={editingTypeVal}
                      onChange={e => setEditingTypeVal(e.target.value)}
                      onBlur={() => { if (editingTypeVal.trim()) setTypesEvt(p => p.map((x, j) => j === i ? editingTypeVal.trim() : x)); setEditingTypeIdx(null); }}
                      onKeyDown={e => { if (e.key === 'Enter') { if (editingTypeVal.trim()) setTypesEvt(p => p.map((x, j) => j === i ? editingTypeVal.trim() : x)); setEditingTypeIdx(null); } if (e.key === 'Escape') setEditingTypeIdx(null); }} />
                    : <span style={{ flex: 1, fontSize: '.83rem', cursor: 'text' }} onDoubleClick={() => { setEditingTypeIdx(i); setEditingTypeVal(t); }} title="Double-clic pour modifier">{t}</span>
                  }
                  {editingTypeIdx !== i && <button style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '.75rem', padding: '0 .1rem' }} title="Modifier" onClick={() => { setEditingTypeIdx(i); setEditingTypeVal(t); }}>Éditer</button>}
                  <button style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '.8rem' }} onClick={() => setTypesEvt(prev => prev.filter((_, j) => j !== i))}>×</button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '.5rem' }}>
              <input className="form-control" placeholder="Nouveau type…" style={{ maxWidth: 270, fontSize: '.83rem' }} value={newTypeEvt} onChange={e => setNewTypeEvt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && newTypeEvt.trim()) { setTypesEvt(p => [...p, newTypeEvt.trim()]); setNewTypeEvt(''); } }} />
              <button className="btn btn-outline btn-sm" style={{ fontSize: '.8rem' }} onClick={() => { if (newTypeEvt.trim()) { setTypesEvt(p => [...p, newTypeEvt.trim()]); setNewTypeEvt(''); } }}>+ Ajouter</button>
              <button className="btn btn-primary btn-sm" style={{ fontSize: '.8rem' }} onClick={saveTypesEvt}>Enregistrer</button>
            </div>
          </div>
        </div>
        {/* Options de restauration */}
        <div className="card">
          <div className="card-header"><h3>Options de restauration</h3></div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.45rem', marginBottom: '.75rem' }}>
              {(Array.isArray(cfgForm.catering_options) && cfgForm.catering_options.length
                ? cfgForm.catering_options
                : DEFAULT_CATERING_OPTIONS
              ).map((o, i) => (
                <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: '.55rem', background: '#f9fafb', borderRadius: 6, padding: '.38rem .7rem', border: '1px solid #e5e7eb' }}>
                  {editingCatIdx === i ? (
                    <>
                      <input className="form-control" autoFocus value={editingCatVal.icon} onChange={e => setEditingCatVal(p => ({ ...p, icon: e.target.value }))} style={{ width: '2.5rem', textAlign: 'center', fontSize: '1.1rem', padding: '.15rem .2rem', height: 'auto' }} />
                      <input className="form-control" value={editingCatVal.label} onChange={e => setEditingCatVal(p => ({ ...p, label: e.target.value }))} style={{ flex: 1, fontSize: '.83rem', padding: '.15rem .4rem', height: 'auto' }} placeholder="Libellé" />
                      <input className="form-control" type="number" min={0} value={editingCatVal.price} onChange={e => setEditingCatVal(p => ({ ...p, price: e.target.value }))} style={{ width: '80px', fontSize: '.83rem', padding: '.15rem .4rem', height: 'auto' }} placeholder="Prix" />
                      <button className="btn btn-primary btn-sm" style={{ fontSize: '.75rem', padding: '.2rem .5rem' }} onClick={() => {
                        if (!editingCatVal.label.trim()) return;
                        setCfgForm(f => ({ ...f, catering_options: (f.catering_options ?? DEFAULT_CATERING_OPTIONS).map((x, j) => j === i ? { ...x, icon: editingCatVal.icon, label: editingCatVal.label.trim(), price: Number(editingCatVal.price) || 0 } : x) }));
                        setEditingCatIdx(null);
                      }}>OK</button>
                      <button style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '.8rem' }} onClick={() => setEditingCatIdx(null)}>×</button>
                    </>
                  ) : (
                    <>
                      <span style={{ fontSize: '1.1rem', minWidth: '1.4rem', textAlign: 'center' }}>{o.icon}</span>
                      <span style={{ flex: 1, fontSize: '.83rem', fontWeight: 500 }}>{o.label}</span>
                      <span style={{ fontSize: '.78rem', color: '#6b7280', whiteSpace: 'nowrap' }}>{o.price} CHF/pers.</span>
                      {/* Brochure upload/remove */}
                      {o.brochure_data ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '.25rem' }}>
                          <span style={{ fontSize: '.7rem', color: '#16a34a', fontWeight: 700 }}>📎 PDF</span>
                          <button style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '.72rem' }} title="Supprimer la brochure"
                            onClick={() => setCfgForm(f => ({ ...f, catering_options: (f.catering_options ?? DEFAULT_CATERING_OPTIONS).map((x, j) => j === i ? { ...x, brochure_name: null, brochure_data: null } : x) }))}>✕</button>
                        </span>
                      ) : (
                        <label title="Ajouter une brochure PDF" style={{ cursor: 'pointer', fontSize: '.72rem', color: '#6b7280', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          📎 PDF
                          <input type="file" accept="application/pdf" style={{ display: 'none' }} onChange={e => {
                            const file = e.target.files?.[0]; if (!file) return;
                            const reader = new FileReader();
                            reader.onload = ev => {
                              const data = ev.target?.result as string;
                              setCfgForm(f => ({ ...f, catering_options: (f.catering_options ?? DEFAULT_CATERING_OPTIONS).map((x, j) => j === i ? { ...x, brochure_name: file.name, brochure_data: data } : x) }));
                            };
                            reader.readAsDataURL(file);
                            e.target.value = '';
                          }} />
                        </label>
                      )}
                      <button style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '.75rem', padding: '0 .1rem' }} title="Modifier"
                        onClick={() => { setEditingCatIdx(i); setEditingCatVal({ icon: o.icon ?? '🍽️', label: o.label, price: String(o.price) }); }}>Éditer</button>
                      <button style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '.8rem', lineHeight: 1 }}
                        onClick={() => setCfgForm(f => ({ ...f, catering_options: (f.catering_options ?? DEFAULT_CATERING_OPTIONS).filter((_, j) => j !== i) }))}>×</button>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2.5rem 1fr 90px auto', gap: '.45rem', alignItems: 'center' }}>
              <input className="form-control" value={newCateringOpt.icon} onChange={e => setNewCateringOpt(p => ({ ...p, icon: e.target.value }))} placeholder="🍽️" style={{ textAlign: 'center', fontSize: '1.1rem', padding: '.3rem .2rem' }} />
              <input className="form-control" value={newCateringOpt.label} onChange={e => setNewCateringOpt(p => ({ ...p, label: e.target.value }))} placeholder="Libellé de l'option…" style={{ fontSize: '.83rem' }} />
              <input className="form-control" type="number" min={0} value={newCateringOpt.price} onChange={e => setNewCateringOpt(p => ({ ...p, price: e.target.value }))} placeholder="Prix" style={{ fontSize: '.83rem' }} />
              <button className="btn btn-outline btn-sm" style={{ fontSize: '.8rem', whiteSpace: 'nowrap' }} onClick={() => {
                if (!newCateringOpt.label.trim()) return;
                const newOpt: CateringOption = { id: `opt-${Date.now()}`, icon: newCateringOpt.icon || '🍽️', label: newCateringOpt.label.trim(), price: Number(newCateringOpt.price) || 0, brochure_name: null, brochure_data: null };
                setCfgForm(f => ({ ...f, catering_options: [...(Array.isArray(f.catering_options) && f.catering_options.length ? f.catering_options : DEFAULT_CATERING_OPTIONS), newOpt] }));
                setNewCateringOpt({ icon: '🍽️', label: '', price: '' });
              }}>+ Ajouter</button>
            </div>
            <div style={{ marginTop: '.75rem', display: 'flex', gap: '.5rem', alignItems: 'center' }}>
              <button className="btn btn-primary btn-sm" onClick={saveConfig}>Enregistrer</button>
              {cfgSaved && <span style={{ color: '#16a34a', fontSize: '.8rem' }}>Enregistré</span>}
            </div>
          </div>
        </div>
      </div>

      {/* ── Rabais permanents par client ── */}
      <div className="card" style={{ marginTop: '1.25rem' }}>
        <div className="card-header"><h3><Icon.Tag size={14} style={{ verticalAlign: '-2px', marginRight: '.4rem' }} />Rabais permanents clients</h3></div>
        <div className="card-body" style={{ padding: '1rem 1.25rem' }}>
          <p style={{ fontSize: '.82rem', color: '#6b7280', margin: '0 0 .85rem' }}>
            Le rabais permanent est appliqué automatiquement sur toutes les nouvelles réservations du client.
            Il peut être surchargé au cas par cas dans le détail de chaque réservation.
          </p>
          <div style={{ position: 'relative', marginBottom: '.85rem', maxWidth: 320 }}>
            <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none', lineHeight: 0 }}>
              <Icon.Search size={14} />
            </span>
            <input
              className="form-control"
              placeholder="Rechercher par nom, email, société…"
              value={rabaisSearch}
              onChange={e => setRabaisSearch(e.target.value)}
              style={{ paddingLeft: 28, fontSize: '.82rem' }}
            />
          </div>
          {filteredClients.length === 0
            ? <p style={{ fontSize: '.82rem', color: '#6b7280' }}>{clients.length === 0 ? 'Aucun client enregistré.' : 'Aucun résultat.'}</p>
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={thR}>Société / Nom</th>
                      <th style={thR}>Email</th>
                      <th style={{ ...thR, width: 160 }}>Rabais permanent</th>
                      <th style={{ ...thR, width: 90 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClients.map(c => {
                      const editing = c.id in rabaisEdit;
                      const val = editing ? rabaisEdit[c.id] : String(c.rabais_pct ?? 0);
                      const msg = rabaisMsg[c.id];
                      return (
                        <tr key={c.id}>
                          <td style={tdR}>
                            <div style={{ fontWeight: 600 }}>{c.societe || `${c.prenom} ${c.nom}`}</div>
                            {c.societe && <div style={{ fontSize: '.73rem', color: '#6b7280' }}>{c.prenom} {c.nom}</div>}
                          </td>
                          <td style={{ ...tdR, color: '#6b7280' }}>{c.email}</td>
                          <td style={tdR}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                              <input
                                type="number" min="0" max="99" step="0.5"
                                className="form-control"
                                style={{ width: 72, fontSize: '.82rem', padding: '.25rem .4rem', height: 'auto' }}
                                value={val}
                                onChange={e => setRabaisEdit(ed => ({ ...ed, [c.id]: e.target.value }))}
                                onKeyDown={e => { if (e.key === 'Enter') saveRabaisClient(c.id); }}
                              />
                              <span style={{ fontSize: '.82rem' }}>%</span>
                            </div>
                            {msg && <div style={{ fontSize: '.72rem', color: msg.ok ? '#16a34a' : '#ef4444', fontWeight: 600, marginTop: '.15rem' }}>{msg.text}</div>}
                          </td>
                          <td style={{ ...tdR, textAlign: 'right' }}>
                            {editing && (
                              <button
                                className="btn btn-primary btn-sm"
                                style={{ fontSize: '.75rem', padding: '.2rem .55rem' }}
                                onClick={() => saveRabaisClient(c.id)}
                              >
                                Enregistrer
                              </button>
                            )}
                            {!editing && c.rabais_pct > 0 && (
                              <span style={{ background: '#dcfce7', color: '#15803d', borderRadius: 999, padding: '.1rem .5rem', fontSize: '.72rem', fontWeight: 700 }}>
                                {c.rabais_pct} %
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          }
        </div>
      </div>

      {/* Gestion des utilisateurs staff */}
      <SectionUtilisateurs />

      {/* Profils tarifaires */}
      <SectionProfils />
    </div>
  );
}

/* ── Section Profils tarifaires ───────────────────────────────────── */
interface Profil { id?: number; nom: string; description: string; remise_pct: number; tarif_location_demi: string; tarif_location_journee: string; tarif_location_soiree: string; actif: boolean; }
const PROFIL_EMPTY: Profil = { nom: '', description: '', remise_pct: 0, tarif_location_demi: '', tarif_location_journee: '', tarif_location_soiree: '', actif: true };

function SectionProfils() {
  const [profils, setProfils] = useState<Profil[]>([]);
  const [form, setForm] = useState<Profil>(PROFIL_EMPTY);
  const [editId, setEditId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try { const d = await apiFetch<Profil[]>('/profils/all'); setProfils(Array.isArray(d) ? d : []); } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!form.nom.trim()) return setMsg('Le nom est requis.');
    setLoading(true);
    try {
      const body = {
        nom: form.nom.trim(), description: form.description || null,
        remise_pct: parseFloat(String(form.remise_pct)) || 0,
        tarif_location_demi:    form.tarif_location_demi    ? parseFloat(form.tarif_location_demi)    : null,
        tarif_location_journee: form.tarif_location_journee ? parseFloat(form.tarif_location_journee) : null,
        tarif_location_soiree:  form.tarif_location_soiree  ? parseFloat(form.tarif_location_soiree)  : null,
        actif: form.actif,
      };
      if (editId) await apiFetch(`/profils/${editId}`, { method: 'PUT', body });
      else await apiFetch('/profils', { method: 'POST', body });
      setMsg(editId ? 'Profil modifié.' : 'Profil créé.');
      setForm(PROFIL_EMPTY); setEditId(null); load();
    } catch (e: unknown) {
      setMsg((e as { message?: string }).message ?? 'Erreur');
    } finally { setLoading(false); }
  }

  async function del(id: number) {
    if (!confirm('Supprimer ce profil ?')) return;
    try { await apiFetch(`/profils/${id}`, { method: 'DELETE' }); load(); } catch {}
  }

  function startEdit(p: Profil) {
    setEditId(p.id!);
    setForm({
      nom: p.nom, description: p.description ?? '', remise_pct: p.remise_pct ?? 0,
      tarif_location_demi: p.tarif_location_demi ? String(p.tarif_location_demi) : '',
      tarif_location_journee: p.tarif_location_journee ? String(p.tarif_location_journee) : '',
      tarif_location_soiree: p.tarif_location_soiree ? String(p.tarif_location_soiree) : '',
      actif: p.actif,
    });
    setMsg('');
  }

  const F = (k: keyof Profil, v: string | number | boolean) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div style={{ marginTop: '2.5rem', padding: '1.5rem', background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb' }}>
      <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 1.2rem', display: 'flex', alignItems: 'center', gap: '.45rem' }}>
        <Icon.Star size={14} /> Profils tarifaires
        <span style={{ fontWeight: 400, fontSize: '.78rem', color: 'var(--text-muted)', marginLeft: '.3rem' }}>
          Tarifs préférentiels ou remises pour certains clients
        </span>
      </h3>

      {/* Formulaire */}
      <div style={{ background: '#f8fafc', borderRadius: 8, padding: '1rem 1.2rem', marginBottom: '1.2rem', border: '1px solid #e2e8f0' }}>
        <div style={{ fontWeight: 700, fontSize: '.85rem', marginBottom: '.7rem', color: '#374151' }}>
          {editId ? 'Modifier le profil' : 'Nouveau profil'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.7rem' }}>
          <div className="form-group">
            <label className="form-label">Nom <span className="req">*</span></label>
            <input className="form-control" value={form.nom} onChange={e => F('nom', e.target.value)} placeholder="Ex: Avantage CCIJ" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-control" value={form.description} onChange={e => F('description', e.target.value)} placeholder="Brève description…" />
          </div>
          <div className="form-group">
            <label className="form-label">Remise % sur location</label>
            <input type="number" className="form-control" value={form.remise_pct} min={0} max={100} step={1}
              onChange={e => F('remise_pct', e.target.value)} placeholder="Ex: 20"
              title="Appliqué si aucun tarif fixe n'est défini" />
            <div className="form-hint">Appliqué si aucun tarif fixe ci-dessous</div>
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '.5rem', paddingTop: '1.5rem' }}>
            <input type="checkbox" id="profil-actif" checked={form.actif} onChange={e => F('actif', e.target.checked)} style={{ width: 16, height: 16 }} />
            <label htmlFor="profil-actif" style={{ cursor: 'pointer', fontSize: '.85rem' }}>Profil actif (visible au booking)</label>
          </div>
        </div>
        <div style={{ marginTop: '.5rem', fontWeight: 600, fontSize: '.8rem', color: '#6b7280', marginBottom: '.3rem' }}>
          Tarifs fixes (optionnel — remplacent les tarifs standard)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '.7rem' }}>
          {[
            { k: 'tarif_location_demi'    as const, label: 'Demi-journée (CHF)' },
            { k: 'tarif_location_journee' as const, label: 'Journée (CHF)' },
            { k: 'tarif_location_soiree'  as const, label: 'Soirée (CHF)' },
          ].map(({ k, label }) => (
            <div className="form-group" key={k}>
              <label className="form-label">{label}</label>
              <input type="number" className="form-control" value={form[k]} min={0} step={10}
                onChange={e => F(k, e.target.value)} placeholder="Standard" />
            </div>
          ))}
        </div>
        {msg && <div style={{ marginTop: '.6rem', fontSize: '.82rem', color: msg.includes('créé') || msg.includes('modifié') ? '#16a34a' : '#dc2626', fontWeight: 600 }}>{msg}</div>}
        <div style={{ marginTop: '.8rem', display: 'flex', gap: '.5rem' }}>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={loading}>{loading ? '…' : (editId ? 'Enregistrer' : 'Créer le profil')}</button>
          {editId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditId(null); setForm(PROFIL_EMPTY); setMsg(''); }}>Annuler</button>}
        </div>
      </div>

      {/* Liste */}
      {profils.length === 0
        ? <div style={{ color: 'var(--text-muted)', fontSize: '.85rem', padding: '.5rem 0' }}>Aucun profil configuré.</div>
        : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.83rem' }}>
            <thead>
              <tr style={{ background: '#f1f5f9', borderBottom: '1.5px solid #e2e8f0' }}>
                {['Nom', 'Description', 'Remise %', 'Demi-J', 'Journée', 'Soirée', 'Actif', ''].map(h => (
                  <th key={h} style={{ padding: '.45rem .65rem', fontWeight: 700, textAlign: 'left', color: '#374151' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {profils.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '.45rem .65rem', fontWeight: 600 }}>{p.nom}</td>
                  <td style={{ padding: '.45rem .65rem', color: '#6b7280', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.description ?? '—'}</td>
                  <td style={{ padding: '.45rem .65rem' }}>{p.remise_pct > 0 ? `${p.remise_pct}%` : '—'}</td>
                  <td style={{ padding: '.45rem .65rem' }}>{p.tarif_location_demi ?? '—'}</td>
                  <td style={{ padding: '.45rem .65rem' }}>{p.tarif_location_journee ?? '—'}</td>
                  <td style={{ padding: '.45rem .65rem' }}>{p.tarif_location_soiree ?? '—'}</td>
                  <td style={{ padding: '.45rem .65rem' }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: p.actif ? '#22c55e' : '#d1d5db' }} />
                  </td>
                  <td style={{ padding: '.45rem .65rem', whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(p)} style={{ marginRight: '.3rem' }}>Éditer</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => del(p.id!)} style={{ color: '#dc2626' }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      }
    </div>
  );
}
