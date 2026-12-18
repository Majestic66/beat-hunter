import { Talent, Skill } from '../types';

// Progression logic for talents: experience, level ups, and stat gains.
// Design goals:
// - Artists gain XP; on reaching thresholds they level up.
// - Level ups increase core stats (popularity, potential, charisma),
//   and may grant small random boosts to skills.
// - Keep changes deterministic-ish by using seeded randomness from timestamps.

export function xpForNextLevel(level: number) {
  // Exponential-ish curve: base 100, grows by 1.4x per level
  return Math.round(100 * Math.pow(1.4, Math.max(0, level - 1)));
}

function clamp(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function randomBetween(seed: number, min: number, max: number) {
  const x = Math.sin(seed) * 10000;
  const frac = x - Math.floor(x);
  return min + Math.floor(frac * (max - min + 1));
}

export function applyExperience(artist: Talent, xpGain: number): Talent {
  if (!artist) return artist;
  let newXP = (artist.experience || 0) + xpGain;
  let level = artist.level || 1;
  let updated = { ...artist } as Talent;

  // Handle multiple level ups if XP exceeds successive thresholds
  let iterations = 0;
  while (newXP >= xpForNextLevel(level) && iterations < 10) {
    const needed = xpForNextLevel(level);
    newXP -= needed;
    level += 1;

    // On level up, improve stats
    const seed = Date.now() + level + (artist.name ? artist.name.length : 0);
    const popGain = randomBetween(seed + iterations, 2, 6);
    const potGain = randomBetween(seed + 11 + iterations, 0, 3);
    const charGain = randomBetween(seed + 21 + iterations, 1, 4);

    updated.popularity = clamp((updated.popularity || 0) + popGain, 0, 100);
    updated.potential = clamp((updated.potential || 0) + potGain, 0, 100);
    updated.charisma = clamp((updated.charisma || 0) + charGain, 0, 100);

    // Boost a random skill slightly
    if (updated.skills && updated.skills.length > 0) {
      const idx = Math.abs(seed + iterations) % updated.skills.length;
      const skill = { ...updated.skills[idx] } as Skill;
      skill.level = Math.min(10, (skill.level || 1) + (randomBetween(seed + 31 + iterations, 0, 1)));
      updated.skills = updated.skills.map((s, i) => i === idx ? skill : s);
    }

    // Restore some energy and mood on level up
    updated.mood = clamp((updated.mood || 50) + randomBetween(seed + 41 + iterations, 3, 8));
    updated.energy = clamp((updated.energy ?? 50) + randomBetween(seed + 51 + iterations, 5, 12));

    iterations += 1;
  }

  // Small passive gains from XP even when not leveling
  if (xpGain > 0) {
    updated.popularity = clamp((updated.popularity || 0) + Math.floor(xpGain / 60));
    updated.experience = newXP;
  }

  updated.level = level;
  // Keep totalRevenue and other fields unchanged here
  return updated;
}

export default {
  applyExperience,
  xpForNextLevel
};
