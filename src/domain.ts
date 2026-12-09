export type ReportKind = 'lost' | 'found';
export type ReportStatus = 'reported' | 'matched' | 'verifying' | 'approved' | 'handed-over' | 'closed';
export type Venue = 'Northstar University' | 'City Arts Week';

export interface ItemReport {
  id: string;
  kind: ReportKind;
  category: string;
  title: string;
  brand: string;
  color: string;
  features: string[];
  zone: string;
  venue: Venue;
  at: string;
  description: string;
  status: ReportStatus;
  initials: string;
  privateClue?: string;
  image: string;
}

export interface MatchResult {
  report: ItemReport;
  score: number;
  tier: 'Strong match' | 'Review';
  reasons: string[];
}

export interface AgentEvent {
  id: string;
  agent: string;
  action: string;
  summary: string;
  confidence: number;
  time: string;
}

const now = new Date();
const ago = (minutes: number): string => new Date(now.getTime() - minutes * 60_000).toISOString();

export const seedReports: ItemReport[] = [
  { id: 'LF-2041', kind: 'lost', category: 'Bottle', title: 'Insulated bottle', brand: 'Hydro Flask', color: 'Sage green', features: ['crescent scratch', 'yellow daisy sticker'], zone: 'Library steps', venue: 'Northstar University', at: ago(58), description: 'My green bottle with a dent near the base.', status: 'matched', initials: 'AM', privateClue: 'small moon engraving under the lid', image: '🥤' },
  { id: 'LF-2042', kind: 'found', category: 'Bottle', title: 'Green insulated bottle', brand: 'Hydro Flask', color: 'Sage green', features: ['crescent scratch', 'yellow daisy sticker'], zone: 'Library steps', venue: 'Northstar University', at: ago(33), description: 'Sage bottle, daisy sticker on the side. Found by the library steps.', status: 'matched', initials: 'JS', image: '🥤' },
  { id: 'LF-2037', kind: 'found', category: 'Bottle', title: 'Matte black bottle', brand: 'Klean Kanteen', color: 'Black', features: ['orange loop', 'no visible sticker'], zone: 'East gym', venue: 'Northstar University', at: ago(110), description: 'Black bottle with an orange carrying loop.', status: 'reported', initials: 'RK', image: '🧴' },
  { id: 'LF-2034', kind: 'lost', category: 'Bottle', title: 'Black water bottle', brand: 'Unknown', color: 'Black', features: ['silver band', 'tiny star sticker'], zone: 'Science hall', venue: 'Northstar University', at: ago(192), description: 'Black bottle, silver band around the middle.', status: 'reported', initials: 'NP', image: '🧴' },
  { id: 'LF-2029', kind: 'found', category: 'Electronics', title: 'Wireless earbuds case', brand: 'Apple', color: 'White', features: ['blue silicone cover', 'small nick on hinge'], zone: 'Cedar café', venue: 'Northstar University', at: ago(255), description: 'White earbuds case in a blue cover, handed to the desk.', status: 'verifying', initials: 'TL', image: '🎧' },
  { id: 'LF-2018', kind: 'found', category: 'Accessories', title: 'Canvas tote bag', brand: 'Unknown', color: 'Natural', features: ['red thread repair', 'book inside'], zone: 'Gallery entrance', venue: 'City Arts Week', at: ago(365), description: 'Canvas tote with a stitched repair near the handle.', status: 'reported', initials: 'MG', image: '👜' },
  { id: 'LF-1972', kind: 'found', category: 'Accessories', title: 'Silver keyring', brand: 'Unknown', color: 'Silver', features: ['three keys', 'blue enamel leaf'], zone: 'West quad', venue: 'Northstar University', at: ago(28 * 1440), description: 'Keys found beside the west quad path.', status: 'reported', initials: 'DS', image: '🔑' },
  { id: 'LF-2022', kind: 'lost', category: 'Electronics', title: 'USB-C charger', brand: 'Anker', color: 'White', features: ['small crack by prongs'], zone: 'Student center', venue: 'Northstar University', at: ago(410), description: 'White 30W charger, slightly cracked near the plug.', status: 'reported', initials: 'KC', image: '🔌' },
  { id: 'LF-2023', kind: 'found', category: 'Electronics', title: 'White USB-C charger', brand: 'Anker', color: 'White', features: ['small crack by prongs'], zone: 'Student center', venue: 'Northstar University', at: ago(385), description: 'Compact white charger found near the student center.', status: 'reported', initials: 'DS', image: '🔌' },
];

export const zones = ['Library steps', 'Cedar café', 'East gym', 'Science hall', 'Student center', 'West quad', 'Gallery entrance'];

const tokens = (value: string): Set<string> => new Set(value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));

/** Deterministic, explainable baseline for pairing lost and found reports. */
export function scorePair(lost: ItemReport, found: ItemReport): MatchResult {
  const reasons: string[] = [];
  const same = (a: string, b: string): boolean => a !== 'Unknown' && a.toLowerCase() === b.toLowerCase();
  const attrs = [lost.category === found.category, same(lost.brand, found.brand), same(lost.color, found.color),
    lost.features.some((x) => found.features.some((y) => tokens(x).has([...tokens(y)][0] ?? '')))].filter(Boolean).length;
  const shared = [...tokens(`${lost.description} ${lost.features.join(' ')}`)].filter((word) => word.length > 3 && tokens(`${found.description} ${found.features.join(' ')}`).has(word));
  const elapsedMinutes = Math.abs(new Date(lost.at).getTime() - new Date(found.at).getTime()) / 60_000;
  const sameZone = lost.zone === found.zone;
  let score = 34 + attrs * 8 + Math.min(shared.length, 4) * 3 + (sameZone ? 12 : 4) + Math.max(0, 12 - elapsedMinutes / 30);
  if (lost.venue !== found.venue) score -= 28;
  score = Math.max(0, Math.min(99, Math.round(score)));
  if (same(lost.brand, found.brand)) reasons.push(`Same brand · ${lost.brand}`);
  if (same(lost.color, found.color)) reasons.push(`Same colour · ${lost.color}`);
  const feature = lost.features.find((x) => found.features.includes(x));
  if (feature) reasons.push(`Micro-detail · ${feature}`);
  if (sameZone) reasons.push(`Same zone · ${lost.zone}`);
  if (elapsedMinutes < 90) reasons.push(`${Math.round(elapsedMinutes)} min apart`);
  return { report: found, score, tier: score >= 74 ? 'Strong match' : 'Review', reasons };
}

export function rankMatches(lost: ItemReport, reports: ItemReport[]): MatchResult[] {
  return reports.filter((item) => item.kind === 'found' && item.id !== lost.id)
    .map((item) => scorePair(lost, item)).filter((match) => match.score >= 48)
    .sort((a, b) => b.score - a.score);
}

export function makeFixtures(): ItemReport[] {
  const categories = ['Bottle', 'Electronics', 'Books', 'Accessories', 'Clothing'];
  return Array.from({ length: 31 }, (_, index) => ({
    id: `LF-${1900 + index}`, kind: index % 3 === 0 ? 'lost' : 'found', category: categories[index % categories.length],
    title: `${categories[index % categories.length]} report`, brand: 'Unknown', color: ['Black', 'Blue', 'Silver', 'Green'][index % 4],
    features: [index % 2 ? 'small scratch' : 'fabric tag'], zone: zones[index % zones.length],
    venue: index % 7 === 0 ? 'City Arts Week' : 'Northstar University', at: ago(index * 67),
    description: 'Seeded demo report with private details held back from public view.',
    status: index === 3 ? 'reported' : 'closed', initials: 'LF', image: ['🎒', '📘', '🧢', '📱'][index % 4],
  }));
}
