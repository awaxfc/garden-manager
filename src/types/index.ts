export type PlantType =
  | 'Shrub'
  | 'Tree'
  | 'Perennial'
  | 'Rose'
  | 'Hydrangea'
  | 'Herb'
  | 'Vegetable'
  | 'Other';

export interface Plant {
  id: string;
  name: string;
  botanicalName?: string;
  commonName?: string;
  type: PlantType | string;
  group?: string;
  deciduousOrEvergreen?: string;
  origin?: string;
  location?: string;
  plantingYear?: number | string;
  plantedDate: string; // ISO date string
  notes?: string;
  photoUrl?: string; // legacy single
  photoUrls?: string[]; // new: multiple photos, first is primary/main
}

export const DEFAULT_PLANT_TYPES: PlantType[] = [
  'Shrub',
  'Tree',
  'Perennial',
  'Rose',
  'Hydrangea',
  'Herb',
  'Vegetable',
  'Other',
];

export const PLANT_EMOJIS: Record<string, string> = {
  Shrub: '🌳',
  Tree: '🌲',
  Perennial: '🌸',
  Rose: '🌹',
  Hydrangea: '🪻',
  Herb: '🌿',
  Vegetable: '🥕',
  Other: '🌿',
};


export const OTHER_LOCATION_VALUE = 'Other (custom)';

export function getPlantDisplayName(plant: { name: string; botanicalName?: string; commonName?: string }): string {
  const bot = plant.botanicalName?.trim();
  const com = plant.commonName?.trim();
  if (bot && com) return `${bot} (${com})`;
  if (com) return com;
  if (bot) return bot;
  return plant.name?.trim() || 'Plant';
}

export function getPlantShortName(plant: { name: string; botanicalName?: string; commonName?: string }): string {
  const com = plant.commonName?.trim();
  const bot = plant.botanicalName?.trim();
  return com || bot || plant.name?.trim() || 'Plant';
}

export function normalizeLocation(loc?: string | null): string | undefined {
  if (!loc || typeof loc !== 'string') return undefined;
  let n = loc.trim();
  // Normalize variations with dash (typo for space): "Front- Garden", "Back - Fence", "Side- South" etc.
  n = n.replace(/\s*-\s*/g, ' ');
  // Collapse multiple spaces
  n = n.replace(/\s+/g, ' ').trim();
  return n || undefined;
}

// Clean, normalized list (prevents dirty values in dropdown)
export const COMMON_LOCATIONS: string[] = [
  'Front Garden',
  'Back Garden',
  'Side North',
  'Side South',
  'Back Fence',
  'Woods',
  'Patio Back',
  'Deck',
  'Mailbox',
  'Pot',
  'Spring Bulbs',
].map(l => normalizeLocation(l)!).filter((v, i, a) => a.indexOf(v) === i);
