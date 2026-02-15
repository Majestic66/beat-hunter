import { Talent, SkillType, Skill } from '../types';

function clamp(v: number, min = 0, max = 100) { return Math.max(min, Math.min(max, v)); }

function addXPToSkill(skill: Skill, xp: number) {
  const newExp = (skill.experience || 0) + xp;
  let level = skill.level || 1;
  let remainder = newExp;
  while (remainder >= 100 && level < 10) {
    remainder -= 100;
    level += 1;
  }
  return { ...skill, level, experience: clamp(remainder, 0, 100) };
}

export function addSkillXP(artist: Talent, type: SkillType, xp: number): Talent {
  if (!artist) return artist;
  const skills = (artist.skills || []).map(s => ({ ...s }));
  const idx = skills.findIndex(s => s.type === type);
  if (idx >= 0) {
    skills[idx] = addXPToSkill(skills[idx], xp);
  } else {
    // if skill missing, add it
    skills.push({ type, level: 1, experience: clamp(xp, 0, 100) });
  }
  return { ...artist, skills } as Talent;
}

export function allocateSkillXPForRelease(artist: Talent, release: any): Talent {
  if (!artist) return artist;
  // Use buzz/reputation/revenue to split XP
  const buzz = release.buzz || 10;
  const revenue = release.revenue || 0;
  const productionXP = Math.round(buzz / 3) + Math.round((revenue / 100000) * 2);
  const marketingXP = Math.round(buzz / 4) + Math.round((revenue / 150000) * 2);
  const performanceXP = Math.round(buzz / 5) + (release.collaborators?.length || 0) * 2;

  let updated = addSkillXP(artist, SkillType.Production, productionXP);
  updated = addSkillXP(updated, SkillType.Marketing, marketingXP);
  updated = addSkillXP(updated, SkillType.Performance, performanceXP);
  return updated;
}

export function allocateSkillXPForEvent(artist: Talent, event: any): Talent {
  if (!artist) return artist;
  const xp = event.rewards?.experience || 0;
  switch (event.type) {
    case 'Concert':
      artist = addSkillXP(artist, SkillType.Performance, Math.round(xp * 1.2));
      artist = addSkillXP(artist, SkillType.Networking, Math.round(xp * 0.5));
      break;
    case 'Festival':
      artist = addSkillXP(artist, SkillType.Performance, Math.round(xp * 1.0));
      artist = addSkillXP(artist, SkillType.Marketing, Math.round(xp * 0.6));
      break;
    case 'Collaboration':
      artist = addSkillXP(artist, SkillType.Songwriting, Math.round(xp * 1.0));
      artist = addSkillXP(artist, SkillType.Networking, Math.round(xp * 1.0));
      break;
    default:
      artist = addSkillXP(artist, SkillType.Innovation, Math.round(xp * 0.5));
  }
  return artist;
}

export function allocateSkillXPForMiniGame(artist: Talent, result: any): Talent {
  if (!artist) return artist;
  const base = result.experience || 0;
  const perf = result.success ? Math.round(base * 1.2) : Math.round(base * 0.6);
  let updated = addSkillXP(artist, SkillType.Performance, perf);
  updated = addSkillXP(updated, SkillType.Production, Math.round(base * 0.4));
  return updated;
}

export default {
  addSkillXP,
  allocateSkillXPForRelease,
  allocateSkillXPForEvent,
  allocateSkillXPForMiniGame
};
