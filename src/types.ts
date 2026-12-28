// Shapes of the learning path the backend saves (schemaVersion 2, Day 11).
// The server never sends quiz questions or answers, so none appear here.

export interface PathSegment {
  label: string;
  startSec: number;
  endSec: number;
}

export interface PathVideoInfo {
  videoId: string;
  title: string;
  channel: string;
  language?: string | null;
  uploadedYear?: number | null;
  viewsAtReview?: number | null;
  viewsCheckedOn?: string | null;
}

export interface GuideClip {
  stepNumbers: number[] | null;
  label: string;
  videoId: string;
  startSec: number;
  endSec: number;
}

export interface PathVariant {
  id: string;
  type: "video" | "task";
  formats: string[];
  durationMin: number;
  language?: string | null;
  whySelected?: string | null;
  sessionHint?: string | null;
  video?: PathVideoInfo;
  segments?: PathSegment[];
  title?: string;
  steps?: string[];
  guideClips?: GuideClip[];
}

export interface PathExtraVideo extends PathVideoInfo {
  durationMin: number;
  why?: string | null;
}

export interface PathLesson {
  order: number;
  lessonId: string;
  nodeId: string;
  nodeTitle: string;
  title: string;
  reason: string;
  variantId: string;
  formatMatched: boolean;
  durationMin: number;
  xp: number;
  goals: string[];
  variants: PathVariant[];
  furtherWatching: PathExtraVideo[];
  formatComingSoon: string[];
}

export interface PathUpcomingNode {
  id: string;
  title: string;
  description?: string | null;
}

/** True when a lesson from the saved path has everything the screens need (paths saved before Day 11 do not). */
export function isUsableLesson(l: any): l is PathLesson {
  return (
    !!l &&
    typeof l.lessonId === "string" &&
    typeof l.nodeId === "string" &&
    typeof l.variantId === "string" &&
    Array.isArray(l.variants) &&
    l.variants.length > 0
  );
}

// ---- Quiz (what /api/quiz/lesson/quiz and /api/quiz/lesson/submit send back) ----

export interface QuizQuestion {
  id: string;
  keyPoint: string;
  question: string;
  options: string[];
}

export interface ClientQuiz {
  quizId: string;
  lessonId: string;
  variantId: string;
  source: "ai" | "catalog";
  expiresAt: string;
  questions: QuizQuestion[];
}

export interface QuizReviewItem {
  id: string;
  correct: boolean;
  yourChoice: number;
  correctIndex: number;
  explanation: string;
  keyPoint: { id: string; text: string | null };
}

export interface QuizResult {
  lessonId: string;
  passed: boolean;
  score: number;
  total: number;
  passMark: number;
  xpAwarded: number;
  alreadyCompleted: boolean;
  totalXp: number;
  rank: string;
  streak: number;
  review: QuizReviewItem[];
}