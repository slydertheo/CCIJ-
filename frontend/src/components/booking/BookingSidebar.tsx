'use client';
import { formatMoney } from '@/lib/data';
import { useBooking } from './BookingContext';
import { useConfig } from '@/lib/useConfig';
import { Icon } from '@/lib/icons';

export function BookingSidebar() {
  const { prixTotal, prixLignes, slots } = useBooking();
  const cfg = useConfig();

  return (
    <aside className="booking-aside">
      <div className="card">
        <div className="card-header"><span><Icon.CreditCard size={14} /></span><h3>Tarification estimée</h3></div>
        <div className="card-body">
          {slots.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '.88rem' }}>Sélectionnez un créneau pour voir le tarif.</p>
          ) : (
            <>
              {prixLignes.map((l, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '.35rem 0', borderBottom: '1px solid var(--border)', fontSize: '.85rem' }}>
                  <span>{l.lib}</span><span style={{ fontWeight: 600 }}>{formatMoney(l.prix)}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '.6rem 0 0', fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary)' }}>
                <span>Total estimé HT</span><span>{formatMoney(prixTotal)}</span>
              </div>
              <p style={{ fontSize: '.73rem', color: 'var(--text-muted)', marginTop: '.5rem' }}>Tarif indicatif, hors TVA. La facture définitive sera transmise après validation.</p>
            </>
          )}
        </div>
      </div>

      <div className="card mt-3">
        <div className="card-header"><h3>Infos pratiques</h3></div>
        <div className="card-body" style={{ fontSize: '.86rem', lineHeight: 1.7 }}>
          <p><strong>Adresse</strong><br />{cfg.adresse1}<br />{cfg.adresse2}</p>
          <p><strong>Horaires d&apos;accueil</strong><br />Lu–Ve : 7h30 – 22h00</p>
          <p><strong>Accès</strong><br />Parking privé gratuit sur place</p>
          <p><strong>Contact</strong><br /><a href={`tel:${cfg.tel.replace(/\s/g,'')}`}>{cfg.tel}</a><br /><a href={`mailto:${cfg.email}`}>{cfg.email}</a></p>
        </div>
      </div>
    </aside>
  );
}
