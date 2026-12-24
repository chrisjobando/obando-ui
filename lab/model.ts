export const scenes = [
  { value: 'components', label: 'Components' },
  { value: 'deck', label: 'MC Deck Builder' },
  { value: 'draft', label: 'PokeDrafter' },
  { value: 'comics', label: 'Comic Desk' },
  { value: 'updates', label: 'Update Hub' }
] as const;
export type SceneId = typeof scenes[number]['value'];
export type Side = 'A' | 'B';
export type Theme = 'light' | 'dark';
export const motionModes = [
  { value: 'fixed', label: 'Fixed' },
  { value: 'deep', label: 'Deep parallax' },
  { value: 'natural', label: 'Natural' },
  { value: 'illuminate', label: 'Hover illumination' }
] as const;
export type MotionMode = typeof motionModes[number]['value'];
export const currentInteractions = [
  { value: 'refined', label: 'Refined Hybrid' },
  { value: 'subtle', label: 'Subtle tactile' },
  { value: 'hybrid', label: 'Hybrid' }
] as const;
export const interactionModes = [
  ...currentInteractions,
  { value: 'original', label: 'Original' },
  { value: 'offset', label: 'Offset' },
  { value: 'edge', label: 'Bottom edge' },
  { value: 'keycap', label: 'Keycap' },
  { value: 'magnetic', label: 'Magnetic press' },
  { value: 'mixed', label: 'Shadow + tint' },
  { value: 'soft', label: 'Soft shadow' },
  { value: 'tint', label: 'Tint only' },
  { value: 'ring', label: 'Accent ring' }
] as const;
export type InteractionMode = typeof interactionModes[number]['value'];
const DEFAULT_SPEED = 20;
export type Config = {
  background: 'none' | 'dots' | 'mesh' | 'open' | 'clusters';
  surfaceDots: number;
  accent: 'violet' | 'blue' | 'green' | 'amber';
  secondary: 'outlined' | 'text';
  density: 'comfortable' | 'compact';
  motion: MotionMode;
  interaction: InteractionMode;
  speed: number;
};
export const refinedHybrid = {
  background: 'mesh', surfaceDots: 2, accent: 'violet', secondary: 'text',
  density: 'comfortable', motion: 'deep', speed: 25, interaction: 'refined'
} as const satisfies Config;
export type Favorite = { id: string; name: string; scene: SceneId; theme: Theme; config: Config };
export const LAB_VERSION = 4;
export type SavedLab = { version: typeof LAB_VERSION; scene: SceneId; theme: Theme; configs: Record<Side, Config>; favorites: Favorite[] };
export const STORAGE_KEY = 'obando-ui.design-lab.v1';
export const sides: Side[] = ['A', 'B'];
export const backgrounds = [
  { value: 'none', label: 'None' }, { value: 'dots', label: 'Dot field' },
  { value: 'mesh', label: 'Fine honeycomb' }, { value: 'open', label: 'Open honeycomb' },
  { value: 'clusters', label: 'Honeycomb clusters' }
];
export const accents = [
  { value: 'violet', label: 'Violet' }, { value: 'blue', label: 'Blue' },
  { value: 'green', label: 'Green' }, { value: 'amber', label: 'Amber' }
];
export const secondaries = [{ value: 'outlined', label: 'Outlined' }, { value: 'text', label: 'Text only' }];
export const densities = [{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }];
export function compareConfigs(config: Omit<Config, 'motion'>): Record<Side, Config> {
  return {
    A: { ...config, motion: 'fixed' },
    B: { ...config, motion: 'deep' }
  };
}
export function defaults(): Record<Side, Config> {
  return {
    A: { ...refinedHybrid },
    B: { ...refinedHybrid, interaction: 'subtle' }
  };
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function oneOf(value: unknown, options: readonly string[]): boolean {
  return typeof value === 'string' && options.includes(value);
}
export function isConfig(value: unknown): value is Config {
  return record(value) && !('theme' in value)
    && typeof value.speed === 'number' && Number.isInteger(value.speed) && value.speed >= 0 && value.speed <= 100
    && oneOf(value.background, backgrounds.map(item => item.value))
    && typeof value.surfaceDots === 'number' && Number.isInteger(value.surfaceDots) && value.surfaceDots >= 0 && value.surfaceDots <= 4
    && oneOf(value.accent, accents.map(item => item.value))
    && oneOf(value.secondary, ['outlined', 'text'])
    && oneOf(value.density, ['comfortable', 'compact'])
    && oneOf(value.motion, motionModes.map(item => item.value))
    && oneOf(value.interaction, interactionModes.map(item => item.value));
}
function legacyMotion(mode: unknown, version: 1 | 2): MotionMode | 'feedback' | null {
  if (version === 1) return typeof mode === 'boolean' ? 'natural' : null;
  switch (mode) {
    case 'pointer':
    case 'static': return 'natural';
    case 'scroll': return 'deep';
    case 'illuminate':
    case 'feedback': return mode;
    default: return null;
  }
}
function normalizeConfig(value: unknown, version: 1 | 2 | 3 | 4, theme: unknown): { theme: Theme; config: Config } | null {
  const paneTheme = version === 1 || version === 2;
  if (!record(value) || (!paneTheme && 'theme' in value)) return null;
  const savedTheme = paneTheme ? value.theme : theme;
  if (savedTheme !== 'light' && savedTheme !== 'dark') return null;

  const savedMotion = paneTheme ? legacyMotion(value.motion, version) : value.motion;
  const legacyFeedback = version !== LAB_VERSION && savedMotion === 'feedback';
  const motion = legacyFeedback ? 'natural' : savedMotion;
  const interaction = version === LAB_VERSION ? value.interaction : legacyFeedback ? 'ring' : 'original';
  const speed = paneTheme ? DEFAULT_SPEED : value.speed;
  const { background, surfaceDots, accent, secondary, density } = value;
  const config = { background, surfaceDots, accent, secondary, density, motion, interaction, speed };
  return isConfig(config) ? { theme: savedTheme, config } : null;
}
export function isScene(value: unknown): value is SceneId {
  return oneOf(value, scenes.map(item => item.value));
}
export function parseSaved(value: unknown): SavedLab | null {
  if (!record(value) || (value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== LAB_VERSION)
    || !isScene(value.scene) || !record(value.configs)
    || !Array.isArray(value.favorites)
    || value.favorites.length > 100) return null;
  const A = normalizeConfig(value.configs.A, value.version, value.theme);
  const B = normalizeConfig(value.configs.B, value.version, value.theme);
  if (!A || !B) return null;
  const ids = new Set<string>();
  const names = new Set<string>();
  const favorites: Favorite[] = [];
  for (const item of value.favorites) {
    if (!record(item) || typeof item.id !== 'string' || !item.id || item.id.length > 120 || ids.has(item.id)
      || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 60
      || names.has(item.name.trim().toLocaleLowerCase()) || !isScene(item.scene)) return null;
    const saved = normalizeConfig(item.config, value.version, item.theme);
    if (!saved) return null;
    ids.add(item.id);
    names.add(item.name.trim().toLocaleLowerCase());
    favorites.push({ id: item.id, name: item.name.trim(), scene: item.scene, ...saved });
  }
  return {
    version: LAB_VERSION, scene: value.scene, theme: A.theme,
    configs: { A: A.config, B: B.config }, favorites
  };
}
export function summary({ theme, config }: Favorite): string {
  const mode = motionModes.find(item => item.value === config.motion)?.label;
  const interaction = interactionModes.find(item => item.value === config.interaction)?.label;
  const speed = config.motion === 'deep' ? ` ${config.speed}%` : '';
  return `${theme} · ${config.background} · ${config.accent} · ${config.surfaceDots}% surface dots · ${config.secondary} · ${config.density} · ${mode}${speed} · ${interaction}`;
}
export const cards = [
  { name: 'For Justice!', aspect: 'Justice', kind: 'Event', cost: 2, owned: 3 },
  { name: 'The Power of Justice', aspect: 'Justice', kind: 'Resource', cost: 0, owned: 2 },
  { name: 'Energy', aspect: 'Basic', kind: 'Resource', cost: 0, owned: 1 },
  { name: 'Genius', aspect: 'Basic', kind: 'Resource', cost: 0, owned: 1 },
  { name: 'Strength', aspect: 'Basic', kind: 'Resource', cost: 0, owned: 1 },
  { name: 'Mockingbird', aspect: 'Basic', kind: 'Ally', cost: 3, owned: 1 },
  { name: 'Combat Training', aspect: 'Aggression', kind: 'Upgrade', cost: 2, owned: 2 }
] as const;
export const species = [
  { name: 'Bulbasaur', type: 'Grass / Poison', hp: 45, attack: 49, speed: 45 },
  { name: 'Charmander', type: 'Fire', hp: 39, attack: 52, speed: 65 },
  { name: 'Squirtle', type: 'Water', hp: 44, attack: 48, speed: 43 },
  { name: 'Pikachu', type: 'Electric', hp: 35, attack: 55, speed: 90 },
  { name: 'Eevee', type: 'Normal', hp: 55, attack: 55, speed: 55 },
  { name: 'Oddish', type: 'Grass / Poison', hp: 45, attack: 50, speed: 30 },
  { name: 'Growlithe', type: 'Fire', hp: 55, attack: 70, speed: 60 },
  { name: 'Psyduck', type: 'Water', hp: 50, attack: 52, speed: 55 },
  { name: 'Abra', type: 'Psychic', hp: 25, attack: 20, speed: 90 },
  { name: 'Geodude', type: 'Rock / Ground', hp: 40, attack: 80, speed: 20 },
  { name: 'Gastly', type: 'Ghost / Poison', hp: 30, attack: 35, speed: 80 },
  { name: 'Dratini', type: 'Dragon', hp: 41, attack: 64, speed: 50 }
] as const;
export const initialComics = [
  { id: 'orbit', title: 'The Last Orbit', publisher: 'Northstar Press', issues: 12, unread: 4, gaps: '#7', initials: 'LO', year: '2026' },
  { id: 'paper', title: 'Paper City', publisher: 'Field Notes Comics', issues: 8, unread: 8, gaps: 'None', initials: 'PC', year: '2025' },
  { id: 'signal', title: 'Signal / Noise', publisher: 'Northstar Press', issues: 6, unread: 0, gaps: '#3–4', initials: 'SN', year: '2026' },
  { id: 'night', title: 'Night Orchard', publisher: 'Small Hours', issues: 5, unread: 2, gaps: 'None', initials: 'NO', year: '2024' }
];
export const initialUpdates = [
  { id: 'canvas', name: 'Canvas Studio', from: '2.8.1', to: '2.9.0', note: 'Improved export reliability', source: 'Verified package', manual: false },
  { id: 'notes', name: 'Field Notes', from: '1.4.2', to: '1.5.0', note: 'New keyboard shortcuts', source: 'Verified package', manual: false },
  { id: 'archive', name: 'Archive Utility', from: '4.1.0', to: '4.2.0', note: 'Publisher review required', source: 'Manual review', manual: true }
] as const;
