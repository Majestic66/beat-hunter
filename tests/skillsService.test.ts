import { describe, it, expect } from 'vitest';
import { addSkillXPWithReport, allocateSkillXPForRelease } from '../utils/skillsService';
import { SkillType } from '../types';

describe('skillsService', () => {
  it('adds XP and reports level up', () => {
    const artist: any = { id: 'a1', name: 'Tester', skills: [{ type: SkillType.Production, level: 1, experience: 0 }] };
    const res = addSkillXPWithReport(artist, SkillType.Production, 250);
    expect(res.reports.length).toBeGreaterThanOrEqual(1);
    const s = res.artist.skills.find((x: any) => x.type === SkillType.Production);
    expect(s.level).toBeGreaterThan(1);
  });

  it('allocates XP for a release without crashing', () => {
    const artist: any = { id: 'a2', name: 'Rel', skills: [] };
    const release: any = { buzz: 30, revenue: 50000, collaborators: [] };
    const r = allocateSkillXPForRelease(artist, release);
    expect(r.artist).toBeDefined();
  });
});
