// "Today's plan" (Day 25): which day of the saved session plan the learner is on, and what is left in it.
// The server builds the day-by-day plan from the time answer (casual / focused / intense) and saves it as
// learningPath.sessions. This file only reads it. Nothing here awards or changes progress.

import type { PathLesson } from "../types";

export interface PlanItem {
  lessonId: string;
  title: string;
  minutes: number;
  part: number; // a lesson longer than the daily budget is split over several days
  ofParts: number;
}

export interface PlanDay {
  day: number;
  minutes: number;
  items: PlanItem[];
}

export interface BonusVideo {
  lessonId: string;
  title: string;
  channel: string;
  durationMin: number;
}

export interface TodaysPlan {
  dayNumber: number; // 1-based position in the plan
  totalDays: number;
  daysAfter: number;
  minutes: number; // minutes still to do today
  budgetMin: number | null;
  todo: PlanItem[];
  done: PlanItem[];
  bonus: BonusVideo[]; // optional extras, only for the intense plan
}

const isItem = (i: any): i is PlanItem =>
  !!i && typeof i.lessonId === "string" && typeof i.title === "string" && Number.isFinite(i.minutes) && i.minutes >= 0;

const isDay = (d: any): d is PlanDay => !!d && Array.isArray(d.items) && d.items.length > 0 && d.items.every(isItem);

/** Reads the saved sessions; anything missing or odd-shaped (paths saved before Day 10) gives []. */
export function readSessions(raw: unknown): PlanDay[] {
  return Array.isArray(raw) ? raw.filter(isDay) : [];
}

/**
 * Today = the first day of the plan that still has a lesson the learner has not passed.
 * Returns null when there is no plan, or when every day is finished.
 *
 * A lesson that is split over several days only counts as done once its quiz is passed (the server
 * records that), so until then its first day stays "today".
 */
export function todaysPlan(
  rawSessions: unknown,
  passed: Set<string>,
  lessons: PathLesson[] = [],
  commitment?: string | null,
  budgetMin?: number | null
): TodaysPlan | null {
  const days = readSessions(rawSessions);
  const index = days.findIndex((d) => d.items.some((i) => !passed.has(i.lessonId)));
  if (index === -1) return null;

  const today = days[index];
  const todo = today.items.filter((i) => !passed.has(i.lessonId));
  const done = today.items.filter((i) => passed.has(i.lessonId));
  const minutes = todo.reduce((sum, i) => sum + i.minutes, 0);
  const budget = typeof budgetMin === "number" && budgetMin > 0 ? budgetMin : null;

  // Bonus (intense plan only): extra videos from today's lessons, as many as still fit in the daily budget
  const bonus: BonusVideo[] = [];
  if (commitment === "intense" && budget !== null) {
    let room = budget - today.minutes;
    for (const item of todo) {
      const lesson = lessons.find((l) => l.lessonId === item.lessonId);
      for (const extra of lesson?.furtherWatching || []) {
        if (bonus.length >= 2 || !(extra.durationMin > 0) || extra.durationMin > room) continue;
        bonus.push({ lessonId: item.lessonId, title: extra.title, channel: extra.channel, durationMin: extra.durationMin });
        room -= extra.durationMin;
      }
    }
  }

  return { dayNumber: today.day, totalDays: days.length, daysAfter: days.length - index - 1, minutes, budgetMin: budget, todo, done, bonus };
}