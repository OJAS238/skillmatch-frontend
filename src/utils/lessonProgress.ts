// Where a learner stopped in a lesson, kept in this browser (localStorage).
// This is only a convenience: it lets a learner resume a long video and keeps the quiz button unlocked.
// Real completion and XP are decided by the server when the quiz is graded (Days 17-18).

export interface VideoProgress {
  ended: number[]; // indexes of the parts watched to their end
  segIndex: number; // part the learner was on
  pos: number | null; // seconds into the video where they stopped
}

export interface LessonProgress {
  doneVariants: string[]; // variants (video or task) finished
  video: Record<string, VideoProgress>;
  tasks: Record<string, number[]>; // ticked step numbers (0-based) per task variant
}

export const emptyProgress = (): LessonProgress => ({ doneVariants: [], video: {}, tasks: {} });

const isNumArray = (v: unknown): v is number[] => Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0);

function storageKey(lessonId: string) {
  let userId = "anon";
  try {
    userId = localStorage.getItem("skillmatch_userId") || "anon";
  } catch {
    /* storage blocked */
  }
  return `skillmatch_progress_v1_${userId}_${lessonId}`;
}

/** Reads saved progress; anything unreadable or odd-shaped is ignored. */
export function loadProgress(lessonId: string): LessonProgress {
  try {
    const raw = localStorage.getItem(storageKey(lessonId));
    if (!raw) return emptyProgress();
    const data = JSON.parse(raw);
    const out = emptyProgress();
    if (Array.isArray(data.doneVariants)) out.doneVariants = data.doneVariants.filter((v: unknown) => typeof v === "string");
    for (const [id, v] of Object.entries<any>(data.video || {})) {
      if (v && isNumArray(v.ended) && Number.isInteger(v.segIndex) && v.segIndex >= 0) {
        out.video[id] = { ended: v.ended, segIndex: v.segIndex, pos: typeof v.pos === "number" && v.pos >= 0 ? v.pos : null };
      }
    }
    for (const [id, v] of Object.entries<any>(data.tasks || {})) if (isNumArray(v)) out.tasks[id] = v;
    return out;
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(lessonId: string, progress: LessonProgress) {
  try {
    localStorage.setItem(storageKey(lessonId), JSON.stringify(progress));
  } catch {
    /* storage full or blocked: the lesson still works, it just will not be remembered */
  }
}