import { describe, expect, it } from 'vitest';
import { ItemReport, rankMatches, scorePair, seedReports, makeFixtures } from './domain';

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

  it('creates 40 seeded report records including both venues', () => {
    const reports = [...seedReports, ...makeFixtures()];
    expect(reports).toHaveLength(40);
    expect(new Set(reports.map((report) => report.venue))).toEqual(new Set(['Northstar University', 'City Arts Week']));
  });
});
