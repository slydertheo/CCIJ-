// Barrel re-export — tous les imports depuis '@/lib/data' continuent de fonctionner.
// Pour les nouveaux imports, preferer les modules specifiques :
//   @/lib/types      -> interfaces & types
//   @/lib/constants  -> CRENEAUX, TARIFS, MOIS_FR...
//   @/lib/api        -> apiFetch
//   @/lib/pricing    -> calcPrix, computeOccupations
//   @/lib/utils      -> formatDate, formatMoney, genId

export * from './types';
export * from './constants';
export * from './api';
export * from './pricing';
export * from './utils';
