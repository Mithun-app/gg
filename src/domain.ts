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
  photoDataUrl?: string;
}

export interface MatchResult {
  report: ItemReport;
  score: number;
  walkingMinutes: number | null;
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

export const zones = ['Library steps', 'Cedar café', 'East gym', 'Science hall', 'Student center', 'West quad', 'Gallery entrance', 'Main stage', 'Food court', 'Info booth'];

const campusPaths: Record<string, Record<string, number>> = {
  'Library steps': { 'West quad': 3, 'Cedar café': 4, 'Science hall': 5, 'Student center': 6 },
  'West quad': { 'Library steps': 3, 'Student center': 5 },
  'Cedar café': { 'Library steps': 4, 'Student center': 4, 'East gym': 8 },
  'Science hall': { 'Library steps': 5, 'Student center': 5 },
  'Student center': { 'Library steps': 6, 'West quad': 5, 'Cedar café': 4, 'Science hall': 5, 'East gym': 7 },
  'East gym': { 'Cedar café': 8, 'Student center': 7 },
};
const eventPaths: Record<string, Record<string, number>> = {
  'Gallery entrance': { 'Main stage': 3, 'Food court': 4, 'Info booth': 2 },
  'Main stage': { 'Gallery entrance': 3, 'Food court': 3 },
  'Food court': { 'Gallery entrance': 4, 'Main stage': 3, 'Info booth': 3 },
  'Info booth': { 'Gallery entrance': 2, 'Food court': 3 },
};

/** Shortest estimated walking time through the selected venue's zone graph. */
export function walkingMinutesBetween(start: string, end: string, venue: Venue): number | null {
  if (start === end) return 0;
  const graph = venue === 'City Arts Week' ? eventPaths : campusPaths;
  const distances = new Map<string, number>([[start, 0]]);
  const visited = new Set<string>();
  while (true) {
    const next = [...distances.entries()].filter(([zone]) => !visited.has(zone)).sort((a, b) => a[1] - b[1])[0];
    if (!next) return null;
    const [zone, minutes] = next;
    if (zone === end) return minutes;
    visited.add(zone);
    for (const [neighbor, time] of Object.entries(graph[zone] ?? {})) {
      const candidate = minutes + time;
      if (candidate < (distances.get(neighbor) ?? Infinity)) distances.set(neighbor, candidate);
    }
  }
}

export function zonesForVenue(venue: string): string[] {
  return venue === 'City Arts Week' ? ['Gallery entrance', 'Main stage', 'Food court', 'Info booth'] : zones.filter((zone) => zone !== 'Main stage' && zone !== 'Food court' && zone !== 'Info booth');
}

const tokens = (value: string): Set<string> => new Set(value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));

/** Match an owner's response against every informative word in their private clue. */
export function matchesPrivateClue(answer: string, clue: string): boolean {
  const ignored = new Set(['a', 'an', 'the', 'is', 'it', 'there', 'on', 'in', 'under', 'of', 'with', 'my', 'this', 'that']);
  const meaningful = (value: string): Set<string> => new Set([...tokens(value)].filter((word) => word.length > 2 && !ignored.has(word)));
  const expected = meaningful(clue);
  const response = meaningful(answer);
  return expected.size > 0 && [...expected].every((word) => response.has(word));
}

/** Deterministic, explainable baseline for pairing lost and found reports. */
export function scorePair(lost: ItemReport, found: ItemReport): MatchResult {
  const reasons: string[] = [];
  const same = (a: string, b: string): boolean => a !== 'Unknown' && a.toLowerCase() === b.toLowerCase();
  const attrs = [lost.category === found.category, same(lost.brand, found.brand), same(lost.color, found.color),
    lost.features.some((x) => found.features.some((y) => tokens(x).has([...tokens(y)][0] ?? '')))].filter(Boolean).length;
  const shared = [...tokens(`${lost.description} ${lost.features.join(' ')}`)].filter((word) => word.length > 3 && tokens(`${found.description} ${found.features.join(' ')}`).has(word));
  const elapsedMinutes = Math.abs(new Date(lost.at).getTime() - new Date(found.at).getTime()) / 60_000;
  const walkingMinutes = walkingMinutesBetween(lost.zone, found.zone, lost.venue);
  const locationPoints = walkingMinutes === null ? -12 : walkingMinutes === 0 ? 12 : Math.max(-8, 8 - walkingMinutes * 2);
  let score = 34 + attrs * 8 + Math.min(shared.length, 4) * 3 + locationPoints + Math.max(0, 12 - elapsedMinutes / 30);
  if (lost.venue !== found.venue) score -= 28;
  score = Math.max(0, Math.min(99, Math.round(score)));
  if (same(lost.brand, found.brand)) reasons.push(`Same brand · ${lost.brand}`);
  if (same(lost.color, found.color)) reasons.push(`Same colour · ${lost.color}`);
  const feature = lost.features.find((x) => found.features.includes(x));
  if (feature) reasons.push(`Micro-detail · ${feature}`);
  if (walkingMinutes === 0) reasons.push(`Same zone · ${lost.zone}`);
  else if (walkingMinutes !== null) reasons.push(`Nearby zone · ${walkingMinutes} min walk`);
  if (elapsedMinutes < 90) reasons.push(`${Math.round(elapsedMinutes)} min apart`);
  return { report: found, score, walkingMinutes, tier: score >= 74 ? 'Strong match' : 'Review', reasons };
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
