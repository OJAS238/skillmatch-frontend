import { useState } from "react";
import { ArrowLeft, Clock, ExternalLink, Play, Wrench, Info, Check, Languages } from "lucide-react";
import type { PathLesson, PathVariant } from "../types";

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

function VideoVariantView({ variant }: { variant: PathVariant }) {
  const [segIndex, setSegIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(false); // only start by itself after the learner has chosen a part
  const video = variant.video!;
  const segments = variant.segments || [];
  const seg = segments[Math.min(segIndex, segments.length - 1)];
  const showParts = segments.length > 1 || (segments.length === 1 && segments[0].label !== "Full video");

  const go = (i: number) => {
    setSegIndex(i);
    setAutoplay(true);
  };

  return (
    <div className="space-y-4">
      <VideoFrame videoId={video.videoId} startSec={seg.startSec} endSec={seg.endSec} autoplay={autoplay} title={video.title} />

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
            Watch these parts, in order. Choose a part to play it; each one stops at its end.
          </p>
          {segments.map((s, i) => (
            <button
              key={i}
              onClick={() => go(i)}
              className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                i === segIndex ? "bg-purple-600/15 border-purple-500/40 text-white" : "bg-white/[0.02] border-white/5 text-gray-400 hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] text-gray-500">Part {i + 1}</span>
                <span className="truncate">{s.label}</span>
              </span>
              <span className="font-mono text-[10px] text-gray-500 shrink-0">
                {mmss(s.startSec)}–{mmss(s.endSec)}
              </span>
            </button>
          ))}
          {segIndex < segments.length - 1 && (
            <button
              onClick={() => go(segIndex + 1)}
              className="mt-1 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-display text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Next part
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TaskVariantView({ variant }: { variant: PathVariant }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const [clipIndex, setClipIndex] = useState<number | null>(null);
  const steps = variant.steps || [];
  const clips = variant.guideClips || [];
  const clip = clipIndex !== null ? clips[clipIndex] : null;

  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-white">{variant.title}</h3>
        <p className="text-xs text-gray-500 mt-1">
          {done.size} of {steps.length} steps ticked. Ticking is only for you; it is not saved.
        </p>
      </div>

      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={i}>
            <button
              onClick={() => toggle(i)}
              className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                done.has(i) ? "bg-emerald-500/5 border-emerald-500/20" : "bg-[#0b0f19] border-white/10 hover:bg-white/[0.04]"
              }`}
            >
              <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center ${done.has(i) ? "bg-emerald-500 border-emerald-500 text-black" : "border-white/20 text-transparent"}`}>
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

export default function LessonPage({ lesson, learningStyle, onClose }: LessonPageProps) {
  const [variantId, setVariantId] = useState(lesson.variantId);
  const variant = lesson.variants.find((v) => v.id === variantId) || lesson.variants[0];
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
            <VideoVariantView key={variant.id} variant={variant} />
          ) : (
            <TaskVariantView key={variant.id} variant={variant} />
          )}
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
    </div>
  );
}