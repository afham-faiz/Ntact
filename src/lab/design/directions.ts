/**
 * Design directions for the board at /lab/design. Development only.
 *
 * Every direction keeps the brand's navy #14213D, gold #ECB424 and white, and
 * follows the rules in docs/DESIGN_RESEARCH.md section 6: no frosted glass on
 * static surfaces, no coloured light blobs, three corner radii, whole-pixel type
 * steps, gold for one thing per screen, the drawn hand as the hero.
 * They differ in type, surface, layout and how the hand is drawn.
 */

export const NAVY = '#14213D';
export const GOLD = '#ECB424';

export interface Palette {
  ground: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  soft: string;
  rule: string;
  /** A solid area of the brand colour, and the text on it. */
  block: string;
  onBlock: string;
  onBlockSoft: string;
  accent: string;
  /** The camera picture. */
  camera: string;
}

export type HandStyle = 'line' | 'solid' | 'soft' | 'diagram';

export interface Direction {
  id: string;
  name: string;
  /** One sentence: what it feels like. */
  idea: string;
  why: string;
  risk: string;
  fonts: { display: string; text: string; mono: string; label: string; licence: string };
  /** Google Fonts families to load for the board only. The chosen pairing would be self-hosted. */
  google: string[];
  display: { weight: number; tracking: string; size: number; leading: number };
  radius: [number, number, number];
  hero: 'split' | 'block' | 'poster';
  containers: 'solid' | 'rules' | 'shadow';
  numbers: 'mono' | 'text';
  hand: HandStyle;
  slide: 'dark' | 'light';
  light: Palette;
  dark: Palette;
}

const LIGHT: Palette = {
  ground: '#F3F5F8',
  surface: '#FFFFFF',
  surfaceAlt: '#E9EDF3',
  ink: NAVY,
  soft: '#4A5670',
  rule: 'rgba(20, 33, 61, 0.13)',
  block: NAVY,
  onBlock: '#FFFFFF',
  onBlockSoft: '#B7C1D4',
  accent: GOLD,
  camera: '#0B1222',
};

const DARK: Palette = {
  ground: '#0A1120',
  surface: '#111B30',
  surfaceAlt: '#18243D',
  ink: '#EEF1F6',
  soft: '#A3AEC4',
  rule: 'rgba(255, 255, 255, 0.11)',
  block: '#1A2846',
  onBlock: '#FFFFFF',
  onBlockSoft: '#AEB9CE',
  accent: GOLD,
  camera: '#05080F',
};

export const DIRECTIONS: Direction[] = [
  {
    id: 'baseline',
    name: 'A. Current, done properly',
    idea: 'Today’s app with the AI tells taken out: same font, solid white cards instead of glass, no light blobs, a real type scale.',
    why: 'The smallest step. Shows how much of the “vibe coded” feeling comes from the glass and blobs alone.',
    risk: 'Manrope is a popular generated-site face; the look stays familiar rather than distinctive.',
    fonts: { display: '"Manrope Variable", sans-serif', text: '"Manrope Variable", sans-serif', mono: '"Manrope Variable", sans-serif', label: 'Manrope throughout', licence: 'SIL OFL 1.1, already bundled' },
    google: [],
    display: { weight: 700, tracking: '-0.03em', size: 60, leading: 1.05 },
    radius: [6, 12, 999],
    hero: 'split',
    containers: 'solid',
    numbers: 'text',
    hand: 'line',
    slide: 'light',
    light: LIGHT,
    dark: DARK,
  },
  {
    id: 'instrument',
    name: 'B. Instrument',
    idea: 'An honest measuring instrument: engineered type, figures in a mono face, a solid navy band, ruled columns instead of cards.',
    why: 'Benchmarks from the research: Halide and Flighty (Apple Design Award winners for dense, calm data). Suits “estimates that say how they were seen”.',
    risk: 'IBM Plex is strongly linked with IBM. Can feel technical rather than caring on the patient side.',
    fonts: { display: '"IBM Plex Sans", sans-serif', text: '"IBM Plex Sans", sans-serif', mono: '"IBM Plex Mono", monospace', label: 'IBM Plex Sans + IBM Plex Mono', licence: 'SIL OFL 1.1 (Reserved Font Name “Plex”)' },
    google: ['IBM+Plex+Sans:wght@400;500;600;700', 'IBM+Plex+Mono:wght@400;500;600'],
    display: { weight: 600, tracking: '-0.02em', size: 56, leading: 1.06 },
    radius: [2, 4, 999],
    hero: 'block',
    containers: 'rules',
    numbers: 'mono',
    hand: 'diagram',
    slide: 'dark',
    light: { ...LIGHT, ground: '#FFFFFF', surface: '#F5F7FA' },
    dark: DARK,
  },
  {
    id: 'journal',
    name: 'C. Clinical journal',
    idea: 'A refined, upright serif for headlines over a calm grotesk; generous columns; solid navy sections for the key moments.',
    why: 'The “workhorse grotesk plus one face with character” pattern of Oura, Function and Levels. Reads as considered and medical.',
    risk: 'A flat editorial serif look was rejected before; this one relies on navy blocks and the hand for depth. No italics, to avoid the 2026 “AI beige” tell.',
    fonts: { display: '"Newsreader", serif', text: '"Hanken Grotesk", sans-serif', mono: '"Hanken Grotesk", sans-serif', label: 'Newsreader + Hanken Grotesk', licence: 'SIL OFL 1.1 (both)' },
    google: ['Newsreader:opsz,wght@6..72,400..700', 'Hanken+Grotesk:wght@400..700'],
    display: { weight: 500, tracking: '-0.015em', size: 70, leading: 1.02 },
    radius: [2, 8, 999],
    hero: 'split',
    containers: 'rules',
    numbers: 'text',
    hand: 'solid',
    slide: 'light',
    light: { ...LIGHT, ground: '#FFFFFF', surface: '#F4F6F9' },
    dark: DARK,
  },
  {
    id: 'care',
    name: 'D. Care and clarity',
    idea: 'Warm and accessible: a typeface designed for low-vision readers, larger text, softer corners, a cool grey ground.',
    why: 'The Apple health winners (Headspace, Gentler Streak) won on warmth and kindness. Atkinson Hyperlegible is the strongest accessibility story in the research.',
    risk: 'Friendly can tip into “consumer wellness app” and feel less serious to clinicians.',
    fonts: { display: '"Literata", serif', text: '"Atkinson Hyperlegible Next", sans-serif', mono: '"Atkinson Hyperlegible Mono", monospace', label: 'Literata + Atkinson Hyperlegible Next + Mono', licence: 'SIL OFL 1.1 (use the OFL builds)' },
    google: ['Literata:opsz,wght@7..72,400..700', 'Atkinson+Hyperlegible+Next:wght@400..700', 'Atkinson+Hyperlegible+Mono:wght@400..600'],
    display: { weight: 600, tracking: '-0.02em', size: 58, leading: 1.08 },
    radius: [10, 18, 999],
    hero: 'split',
    containers: 'solid',
    numbers: 'mono',
    hand: 'soft',
    slide: 'light',
    light: { ...LIGHT, ground: '#EDF1F5' },
    dark: DARK,
  },
  {
    id: 'stage',
    name: 'E. Navy stage',
    idea: 'Keynote-like: solid navy as the stage for the big moments, crisp white content on top, gold for the one thing to look at.',
    why: 'Award winners use two colours and a neutral, carried all the way through (Lusion, Lando Norris). Solid navy gives depth without glass.',
    risk: 'The all-navy version was rejected; this keeps navy solid (never translucent) and keeps the patient app mostly white.',
    fonts: { display: '"Geist", sans-serif', text: '"Geist", sans-serif', mono: '"Geist Mono", monospace', label: 'Geist + Geist Mono', licence: 'SIL OFL 1.1' },
    google: ['Geist:wght@400..700', 'Geist+Mono:wght@400..600'],
    display: { weight: 600, tracking: '-0.04em', size: 64, leading: 1.0 },
    radius: [8, 14, 999],
    hero: 'block',
    containers: 'solid',
    numbers: 'mono',
    hand: 'solid',
    slide: 'dark',
    light: LIGHT,
    dark: DARK,
  },
  {
    id: 'swiss',
    name: 'F. Swiss grid',
    idea: 'Poster typography on a strict grid: very large headline and numerals, square corners, rules, gold used once as a solid block.',
    why: 'The award winners’ “one idea carried all the way through”, done with type instead of 3D. Very confident; nothing about it looks templated.',
    risk: 'Loud. Square corners and huge type can feel cold for patients at home.',
    fonts: { display: '"Instrument Sans", sans-serif', text: '"Instrument Sans", sans-serif', mono: '"Geist Mono", monospace', label: 'Instrument Sans + Geist Mono', licence: 'SIL OFL 1.1 (both)' },
    google: ['Instrument+Sans:wdth,wght@75..100,400..700', 'Geist+Mono:wght@400..600'],
    display: { weight: 600, tracking: '-0.045em', size: 92, leading: 0.94 },
    radius: [0, 0, 999],
    hero: 'poster',
    containers: 'rules',
    numbers: 'mono',
    hand: 'diagram',
    slide: 'light',
    light: { ...LIGHT, ground: '#FFFFFF', surface: '#F3F5F8' },
    dark: DARK,
  },
  {
    id: 'soft',
    name: 'G. Premium product',
    idea: 'A polished consumer-health product: matched serif and sans, generous rounded panels with one soft shadow, the hand large and shaded.',
    why: 'The Oura and Hinge Health register: calm, expensive, trustworthy. Source Serif and Sans are a matched family with tabular figures.',
    risk: 'Closest to the generic “rounded card with shadow” look if overdone; needs restraint.',
    fonts: { display: '"Source Serif 4 Variable", serif', text: '"Source Sans 3 Variable", sans-serif', mono: '"Source Sans 3 Variable", sans-serif', label: 'Source Serif 4 + Source Sans 3', licence: 'SIL OFL 1.1 (Reserved Font Name “Source”), already installed' },
    google: [],
    display: { weight: 600, tracking: '-0.02em', size: 62, leading: 1.04 },
    radius: [12, 22, 999],
    hero: 'split',
    containers: 'shadow',
    numbers: 'text',
    hand: 'soft',
    slide: 'dark',
    light: { ...LIGHT, ground: '#EEF2F7' },
    dark: DARK,
  },
];

export const HAND_STYLES: { id: HandStyle; name: string; note: string }[] = [
  { id: 'line', name: '1. Line (today)', note: 'White fill, navy outline, in the style of the existing illustration.' },
  { id: 'solid', name: '2. Solid', note: 'A filled navy silhouette with light joint creases. Bold and graphic; reads at small sizes.' },
  { id: 'soft', name: '3. Soft tone', note: 'A shaded grey-blue hand with a fine outline. Closest to a real hand without claiming to be one.' },
  { id: 'diagram', name: '4. Joint diagram', note: 'Bones and joints, like a clinical figure. Shows exactly where it bends; least like a hand.' },
];
