// Single source of truth for assessment option ids -> display labels.
// The ids match the option ids in Assessment.tsx and the values stored on the user.

export const STYLE_LABELS: Record<string, string> = {
  visual: "Visual Mapper",
  auditory: "Aural Listener",
  kinesthetic: "Kinesthetic Builder",
};

export const GOAL_LABELS: Record<string, string> = {
  career: "Career Pivot",
  mastery: "Skill Mastery",
  hobby: "Creative Building",
};

export const COMMITMENT_LABELS: Record<string, string> = {
  casual: "Casual (15m)",
  focused: "Focused (45m)",
  intense: "Hyper Focus (2h+)",
};

export const LEVEL_LABELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const getLevelLabel = (id?: string) => (id && LEVEL_LABELS[id]) || "Not specified";
export const getStyleLabel = (id?: string) => (id && STYLE_LABELS[id]) || "Adaptive Learner";
export const getGoalLabel = (id?: string) => (id && GOAL_LABELS[id]) || "Skill Enrichment";
export const getCommitmentLabel = (id?: string) => (id && COMMITMENT_LABELS[id]) || "Self-Paced";