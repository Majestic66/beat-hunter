import { Talent, SkillType, Skill } from '../types';

function clamp(v: number, min = 0, max = 100) { return Math.max(min, Math.min(max, v)); }

export type SkillReport = { type: SkillType; oldLevel: number; newLevel: number };

function addXPToSkillWithReport(skill: Skill, xp: number): { skill: Skill; report?: SkillReport } {
  const oldLevel = skill.level || 1;
  const newExpTotal = (skill.experience || 0) + xp;
  let level = skill.level || 1;
  let remainder = newExpTotal;
  while (remainder >= 100 && level < 10) {
    remainder -= 100;
    level += 1;
  }
  const newSkill = { ...skill, level, experience: clamp(remainder, 0, 100) };
  if (level > oldLevel) {
    return { skill: newSkill, report: { type: skill.type, oldLevel, newLevel: level } };
  }
  return { skill: newSkill };
}

// Returns updated artist and a list of skill level-up reports
export function addSkillXPWithReport(artist: Talent, type: SkillType, xp: number): { artist: Talent; reports: SkillReport[] } {
  if (!artist) return { artist, reports: [] } as any;
  const skills = (artist.skills || []).map(s => ({ ...s }));
  const idx = skills.findIndex(s => s.type === type);
  const reports: SkillReport[] = [];
  if (idx >= 0) {
    const r = addXPToSkillWithReport(skills[idx], xp);
    skills[idx] = r.skill;
    if (r.report) reports.push(r.report);
  } else {
    // if skill missing, add it
    const initial = { type, level: 1, experience: clamp(xp, 0, 100) } as Skill;
    skills.push(initial);
    if (initial.level > 1) {
      reports.push({ type, oldLevel: 1, newLevel: initial.level });
    }
  }
  return { artist: { ...artist, skills } as Talent, reports };
}

export function allocateSkillXPForRelease(artist: Talent, release: any): { artist: Talent; reports: SkillReport[] } {
  if (!artist) return { artist, reports: [] } as any;
  const buzz = release.buzz || 10;
  const revenue = release.revenue || 0;
  const productionXP = Math.round(buzz / 3) + Math.round((revenue / 100000) * 2);
  const marketingXP = Math.round(buzz / 4) + Math.round((revenue / 150000) * 2);
  const performanceXP = Math.round(buzz / 5) + (release.collaborators?.length || 0) * 2;

  const res1 = addSkillXPWithReport(artist, SkillType.Production, productionXP);
  const res2 = addSkillXPWithReport(res1.artist, SkillType.Marketing, marketingXP);
  const res3 = addSkillXPWithReport(res2.artist, SkillType.Performance, performanceXP);

  return { artist: res3.artist, reports: [...res1.reports, ...res2.reports, ...res3.reports] };
}

export function allocateSkillXPForEvent(artist: Talent, event: any): { artist: Talent; reports: SkillReport[] } {
  if (!artist) return { artist, reports: [] } as any;
  const xp = event.rewards?.experience || 0;
  let current = artist;
  let totalReports: SkillReport[] = [];
  switch (event.type) {
    case 'Concert': {
      const r1 = addSkillXPWithReport(current, SkillType.Performance, Math.round(xp * 1.2));
      current = r1.artist; totalReports.push(...r1.reports);
      const r2 = addSkillXPWithReport(current, SkillType.Networking, Math.round(xp * 0.5));
      current = r2.artist; totalReports.push(...r2.reports);
      break;
    }
    case 'Festival': {
      const r1 = addSkillXPWithReport(current, SkillType.Performance, Math.round(xp * 1.0));
      current = r1.artist; totalReports.push(...r1.reports);
      const r2 = addSkillXPWithReport(current, SkillType.Marketing, Math.round(xp * 0.6));
      current = r2.artist; totalReports.push(...r2.reports);
      break;
    }
    case 'Collaboration': {
      const r1 = addSkillXPWithReport(current, SkillType.Songwriting, Math.round(xp * 1.0));
      current = r1.artist; totalReports.push(...r1.reports);
      const r2 = addSkillXPWithReport(current, SkillType.Networking, Math.round(xp * 1.0));
      current = r2.artist; totalReports.push(...r2.reports);
      break;
    }
    default: {
      const r = addSkillXPWithReport(current, SkillType.Innovation, Math.round(xp * 0.5));
      current = r.artist; totalReports.push(...r.reports);
    }
  }
  return { artist: current, reports: totalReports };
}

export function allocateSkillXPForMiniGame(artist: Talent, result: any): { artist: Talent; reports: SkillReport[] } {
  if (!artist) return { artist, reports: [] } as any;
  const base = result.experience || 0;
  const perf = result.success ? Math.round(base * 1.2) : Math.round(base * 0.6);
  const r1 = addSkillXPWithReport(artist, SkillType.Performance, perf);
  const r2 = addSkillXPWithReport(r1.artist, SkillType.Production, Math.round(base * 0.4));
  return { artist: r2.artist, reports: [...r1.reports, ...r2.reports] };
}

export default {
  addSkillXPWithReport,
  allocateSkillXPForRelease,
  allocateSkillXPForEvent,
  allocateSkillXPForMiniGame
};
