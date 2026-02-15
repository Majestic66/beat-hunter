import { describe, it, expect } from 'vitest';
import { applyExperience, xpForNextLevel } from '../utils/artistProgression';

describe('artistProgression', () => {
  it('levels up when reaching threshold', () => {
    const artist: any = { id: 'a1', name: 'Test', level: 1, experience: 0, popularity: 10, potential: 10, charisma: 10, skills: [] };
    const xpNeeded = xpForNextLevel(1);
    const updated = applyExperience(artist, xpNeeded + 10);
    expect(updated.level).toBeGreaterThan(1);
    expect(updated.experience).toBeLessThan(xpForNextLevel(updated.level));
  });
});
