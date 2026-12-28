import React from "react";
import { CalendarCheck, Check, Clock, Play, Sparkles } from "lucide-react";
import type { PathLesson } from "../types";
import type { TodaysPlan } from "../utils/todaysPlan";

interface Props {
  plan: TodaysPlan;
  commitmentLabel: string;
  lessons: PathLesson[];
  onOpenLesson: (lesson: PathLesson) => void;
}

// Dashboard card for Day 25: the lessons planned for the learner's current day, from their time answer.
export default function TodaysPlanCard({ plan, commitmentLabel, lessons, onOpenLesson }: Props) {
  const firstTodo = plan.todo[0];
  const firstLesson = firstTodo ? lessons.find((l) => l.lessonId === firstTodo.lessonId) : undefined;

  return (
    <section className="p-6 md:p-8 rounded-3xl bg-[#0f172a]/50 border border-emerald-500/15 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">Today's plan</h2>
            <p className="text-xs text-gray-500">
              Day {plan.dayNumber} of {plan.totalDays} · {commitmentLabel}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
          <Clock className="w-3.5 h-3.5" />
          About {plan.minutes} min left{plan.budgetMin ? ` of ${plan.budgetMin}` : ""}
        </span>
      </div>

      <ul className="space-y-2">
        {plan.done.map((item) => (
          <li key={`done-${item.lessonId}`} className="flex items-center gap-3 text-sm text-gray-500 line-through">
            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="flex-1">{item.title}</span>
            <span className="text-xs">{item.minutes} min</span>
          </li>
        ))}
        {plan.todo.map((item) => {
          const lesson = lessons.find((l) => l.lessonId === item.lessonId);
          return (
            <li key={`todo-${item.lessonId}`} className="flex items-center gap-3 text-sm text-gray-200">
              <span className="w-4 h-4 rounded-full border border-gray-500 shrink-0" />
              <span className="flex-1">
                {item.title}
                {item.ofParts > 1 && <span className="block text-[11px] text-gray-500">Long lesson: the plan spreads it over {item.ofParts} days, a few minutes at a time.</span>}
              </span>
              <span className="text-xs text-gray-400">{item.minutes} min</span>
              {lesson && (
                <button
                  onClick={() => onOpenLesson(lesson)}
                  className="px-3 py-1 text-[11px] font-bold uppercase rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-400 border border-emerald-500/20 cursor-pointer"
                >
                  Open
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {plan.bonus.length > 0 && (
        <div className="rounded-2xl bg-purple-500/5 border border-purple-500/15 p-4 space-y-2">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-400">
            <Sparkles className="w-3.5 h-3.5" /> Bonus, only if you have time
          </p>
          {plan.bonus.map((b) => (
            <p key={`${b.lessonId}-${b.title}`} className="text-xs text-gray-400">
              {b.title} <span className="text-gray-600">· {b.channel} · {b.durationMin} min · listed under further watching on the lesson page</span>
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-gray-500">
          {plan.daysAfter > 0 ? `${plan.daysAfter} more ${plan.daysAfter === 1 ? "day" : "days"} after this one.` : "This is the last day of your plan."}
        </p>
        {firstLesson && (
          <button
            onClick={() => onOpenLesson(firstLesson)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Start today's lesson
          </button>
        )}
      </div>
    </section>
  );
}