import { useRef, useState } from "react";
import { ArrowLeft, Clock, ExternalLink, Play, Wrench, Info, Check, Languages, Lock, PartyPopper } from "lucide-react";
import type { PathLesson, PathVariant, QuizResult } from "../types";
import YouTubePlayer from "./YouTubePlayer";
import Quiz from "./Quiz";
import type { YouTubePlayerHandle } from "./YouTubePlayer";
import { loadProgress, saveProgress } from "../utils/lessonProgress";
import type { LessonProgress, VideoProgress } from "../utils/lessonProgress";

interface LessonPageProps {
  lesson: PathLesson;
  learningStyle: string;
  onClose: () => void;
}

const STYLE_NAME: Record<string, string> = {
  visual: "visual",
  auditory: "auditory",
  kinesthetic: "hands-on",
};

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

// youtube-nocookie keeps YouTube from setting tracking cookies until the learner presses play.
// "end" stops playback at the end of the reviewed part.
function embedUrl(videoId: string, startSec: number, endSec: number, autoplay: boolean) {
  const p = new URLSearchParams({
    start: String(startSec),
    end: String(endSec),
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  if (autoplay) p.set("autoplay", "1");
  return `https://www.youtube-nocookie.com/embed/${videoId}?${p.toString()}`;
}

const watchUrl = (videoId: string, startSec = 0) => `https://www.youtube.com/watch?v=${videoId}&t=${startSec}s`;

function VideoFrame({ videoId, startSec, endSec, autoplay, title }: { videoId: string; startSec: number; endSec: number; autoplay: boolean; title: string }) {
  if (!VIDEO_ID.test(videoId)) {
    return <div className="aspect-video rounded-2xl bg-[#0b0f19] border border-white/10 flex items-center justify-center text-sm text-gray-500">This video link is not valid.</div>;
  }
  return (
    <div className="space-y-2">
      <div className="aspect-video rounded-2xl overflow-hidden bg-black border border-white/10">
        <iframe
          key={`${videoId}-${startSec}-${endSec}`}
          className="w-full h-full"
          src={embedUrl(videoId, startSec, endSec, autoplay)}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      <a
        href={watchUrl(videoId, startSec)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 hover:text-purple-400 transition-colors"
      >
        Video not loading? Open it on YouTube <ExternalLink className="w-3 h-3" />
      </a>
    </div>
  );
}

interface ProgressApi {
  progress: LessonProgress;
  update: (fn: (p: LessonProgress) => LessonProgress) => void;
}

const markDone = (p: LessonProgress, variantId: string): LessonProgress =>
  p.doneVariants.includes(variantId) ? p : { ...p, doneVariants: [...p.doneVariants, variantId] };

function VideoVariantView({ variant, api }: { variant: PathVariant; api: ProgressApi }) {
  const video = variant.video!;
  const segments = variant.segments || [];
  const last = segments.length - 1;
  const saved: VideoProgress | undefined = api.progress.video[variant.id];
  const done = api.progress.doneVariants.includes(variant.id);

  const playerRef = useRef<YouTubePlayerHandle>(null);
  // where to open: the saved part (clamped in case the catalog changed), else the first
  const [startSeg] = useState(() => (saved && saved.segIndex <= last ? saved.segIndex : 0));
  const [startPos] = useState(() => saved?.pos ?? null);
  const [active, setActive] = useState(startSeg);
  const [failed, setFailed] = useState(false); // the YouTube player could not start (blocked or embedding off)

  const ended = saved?.ended || [];
  const showParts = segments.length > 1 || (segments.length === 1 && segments[0].label !== "Full video");

  const patchVideo = (fn: (v: VideoProgress) => VideoProgress) =>
    api.update((p) => ({ ...p, video: { ...p.video, [variant.id]: fn(p.video[variant.id] || { ended: [], segIndex: 0, pos: null }) } }));

  const onSegmentStart = (i: number) => {
    setActive(i);
    patchVideo((v) => ({ ...v, segIndex: i, pos: null }));
  };
  const onSegmentEnded = (i: number) => {
    api.update((p) => {
      const v = p.video[variant.id] || { ended: [], segIndex: 0, pos: null };
      const nextEnded = v.ended.includes(i) ? v.ended : [...v.ended, i];
      const withVideo = { ...p, video: { ...p.video, [variant.id]: { ...v, ended: nextEnded, pos: null } } };
      return nextEnded.length >= segments.length ? markDone(withVideo, variant.id) : withVideo;
    });
  };
  const onPosition = (i: number, seconds: number) => patchVideo((v) => ({ ...v, segIndex: i, pos: Math.floor(seconds) }));

  const confirmWatchedOnYouTube = () =>
    api.update((p) =>
      markDone({ ...p, video: { ...p.video, [variant.id]: { ended: segments.map((_, i) => i), segIndex: last, pos: null } } }, variant.id)
    );

  const choosePart = (i: number) => {
    if (failed) setActive(i);
    else playerRef.current?.playSegment(i);
  };

  const seg = segments[Math.min(active, last)];

  return (
    <div className="space-y-4">
      {failed ? (
        <div className="space-y-3">
          <p className="flex items-start gap-2 text-[11px] text-amber-300/90 bg-amber-500/5 border border-amber-500/15 rounded-xl px-3 py-2">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            The video player could not start here. You can still watch below or on YouTube. We can't tell when you finish, so tell us when you have.
          </p>
          <VideoFrame videoId={video.videoId} startSec={seg.startSec} endSec={seg.endSec} autoplay={false} title={video.title} />
          {!done && (
            <button
              onClick={confirmWatchedOnYouTube}
              className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 rounded-xl font-display text-[11px] font-bold uppercase tracking-wider cursor-pointer"
            >
              I watched all the parts
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="aspect-video rounded-2xl overflow-hidden bg-black border border-white/10">
            <YouTubePlayer
              ref={playerRef}
              videoId={video.videoId}
              segments={segments}
              startSegment={startSeg}
              startPos={startPos}
              onSegmentStart={onSegmentStart}
              onSegmentEnded={onSegmentEnded}
              onPosition={onPosition}
              onError={() => setFailed(true)}
            />
          </div>
          <a
            href={watchUrl(video.videoId, seg.startSec)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 hover:text-purple-400 transition-colors"
          >
            Video not loading? Open it on YouTube <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      <div>
        <h3 className="font-display text-sm font-bold text-white">{video.title}</h3>
        <p className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{video.channel}</span>
          {video.uploadedYear ? <span>Uploaded {video.uploadedYear}</span> : null}
          {video.language && video.language !== "English" ? (
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Languages className="w-3 h-3" /> {video.language}
            </span>
          ) : null}
        </p>
      </div>

      {showParts && (
        <div className="rounded-2xl bg-[#0b0f19] border border-white/10 p-4 space-y-2">
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Watch these parts in order. Each part plays to its end and the next one starts by itself. You can leave and come back; we remember where you stopped on this device.
          </p>
          {segments.map((s, i) => (
            <button
              key={i}
              onClick={() => choosePart(i)}
              className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                i === active ? "bg-purple-600/15 border-purple-500/40 text-white" : "bg-white/[0.02] border-white/5 text-gray-400 hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] text-gray-500">Part {i + 1}</span>
                <span className="truncate">{s.label}</span>
                {ended.includes(i) && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
              </span>
              <span className="font-mono text-[10px] text-gray-500 shrink-0">
                {mmss(s.startSec)}–{mmss(s.endSec)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskVariantView({ variant, api }: { variant: PathVariant; api: ProgressApi }) {
  const [clipIndex, setClipIndex] = useState<number | null>(null);
  const steps = variant.steps || [];
  const clips = variant.guideClips || [];
  const clip = clipIndex !== null ? clips[clipIndex] : null;
  const ticked = new Set(api.progress.tasks[variant.id] || []);

  const toggle = (i: number) =>
    api.update((p) => {
      const now = new Set(p.tasks[variant.id] || []);
      if (now.has(i)) now.delete(i);
      else now.add(i);
      const withTask = { ...p, tasks: { ...p.tasks, [variant.id]: [...now].sort((a, b) => a - b) } };
      return steps.length > 0 && now.size >= steps.length ? markDone(withTask, variant.id) : withTask;
    });

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-white">{variant.title}</h3>
        <p className="text-xs text-gray-500 mt-1">
          {ticked.size} of {steps.length} steps ticked. Tick every step to unlock the quiz. Your ticks are remembered on this device.
        </p>
      </div>

      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={i}>
            <button
              onClick={() => toggle(i)}
              className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                ticked.has(i) ? "bg-emerald-500/5 border-emerald-500/20" : "bg-[#0b0f19] border-white/10 hover:bg-white/[0.04]"
              }`}
            >
              <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center ${ticked.has(i) ? "bg-emerald-500 border-emerald-500 text-black" : "border-white/20 text-transparent"}`}>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
              <span className="text-sm text-gray-300 leading-relaxed">
                <span className="font-mono text-[10px] text-gray-500 mr-2">{i + 1}.</span>
                {s}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {clips.length > 0 && (
        <div className="rounded-2xl bg-[#0b0f19] border border-white/10 p-4 space-y-3">
          <p className="text-[11px] text-gray-400">Stuck? Watch a short part of a video that shows it.</p>
          <div className="flex flex-wrap gap-2">
            {clips.map((c, i) => (
              <button
                key={i}
                onClick={() => setClipIndex(clipIndex === i ? null : i)}
                className={`px-3 py-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-all ${
                  clipIndex === i ? "bg-purple-600/15 border-purple-500/40 text-white" : "bg-white/[0.02] border-white/10 text-gray-400 hover:bg-white/5"
                }`}
              >
                Steps {c.stepNumbers && c.stepNumbers.length ? c.stepNumbers.join(", ") : c.label} · {mmss(c.startSec)}–{mmss(c.endSec)}
              </button>
            ))}
          </div>
          {clip && <VideoFrame videoId={clip.videoId} startSec={clip.startSec} endSec={clip.endSec} autoplay={true} title="Help video" />}
        </div>
      )}
    </div>
  );
}

function QuizGate({ unlocked, hint, onOpen, passed }: { unlocked: boolean; hint: string; onOpen: () => void; passed: QuizResult | null }) {
  return (
    <div className={`rounded-2xl border p-5 space-y-3 ${unlocked ? "bg-emerald-500/5 border-emerald-500/20" : "bg-[#0b0f19] border-white/10"}`}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center border ${unlocked ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" : "bg-white/5 border-white/10 text-gray-500"}`}>
            {unlocked ? <PartyPopper className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </span>
          <div>
            <p className="font-display text-sm font-bold text-white">{passed ? "Quiz passed" : unlocked ? "Lesson finished" : "Quiz locked"}</p>
            <p className="text-[11px] text-gray-500">
              {passed
                ? passed.xpAwarded > 0
                  ? `+${passed.xpAwarded} XP earned. You can take another quiz to revise.`
                  : "You can take another quiz to revise."
                : unlocked
                  ? "You can take the quiz now."
                  : hint}
            </p>
          </div>
        </div>
        <button
          disabled={!unlocked}
          onClick={onOpen}
          className="px-5 py-3 rounded-xl font-display text-xs font-bold uppercase tracking-wider transition-all bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 cursor-pointer disabled:bg-white/5 disabled:text-gray-600 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {passed ? "Another quiz" : "Take the quiz"}
        </button>
      </div>
    </div>
  );
}

export default function LessonPage({ lesson, learningStyle, onClose }: LessonPageProps) {
  const [variantId, setVariantId] = useState(lesson.variantId);
  const variant = lesson.variants.find((v) => v.id === variantId) || lesson.variants[0];

  const [progress, setProgress] = useState<LessonProgress>(() => loadProgress(lesson.lessonId));
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizPassed, setQuizPassed] = useState<QuizResult | null>(null);
  const update = (fn: (p: LessonProgress) => LessonProgress) =>
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(lesson.lessonId, next);
      return next;
    });
  const api: ProgressApi = { progress, update };

  // The quiz unlocks once any format of this lesson is finished
  const variantIds = lesson.variants.map((v) => v.id);
  const unlocked = progress.doneVariants.some((id) => variantIds.includes(id));
  // The quiz asks about the format the learner finished (the one on screen, if it is finished)
  const quizVariantId = progress.doneVariants.includes(variant.id) ? variant.id : progress.doneVariants.find((id) => variantIds.includes(id)) || variant.id;
  const gateHint =
    variant.type === "video"
      ? `Watch every part of the video to unlock it (${(progress.video[variant.id]?.ended || []).length} of ${(variant.segments || []).length} parts watched).`
      : `Tick every step to unlock it (${(progress.tasks[variant.id] || []).length} of ${(variant.steps || []).length} done).`;
  const styleName = STYLE_NAME[learningStyle] || learningStyle;
  const styleComingSoon = lesson.formatComingSoon.includes(learningStyle);

  return (
    <div className="min-h-screen bg-[#020617] text-gray-200 font-sans antialiased">
      <header className="sticky top-0 z-30 bg-[#070d1f]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center gap-4">
          <button
            onClick={onClose}
            aria-label="Back to your skill tree"
            className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p className="font-display text-[10px] text-purple-400 uppercase tracking-widest font-bold truncate">
              {lesson.nodeTitle} · Lesson {lesson.order}
            </p>
            <h1 className="font-display text-sm md:text-base font-bold text-white truncate">{lesson.title}</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        <section className="lg:col-span-2 space-y-5">
          {/* Format switch */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {lesson.variants.map((v) => {
                const recommended = v.formats.includes(learningStyle);
                const active = v.id === variant.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setVariantId(v.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border font-display text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      active ? "bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20" : "bg-white/[0.03] border-white/10 text-gray-400 hover:bg-white/10"
                    }`}
                  >
                    {v.type === "video" ? <Play className="w-3.5 h-3.5" /> : <Wrench className="w-3.5 h-3.5" />}
                    {v.type === "video" ? "Watch" : "Hands-on"}
                    <span className="font-mono normal-case opacity-70">{v.durationMin} min</span>
                    {recommended && <span className="normal-case text-[9px] tracking-normal text-emerald-300">for you</span>}
                  </button>
                );
              })}
              {lesson.variants.length > 1 && <span className="text-[11px] text-gray-500">Try another format any time.</span>}
            </div>

            {styleComingSoon && (
              <p className="flex items-start gap-2 text-[11px] text-amber-300/90 bg-amber-500/5 border border-amber-500/15 rounded-xl px-3 py-2">
                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                A {styleName} version of this lesson is coming soon, so we show the closest option for now.
              </p>
            )}
          </div>

          {variant.type === "video" && variant.video ? (
            <VideoVariantView key={variant.id} variant={variant} api={api} />
          ) : (
            <TaskVariantView key={variant.id} variant={variant} api={api} />
          )}

          <QuizGate unlocked={unlocked} hint={gateHint} passed={quizPassed} onOpen={() => setQuizOpen(true)} />
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl bg-[#0b0f19] border border-white/10 p-5 space-y-3">
            <h2 className="font-display text-[10px] text-purple-400 uppercase tracking-widest font-bold">Why this lesson</h2>
            <p className="text-sm text-gray-300 leading-relaxed">{lesson.reason}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
              <Clock className="w-3.5 h-3.5" /> About {variant.durationMin} minutes in this format
            </p>
          </div>

          {lesson.goals.length > 0 && (
            <div className="rounded-2xl bg-[#0b0f19] border border-white/10 p-5 space-y-3">
              <h2 className="font-display text-[10px] text-purple-400 uppercase tracking-widest font-bold">After this lesson you can</h2>
              <ul className="space-y-2">
                {lesson.goals.map((g, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300 leading-relaxed">
                    <Check className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {variant.type === "video" && variant.whySelected && (
            <details className="rounded-2xl bg-[#0b0f19] border border-white/10 p-5 text-sm text-gray-400">
              <summary className="cursor-pointer font-display text-[10px] text-purple-400 uppercase tracking-widest font-bold">Why we chose this video</summary>
              <p className="mt-3 leading-relaxed">{variant.whySelected}</p>
            </details>
          )}

          {lesson.furtherWatching.length > 0 && (
            <div className="rounded-2xl bg-[#0b0f19] border border-white/10 p-5 space-y-3">
              <h2 className="font-display text-[10px] text-purple-400 uppercase tracking-widest font-bold">Optional extra videos</h2>
              <ul className="space-y-2">
                {lesson.furtherWatching.map((f) => (
                  <li key={f.videoId}>
                    <a
                      href={watchUrl(f.videoId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-3 text-sm text-gray-300 hover:text-purple-300 transition-colors"
                    >
                      <span className="leading-snug">
                        {f.title}
                        <span className="block text-[11px] text-gray-500">
                          {f.channel} · {f.durationMin} min
                        </span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 mt-1 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </main>

      {quizOpen && (
        <Quiz
          lessonId={lesson.lessonId}
          variantId={quizVariantId}
          onClose={() => setQuizOpen(false)}
          onPassed={(r) => setQuizPassed(r)}
        />
      )}
    </div>
  );
}