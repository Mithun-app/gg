import { describe, expect, it } from 'vitest';
import { ItemReport, matchesPrivateClue, rankMatches, scorePair, seedReports, makeFixtures, walkingMinutesBetween } from './domain';

describe('deterministic matching', () => {
  it('ranks a micro-feature match above a visually similar unrelated item', () => {
    const lost = seedReports[0];
    const results = rankMatches(lost, seedReports);
    expect(results[0]?.report.id).toBe('LF-2042');
    expect(results[0]?.reasons).toContain('Micro-detail · crescent scratch');
    expect(results[0]?.score).toBeGreaterThanOrEqual(74);
  });

  it('penalizes cross-venue candidates', () => {
    const lost = seedReports[0];
    const found: ItemReport = { ...seedReports[1], venue: 'City Arts Week' };
    expect(scorePair(lost, found).score).toBeLessThan(scorePair(lost, seedReports[1]).score);
  });

  it('requires the actual private clue words and rejects broad keyword guesses', () => {
    expect(matchesPrivateClue('small moon engraving under lid', seedReports[0].privateClue ?? '')).toBe(true);
    expect(matchesPrivateClue('moonlight scratch', seedReports[0].privateClue ?? '')).toBe(false);
    expect(matchesPrivateClue('silver mark', seedReports[0].privateClue ?? '')).toBe(false);
  });

  it('creates 40 seeded report records including both venues', () => {
    const reports = [...seedReports, ...makeFixtures()];
    expect(reports).toHaveLength(40);
    expect(new Set(reports.map((report) => report.venue))).toEqual(new Set(['Northstar University', 'City Arts Week']));
  });
});


describe('venue walking graph', () => {
  it('uses the shortest campus walking path to score nearby zones', () => {
    expect(walkingMinutesBetween('Library steps', 'West quad', 'Northstar University')).toBe(3);
    expect(walkingMinutesBetween('Library steps', 'East gym', 'Northstar University')).toBe(12);
  });

  it('keeps separate venue graphs isolated', () => {
    expect(walkingMinutesBetween('Library steps', 'Gallery entrance', 'Northstar University')).toBeNull();
    expect(walkingMinutesBetween('Gallery entrance', 'Main stage', 'City Arts Week')).toBe(3);
  });
});
