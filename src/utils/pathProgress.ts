// Which skill-tree nodes are done, open or locked, from the lessons the learner has passed.
// The server decides what counts as passed (it grades the quiz); this only reads that record.

export type NodeStatus = "completed" | "active" | "locked";

export interface NodeInput {
  id: string;
  lessonIds: string[];
}

/**
 * Nodes are taken in path order:
 *  - a node is completed when every one of its lessons has been passed
 *  - the first node that is not completed, with everything before it completed, is open ("active")
 *  - every node after that stays locked until the one before it is completed
 */
export function nodeStatuses(nodes: NodeInput[], passed: Set<string>): Record<string, NodeStatus> {
  const out: Record<string, NodeStatus> = {};
  let everythingBeforeDone = true;
  for (const node of nodes) {
    const complete = node.lessonIds.length > 0 && node.lessonIds.every((id) => passed.has(id));
    if (complete) out[node.id] = "completed";
    else if (everythingBeforeDone) out[node.id] = "active";
    else out[node.id] = "locked";
    everythingBeforeDone = everythingBeforeDone && complete;
  }
  return out;
}

/** The first lesson of a node that has not been passed yet; the first lesson if all are done (to revise). */
export function nextLessonIn<T extends { lessonId: string }>(lessons: T[], passed: Set<string>): T | undefined {
  return lessons.find((l) => !passed.has(l.lessonId)) || lessons[0];
}