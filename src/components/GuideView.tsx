import { useEffect, useState } from 'react';
import { ArrowRight, CheckSquare, Square } from 'lucide-react';
import {
  ADMISSIONS_TRENDS,
  DAILY_WRITING_HABITS,
  STAGE_ROUTINES,
} from '../data/writingGuide';
import { LearnerTrack } from '../types';

interface GuideViewProps {
  onStartTrack: (track: LearnerTrack) => void;
}

const CHECKLIST_STORAGE_KEY = 'nonri_daily_habits_checked_v1';

export function GuideView({ onStartTrack }: GuideViewProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [checkedIds]);

  const toggleHabit = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-12">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-2">
            일상 글쓰기 루틴 & 대학·대학원 입시 출제 경향
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-slate-900 text-balance mb-3">
            글쓰기 실력을 꾸준히 끌어올리는 훈련법
          </h1>
          <p className="text-sm text-slate-600 leading-[1.75] max-w-2xl">
            논술과 보고서는 타고난 문장력이 아니라 매일 반복하는 사고 정리 습관에서 결정됩니다.
            오늘 바로 실천할 수 있는 5가지 일상 훈련과 대학·대학원 입시 채점 핵심을 정리했습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartTrack('university')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          대학·대학원 논술 시작하기
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Section 1: Daily 5 Habits with Interactive Checklist */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-1">
              평소 실천하는 5가지 글쓰기 기초 훈련
            </h2>
            <p className="text-sm text-slate-600">
              하루 15~30분이면 충분합니다. 오늘 완료한 훈련을 체크하며 감각을 유지해 보세요.
            </p>
          </div>
          <p className="text-xs font-mono text-slate-600 tabular-nums">
            오늘 실천 {checkedIds.length} / {DAILY_WRITING_HABITS.length}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {DAILY_WRITING_HABITS.map((habit, idx) => {
            const done = checkedIds.includes(habit.id);
            return (
              <article
                key={habit.id}
                className="bg-white border border-slate-200 rounded-xl p-6 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    aria-label={`${habit.title} 완료 체크`}
                    onClick={() => toggleHabit(habit.id)}
                    className="mt-0.5 text-slate-500 hover:text-blue-700 cursor-pointer shrink-0"
                  >
                    {done ? (
                      <CheckSquare className="w-5 h-5 text-blue-700" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3
                        className={`text-base font-semibold ${
                          done ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                          0{idx + 1}
                        </span>
                        {habit.title}
                      </h3>
                      <p className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                        {habit.level} · 하루 {habit.duration}
                      </p>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{habit.purpose}</p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-800 mr-1.5">실천 방법</span>
                      {habit.howTo}
                    </p>
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                      {habit.example}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: University & Graduate Admissions Trends */}
      <section className="space-y-6">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-1">
            대학교·대학원 입시 출제 경향별 공략 가이드
          </h2>
          <p className="text-sm text-slate-600">
            유형별로 평가자가 찾는 핵심 역량과 자주 감점되는 함정을 구분해 대비해야 합니다.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 text-left bg-slate-50/70">
                <th className="py-3.5 px-5 font-medium w-[17%]">출제 유형</th>
                <th className="py-3.5 px-4 font-medium w-[19%]">주요 대상 시험</th>
                <th className="py-3.5 px-4 font-medium w-[22%]">핵심 요구 역량</th>
                <th className="py-3.5 px-4 font-medium w-[20%]">자주 감점되는 함정</th>
                <th className="py-3.5 px-5 font-medium w-[22%]">고득점 작성 전략</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ADMISSIONS_TRENDS.map((trend) => (
                <tr key={trend.category} className="align-top">
                  <td className="py-4 px-5 font-semibold text-slate-900">
                    {trend.category}
                  </td>
                  <td className="py-4 px-4 text-xs text-slate-600 leading-relaxed">
                    {trend.targetExams}
                  </td>
                  <td className="py-4 px-4 text-xs text-slate-700 leading-relaxed">
                    {trend.keyRequirement}
                  </td>
                  <td className="py-4 px-4 text-xs text-amber-900 leading-relaxed">
                    {trend.scoringTrap}
                  </td>
                  <td className="py-4 px-5 text-xs text-slate-800 leading-relaxed font-medium">
                    {trend.winningStrategy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Weekly Routine by Stage */}
      <section className="space-y-6 pb-6">
        <h2 className="font-editorial text-2xl font-semibold text-slate-900">
          대상별 주간 추천 훈련 루틴
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STAGE_ROUTINES.map((routine, idx) => (
            <div
              key={routine.audience}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <h3 className="font-editorial text-lg font-semibold text-slate-900 mb-4">
                  {routine.audience}
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                  {routine.weeklyPlan.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="text-blue-700 font-mono">·</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {routine.focusTip}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onStartTrack(
                      idx === 0
                        ? 'student_exam'
                        : idx === 1
                          ? 'university'
                          : 'workplace_report'
                    )
                  }
                  className="text-xs font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  해당 트랙으로 바로 연습
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
