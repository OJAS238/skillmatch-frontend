// Levels (Day 28): one level for every 500 XP, and the XP bar shows progress inside the current level.
// Same rule as the server (backend utils/progress.js, levelInfo). Both are tested against the same table.
// Before this, the level changed every 500 XP but the bar filled over 1000 XP, so they disagreed.

export const XP_PER_LEVEL = 500;

export interface LevelInfo {
  level: number;
  xpIntoLevel: number; // XP earned since this level started
  xpToNext: number;
  nextLevelAt: number; // total XP at which the next level starts
  percent: number; // 0-100, how full the bar is
}

export function levelInfo(xp: unknown): LevelInfo {
  const safe = typeof xp === "number" && Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
  const level = Math.floor(safe / XP_PER_LEVEL) + 1;
  const xpIntoLevel = safe % XP_PER_LEVEL;
  return {
    level,
    xpIntoLevel,
    xpToNext: XP_PER_LEVEL - xpIntoLevel,
    nextLevelAt: level * XP_PER_LEVEL,
    percent: Math.round((xpIntoLevel / XP_PER_LEVEL) * 100),
  };
}