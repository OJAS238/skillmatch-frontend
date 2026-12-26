import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { PathSegment } from "../types";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<any> | null = null;

/** Loads YouTube's player script once and resolves with window.YT. */
export function loadYouTubeApi(): Promise<any> {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.async = true;
    tag.onerror = () => {
      apiPromise = null;
      reject(new Error("Could not load the YouTube player"));
    };
    document.head.appendChild(tag);
  });
  return apiPromise;
}

export interface YouTubePlayerHandle {
  playSegment: (index: number) => void;
}

interface Props {
  videoId: string;
  segments: PathSegment[];
  startSegment: number; // part to open on
  startPos: number | null; // resume point, in seconds
  onSegmentStart: (index: number) => void;
  onSegmentEnded: (index: number) => void;
  onPosition: (segIndex: number, seconds: number) => void;
  onError: () => void;
}

// Plays the reviewed parts of one video, one after another.
// It reports when each part reaches its end so the lesson page knows when the learner has finished.
const YouTubePlayer = forwardRef<YouTubePlayerHandle, Props>(function YouTubePlayer(props, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const segRef = useRef(props.startSegment);
  const handledRef = useRef(false); // this part's end has already been reported
  const cb = useRef(props);
  cb.current = props; // always call the newest callbacks

  const playPart = (index: number) => {
    const seg = cb.current.segments[index];
    const player = playerRef.current;
    if (!seg || !player) return;
    segRef.current = index;
    handledRef.current = false;
    cb.current.onSegmentStart(index);
    player.loadVideoById({ videoId: cb.current.videoId, startSeconds: seg.startSec, endSeconds: seg.endSec });
  };

  // Called when a part reaches its end: reports it once, then starts the next part
  const finishPart = () => {
    if (handledRef.current) return;
    handledRef.current = true;
    const done = segRef.current;
    cb.current.onSegmentEnded(done);
    if (done < cb.current.segments.length - 1) playPart(done + 1);
  };

  useImperativeHandle(ref, () => ({ playSegment: playPart }));

  useEffect(() => {
    let cancelled = false;
    const videoId = props.videoId;

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;
        const first = props.segments[Math.min(props.startSegment, props.segments.length - 1)];
        const resume = props.startPos;
        const startAt = resume !== null && resume >= first.startSec && resume < first.endSec - 2 ? Math.floor(resume) : first.startSec;

        const mount = document.createElement("div");
        hostRef.current.innerHTML = "";
        hostRef.current.appendChild(mount);

        playerRef.current = new YT.Player(mount, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          width: "100%",
          height: "100%",
          playerVars: { start: startAt, end: first.endSec, rel: 0, modestbranding: 1, playsinline: 1, origin: window.location.origin },
          events: {
            onStateChange: (e: any) => {
              if (e.data !== YT.PlayerState.ENDED) return;
              // A late "ended" from a part we already moved past must not count for the new part
              const seg = cb.current.segments[segRef.current];
              const now = playerRef.current?.getCurrentTime?.();
              if (seg && typeof now === "number" && now < seg.endSec - 3) return;
              finishPart();
            },
            onError: () => cb.current.onError(),
          },
        });
      })
      .catch(() => cb.current.onError());

    // While playing: notice the end of a part even if YouTube does not send "ended",
    // and remember the learner's position every few seconds.
    let ticks = 0;
    const timer = window.setInterval(() => {
      const p = playerRef.current;
      if (!p || !p.getPlayerState || p.getPlayerState() !== 1) return;
      const seg = cb.current.segments[segRef.current];
      const now = p.getCurrentTime();
      if (seg && !handledRef.current && now >= seg.endSec - 0.5) {
        finishPart();
        return;
      }
      ticks += 1;
      if (ticks % 10 === 0) cb.current.onPosition(segRef.current, now);
    }, 500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      try {
        playerRef.current?.destroy?.();
      } catch {
        /* already gone */
      }
      playerRef.current = null;
    };
    // The player is created once per video; later changes go through the handle and callbacks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.videoId]);

  return <div ref={hostRef} className="w-full h-full" />;
});

export default YouTubePlayer;