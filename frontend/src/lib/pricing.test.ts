import { describe, it, expect } from 'vitest';
import { calcPrix } from './pricing';

// ── Cas de base ──────────────────────────────────────────────

describe('calcPrix — location', () => {
  it('demi-journée matin : 250 CHF', () => {
    const { total } = calcPrix({ creneaux: ['matin'], disposition: 'u', participants: 10, catering: [], supplements: [] });
    expect(total).toBe(250);
  });

  it('journée complète (matin + aprem) : 350 CHF', () => {
    const { total } = calcPrix({ creneaux: ['matin', 'aprem'], disposition: 'u', participants: 10, catering: [], supplements: [] });
    expect(total).toBe(350);
  });

  it('soirée seule : 200 CHF', () => {
    const { total } = calcPrix({ creneaux: ['soiree'], disposition: 'u', participants: 10, catering: [], supplements: [] });
    expect(total).toBe(200);
  });

  it('journée + soirée : 350 + 200 = 550 CHF', () => {
    const { total } = calcPrix({ creneaux: ['matin', 'aprem', 'soiree'], disposition: 'u', participants: 10, catering: [], supplements: [] });
    expect(total).toBe(550);
  });
});

// ── Disposition ──────────────────────────────────────────────

describe('calcPrix — disposition', () => {
  it('disposition cinéma ajoute 40 CHF', () => {
    const { total } = calcPrix({ creneaux: ['matin'], disposition: 'cinema', participants: 10, catering: [], supplements: [] });
    expect(total).toBe(290); // 250 + 40
  });

  it('disposition En U ou classe ne change pas le prix', () => {
    const u      = calcPrix({ creneaux: ['matin'], disposition: 'u',      participants: 10, catering: [], supplements: [] });
    const classe = calcPrix({ creneaux: ['matin'], disposition: 'classe',  participants: 10, catering: [], supplements: [] });
    expect(u.total).toBe(250);
    expect(classe.total).toBe(250);
  });
});

// ── Catering ─────────────────────────────────────────────────

describe('calcPrix — catering', () => {
  it("café d'accueil (5 CHF/pers) pour 10 participants = 50 CHF", () => {
    const { total } = calcPrix(
      { creneaux: ['matin'], disposition: 'u', participants: 10, catering: ['cafe_accueil'], supplements: [] },
      { cafe_accueil: 5 }
    );
    expect(total).toBe(300); // 250 + 50
  });

  it('deux options catering distinctes sont cumulées', () => {
    const { total } = calcPrix(
      { creneaux: ['matin'], disposition: 'u', participants: 10, catering: ['cafe_accueil', 'pause_cafe'], supplements: [] },
      { cafe_accueil: 5, pause_cafe: 8 }
    );
    expect(total).toBe(250 + 50 + 80); // 380
  });
});

// ── Profils tarifaires ───────────────────────────────────────

describe('calcPrix — profils tarifaires', () => {
  it('remise 20% sur location (demi-journée 250 → -50 = 200 CHF)', () => {
    const profil = { id: 1, nom: 'Avantage CCIJ', remise_pct: 20 };
    const { total, remiseLigne } = calcPrix(
      { creneaux: ['matin'], disposition: 'u', participants: 10, catering: [], supplements: [] },
      {},
      profil
    );
    expect(remiseLigne).toBeDefined();
    expect(remiseLigne!.prix).toBe(-50);
    expect(total).toBe(200);
  });

  it('tarif fixe journée à 200 CHF remplace le tarif standard (350 CHF)', () => {
    const profil = { id: 2, nom: 'Partenaire', remise_pct: 0, tarif_location_journee: 200 };
    const { total } = calcPrix(
      { creneaux: ['matin', 'aprem'], disposition: 'u', participants: 10, catering: [], supplements: [] },
      {},
      profil
    );
    expect(total).toBe(200);
  });

  it("la remise % ne s'applique pas quand un tarif fixe est défini", () => {
    const profil = { id: 3, nom: 'Mixte', remise_pct: 50, tarif_location_journee: 300 };
    const { total, remiseLigne } = calcPrix(
      { creneaux: ['matin', 'aprem'], disposition: 'u', participants: 10, catering: [], supplements: [] },
      {},
      profil
    );
    expect(remiseLigne).toBeUndefined();
    expect(total).toBe(300); // tarif fixe, pas de remise %
  });
});
