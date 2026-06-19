'use client';
import { useState, useEffect } from 'react';
import { apiFetch } from './api';

export interface SiteConfig {
  nom: string;
  nom_long: string;
  adresse1: string;
  adresse2: string;
  tel: string;
  email: string;
  site: string;
  tva_num: string;
  banque: string;
  iban: string;
  bic: string;
}

const DEFAULTS: SiteConfig = {
  nom:       'CJ',
  nom_long:  'Chambre de Commerce et d\'Industrie du Jura',
  adresse1:  'Rue de l\'Avenir 23',
  adresse2:  '2800 Delémont, Suisse',
  tel:       '+41 32 421 45 45',
  email:     'ccjura@cj.ch',
  site:      'www.cj.ch',
  tva_num:   'CHE-XXX.XXX.XXX TVA',
  banque:    'Banque Cantonale du Jura',
  iban:      'CH__ ____ ____ ____ ____ _',
  bic:       'BCJUCH22',
};

// Cache module-level pour éviter de re-fetcher à chaque mount
let _cache: SiteConfig | null = null;
let _promise: Promise<SiteConfig> | null = null;

function fetchConfig(): Promise<SiteConfig> {
  if (_cache) return Promise.resolve(_cache);
  if (_promise) return _promise;
  _promise = apiFetch<Record<string, string>>('/config')
    .then(cfg => {
      const result: SiteConfig = { ...DEFAULTS };
      for (const k of Object.keys(DEFAULTS) as (keyof SiteConfig)[]) {
        if (cfg[k]) result[k] = cfg[k];
      }
      _cache = result;
      return result;
    })
    .catch(() => DEFAULTS);
  return _promise;
}

export function useConfig(): SiteConfig {
  const [cfg, setCfg] = useState<SiteConfig>(_cache ?? DEFAULTS);
  useEffect(() => {
    if (!_cache) fetchConfig().then(setCfg);
  }, []);
  return cfg;
}
