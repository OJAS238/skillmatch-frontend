import { useCallback, useEffect, useRef, useState } from "react";
import { Check, X, PartyPopper, RotateCcw, Loader2, AlertTriangle } from "lucide-react";
import { API_BASE_URL } from "../config";
import type { ClientQuiz, QuizResult } from "../types";

interface QuizProps {
  lessonId: string;
  variantId: string; // the format the learner finished (video or hands-on)
  onClose: () => void;
  onPassed?: (result: QuizResult) => void;
}

type Phase =
  | { kind: "loading" }
  | { kind: "answering"; quiz: ClientQuiz }
  | { kind: "submitting"; quiz: ClientQuiz }
  | { kind: "result"; quiz: ClientQuiz; result: QuizResult }
  | { kind: "error"; message: string; startNew: boolean };

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const NETWORK_MESSAGE = "We couldn't reach the server. It may be waking up, so try again in a few seconds.";

async function postJson(path: string, body: unknown): Promise<{ status: number; data: any }> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    /* not JSON: keep {} */
  }
  return { status: res.status, data };
}

export default function Quiz({ lessonId, variantId, onClose, onPassed }: QuizProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null); // a message that keeps the learner's answers on screen
  const submitting = useRef(false); // stops a double click from sending two submissions
  const alive = useRef(true);

  const userId = localStorage.getItem("skillmatch_userId");

  const startQuiz = useCallback(async () => {
    setPhase({ kind: "loading" });
    setPicked({});
    setNotice(null);
    submitting.current = false;
    if (!userId) {
      setPhase({ kind: "error", message: "Please sign in again to take the quiz.", startNew: false });
      return;
    }
    try {
      const { status, data } = await postJson("/api/quiz/lesson/quiz", { userId, lessonId, variantId });
      if (!alive.current) return;
      if (status === 200 && data.success && data.quiz?.questions?.length) {
        setPhase({ kind: "answering", quiz: data.quiz });
      } else {
        setPhase({ kind: "error", message: data.message || "We couldn't build the quiz. Please try again.", startNew: true });
      }
    } catch {
      if (alive.current) setPhase({ kind: "error", message: NETWORK_MESSAGE, startNew: true });
    }
  }, [userId, lessonId, variantId]);

  useEffect(() => {
    alive.current = true;
    startQuiz();
    return () => {
      alive.current = false;
    };
  }, [startQuiz]);

  // Escape closes the quiz
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (quiz: ClientQuiz) => {
    if (submitting.current) return;
    if (!quiz.questions.every((q) => picked[q.id] !== undefined)) return;
    submitting.current = true;
    setNotice(null);
    setPhase({ kind: "submitting", quiz });
    try {
      const { status, data } = await postJson("/api/quiz/lesson/submit", {
        userId,
        quizId: quiz.quizId,
        answers: quiz.questions.map((q) => ({ id: q.id, choice: picked[q.id] })),
      });
      if (!alive.current) return;
      if (status === 200 && data.success && data.result) {
        setPhase({ kind: "result", quiz, result: data.result });
        if (data.result.passed) onPassed?.(data.result);
      } else if (status === 409 || status === 410) {
        setPhase({ kind: "error", message: data.message || "This quiz is no longer open. Start a new quiz.", startNew: true });
      } else {
        // The quiz is still open on the server, so the learner can send the same answers again
        submitting.current = false;
        setPhase({ kind: "error", message: data.message || "We couldn't grade the quiz. Please try again.", startNew: true });
      }
    } catch {
      if (alive.current) {
        submitting.current = false;
        setPhase({ kind: "answering", quiz });
        setNotice(NETWORK_MESSAGE);
      }
    }
  };

  const quizInView = phase.kind === "answering" || phase.kind === "submitting" || phase.kind === "result" ? phase.quiz : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm overflow-y-auto" role="dialog" aria-modal="true" aria-label="Lesson quiz">
      <div className="min-h-full flex items-start md:items-center justify-center p-4">
        <div className="w-full max-w-2xl bg-[#0b0f19] border border-white/10 rounded-3xl shadow-2xl p-5 md:p-8 space-y-6 my-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-[10px] text-purple-400 uppercase tracking-widest font-bold">Lesson quiz</p>
              <h2 className="font-display text-lg md:text-xl font-extrabold text-white">
                {phase.kind === "result" ? (phase.result.passed ? "You passed" : "Not yet") : "Check what you learned"}
              </h2>
            </div>
            <button onClick={onClose} aria-label="Close the quiz" className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          {phase.kind === "loading" && (
            <div className="py-12 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
              <p className="text-sm text-gray-300">Getting your questions...</p>
              <p className="text-[11px] text-gray-500">This can take a few seconds.</p>
            </div>
          )}

          {phase.kind === "error" && (
            <div className="py-6 space-y-4 text-center">
              <AlertTriangle className="w-6 h-6 text-amber-400 mx-auto" />
              <p className="text-sm text-gray-300 leading-relaxed">{phase.message}</p>
              <div className="flex justify-center gap-3">
                {phase.startNew && (
                  <button onClick={startQuiz} className="px-5 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer">
                    Start a new quiz
                  </button>
                )}
                <button onClick={onClose} className="px-5 py-3 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer">
                  Back to the lesson
                </button>
              </div>
            </div>
          )}

          {(phase.kind === "answering" || phase.kind === "submitting") && quizInView && (
            <>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                {quizInView.source === "ai"
                  ? "These questions were written by an AI from this lesson's key points."
                  : "These questions come from our reviewed question bank for this lesson."}{" "}
                Pick one answer for each. You need 2 of {quizInView.questions.length} to pass.
              </p>

              <ol className="space-y-6">
                {quizInView.questions.map((q, qi) => (
                  <li key={q.id}>
                    <fieldset disabled={phase.kind === "submitting"} className="space-y-3">
                      <legend className="text-sm md:text-base text-white font-semibold leading-snug">
                        <span className="font-mono text-[11px] text-gray-500 mr-2">{qi + 1}.</span>
                        {q.question}
                      </legend>
                      <div className="space-y-2">
                        {q.options.map((opt, oi) => {
                          const on = picked[q.id] === oi;
                          return (
                            <label
                              key={oi}
                              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                                on ? "bg-purple-600/15 border-purple-500/50 text-white" : "bg-white/[0.02] border-white/10 text-gray-300 hover:bg-white/[0.05]"
                              }`}
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={on}
                                onChange={() => setPicked((p) => ({ ...p, [q.id]: oi }))}
                                className="sr-only"
                              />
                              <span className={`mt-0.5 w-6 h-6 shrink-0 rounded-md border text-[11px] font-bold flex items-center justify-center ${on ? "bg-purple-500 border-purple-400 text-white" : "border-white/20 text-gray-500"}`}>
                                {LETTERS[oi]}
                              </span>
                              <span className="text-sm leading-relaxed">{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  </li>
                ))}
              </ol>

              {notice && (
                <p role="alert" className="flex items-start gap-2 text-xs text-amber-300/90 bg-amber-500/5 border border-amber-500/15 rounded-xl px-3 py-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  {notice} Your answers are still here.
                </p>
              )}

              <div className="flex items-center justify-between gap-4 flex-wrap border-t border-white/5 pt-5">
                <p className="text-[11px] text-gray-500">
                  {Object.keys(picked).length} of {quizInView.questions.length} answered
                </p>
                <button
                  onClick={() => submit(quizInView)}
                  disabled={phase.kind === "submitting" || !quizInView.questions.every((q) => picked[q.id] !== undefined)}
                  className="px-6 py-3 rounded-xl font-display text-xs font-bold uppercase tracking-wider transition-all bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 cursor-pointer disabled:bg-white/5 disabled:text-gray-600 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  {phase.kind === "submitting" ? "Checking..." : "Submit answers"}
                </button>
              </div>
            </>
          )}

          {phase.kind === "result" && <ResultView quiz={phase.quiz} result={phase.result} onClose={onClose} onNew={startQuiz} />}
        </div>
      </div>
    </div>
  );
}

function ResultView({ quiz, result, onClose, onNew }: { quiz: ClientQuiz; result: QuizResult; onClose: () => void; onNew: () => void }) {
  return (
    <div className="space-y-6">
      <div className={`rounded-2xl border p-5 space-y-2 ${result.passed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-amber-500/5 border-amber-500/20"}`}>
        <div className="flex items-center gap-3">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center border ${result.passed ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" : "bg-amber-500/10 border-amber-500/30 text-amber-300"}`}>
            {result.passed ? <PartyPopper className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
          </span>
          <div>
            <p className="font-display text-2xl font-extrabold text-white">
              {result.score} of {result.total}
            </p>
            <p className="text-[11px] text-gray-400">You need {result.passMark} to pass.</p>
          </div>
        </div>
        <p className="text-sm text-gray-300 leading-relaxed">
          {result.xpAwarded > 0 ? (
            <>
              <strong className="text-emerald-300">+{result.xpAwarded} XP</strong> for completing this lesson. You now have {result.totalXp} XP ({result.rank}).
            </>
          ) : result.passed && result.alreadyCompleted ? (
            "You had already completed this lesson, so there is no extra XP. Nice revision."
          ) : (
            "No XP this time. Read the answers below, then try a new quiz."
          )}
        </p>
      </div>

      <ol className="space-y-4">
        {result.review.map((r, i) => {
          const q = quiz.questions.find((x) => x.id === r.id);
          if (!q) return null;
          return (
            <li key={r.id} className="rounded-2xl bg-[#050b18] border border-white/5 p-4 space-y-3">
              <p className="text-sm text-white font-semibold leading-snug">
                <span className="font-mono text-[11px] text-gray-500 mr-2">{i + 1}.</span>
                {q.question}
              </p>
              <ul className="space-y-1.5">
                {q.options.map((opt, oi) => {
                  const isRight = oi === r.correctIndex;
                  const isYours = oi === r.yourChoice;
                  return (
                    <li
                      key={oi}
                      className={`flex items-start gap-2 text-xs p-2.5 rounded-lg border ${
                        isRight ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-100" : isYours ? "bg-red-500/10 border-red-500/30 text-red-100" : "border-transparent text-gray-500"
                      }`}
                    >
                      <span className="mt-0.5 shrink-0 w-4">
                        {isRight ? <Check className="w-4 h-4 text-emerald-400" /> : isYours ? <X className="w-4 h-4 text-red-400" /> : null}
                      </span>
                      <span className="leading-relaxed">
                        {opt}
                        {isRight && isYours && <em className="not-italic text-emerald-300"> (your answer)</em>}
                        {isRight && !isYours && <em className="not-italic text-emerald-300"> (correct answer)</em>}
                        {!isRight && isYours && <em className="not-italic text-red-300"> (your answer)</em>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-gray-400 leading-relaxed">{r.explanation}</p>
              {r.keyPoint.text && (
                <p className="text-[11px] text-purple-300/90 leading-relaxed border-t border-white/5 pt-2">
                  <span className="font-display uppercase tracking-widest text-[9px] text-purple-400 font-bold mr-2">From the lesson</span>
                  {r.keyPoint.text}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap gap-3 border-t border-white/5 pt-5">
        {result.passed ? (
          <>
            <button onClick={onClose} className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-display text-xs font-bold uppercase tracking-wider shadow-lg shadow-purple-600/20 cursor-pointer">
              Back to the lesson
            </button>
            <button onClick={onNew} className="px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer">
              Try another quiz
            </button>
          </>
        ) : (
          <>
            <button onClick={onNew} className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-display text-xs font-bold uppercase tracking-wider shadow-lg shadow-purple-600/20 cursor-pointer">
              Try a new quiz
            </button>
            <button onClick={onClose} className="px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer">
              Back to the lesson
            </button>
          </>
        )}
      </div>
    </div>
  );
}