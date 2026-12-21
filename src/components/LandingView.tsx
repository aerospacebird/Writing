import { ArrowRight } from 'lucide-react';
import { AGENT_ROLES, TRACKS } from '../data/tracks';
import { LearnerTrack } from '../types';

interface LandingViewProps {
  onStartTrack: (track: LearnerTrack) => void;
  onOpenStudio: () => void;
}

const SHOWCASE_CARDS: Array<{
  track: LearnerTrack;
  audience: string;
  title: string;
  summary: string;
  image: string;
  alt: string;
}> = [
  {
    track: 'student_exam',
    audience: '초·중·고 · 수험생',
    title: '기초 독서논술부터 대입 수시논술까지',
    summary:
      '제시문 비교·요약, 가치 충돌 분석, 반론 수용과 재반박 훈련을 원고지 매수 환산과 함께 체계적으로 연습합니다.',
    image: '/src/assets/images/track_student_exam_1797892670944.jpg',
    alt: '원고지와 만년필이 놓인 학생 논술 훈련 책상',
  },
  {
    track: 'university',
    audience: '대학생 · 편입 · 대학원',
    title: '대학교·대학원 입시 출제 경향별 심화 논술',
    summary:
      '인문·사회 통합, 법학·LEET, 통계·자료해석, 생명윤리, 대학원 연구계획서까지 제시문 (가)/(나) 기반으로 대비합니다.',
    image: '/src/assets/images/track_university_report_1797892671182.jpg',
    alt: '인문학 서적과 조명이 놓인 대학 도서관 책상',
  },
  {
    track: 'workplace_report',
    audience: '직장인 · 취업준비생',
    title: '기획안, 임원 보고서, 직무 자기소개서',
    summary:
      '두괄식 요약과 MECE 구조, STAR 성과 서술을 점검해 의사결정자와 면접관을 설득하는 문서를 완성합니다.',
    image: '/src/assets/images/track_workplace_proposal_1797892670978.jpg',
    alt: '서울 도심이 보이는 직장인 전략 기획 책상',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: '트랙과 논제를 고르고 구조를 설계합니다',
    description:
      '초·중등 기초부터 대입 수시, 대학 레포트, 직장인 1페이지 보고서, 자기소개서까지 수준별 논제와 AI 맞춤 출제를 제공합니다.',
  },
  {
    num: '02',
    title: '4인의 전문 에이전트가 동시에 교차 분석합니다',
    description:
      '논리 설계, 근거 검증, 문장 윤문, 트랙 심사 에이전트가 각각 독립된 기준으로 원고의 강점과 보완점을 실시간 진단합니다.',
  },
  {
    num: '03',
    title: '약점 집중 드릴과 누적 기록으로 실력을 키웁니다',
    description:
      '수석 코치가 종합한 개선 미션을 저장하고 회차별 점수 추이와 반복 약점을 추적해 글쓰기 습관을 근본적으로 바꿉니다.',
  },
];

export function LandingView({ onStartTrack, onOpenStudio }: LandingViewProps) {
  return (
    <div className="bg-[#f8f9fa]">
      {/* Hero Split */}
      <section className="max-w-6xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-medium text-blue-700 mb-4 tracking-normal">
                대한민국 학생과 직장인을 위한 체계적 논술 훈련
              </p>
              <h1 className="font-editorial text-4xl lg:text-[3.1rem] font-semibold leading-[1.22] text-slate-900 text-balance mb-6">
                생각의 빈틈을 짚고
                <br />
                설득의 문장을 완성합니다
              </h1>
              <p className="text-base text-slate-600 leading-[1.75] max-w-xl mb-8">
                초·중·고 논술과 대입 수시부터 대학 레포트, 직장인 기획 보고서, 자기소개서까지.
                네 명의 AI 전문 에이전트와 수석 코치가 당신의 글을 다각도로 분석하고
                실행 가능한 장단점 피드백을 제시합니다.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-10">
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  논술 훈련 시작하기
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200">
              <p className="text-xs text-slate-500 mb-3">대상별 훈련 트랙 바로 선택</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onStartTrack(track.id)}
                    className="text-slate-700 hover:text-blue-700 underline decoration-slate-300 hover:decoration-blue-700 underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {track.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-xl overflow-hidden bg-slate-200 min-h-[320px] lg:min-h-[460px]">
            <img
              src="/src/assets/images/hero_essay_studio_1797892671779.jpg"
              alt="햇살이 드는 한국형 서재 책상 위 논술 노트와 만년필"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        </div>
      </section>

      {/* Full-width 4-Agent Architecture Strip */}
      <section className="border-y border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-2">
                함께 심사하는 4인의 AI 전문 에이전트
              </h2>
              <p className="text-sm text-slate-600">
                단일 총평에 그치지 않고, 서로 다른 관점에서 강점과 약점을 병렬로 진단한 뒤 수석 코치가 통합합니다.
              </p>
            </div>
            <p className="text-xs text-slate-500 whitespace-nowrap shrink-0">
              실시간 병렬 분석 · 수석 코치 종합
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {AGENT_ROLES.map((agent, index) => (
              <div key={agent.id} className="pt-5 border-t border-slate-200">
                <p className="font-mono text-xs text-slate-400 tabular-nums mb-2">
                  0{index + 1}
                </p>
                <h3 className="text-base font-semibold text-slate-900 mb-2">
                  {agent.name}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {agent.focus}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Track Photo Showcase */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="mb-10">
          <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-2">
            학생부터 직장인까지, 목적에 맞춘 루브릭 설계
          </h2>
          <p className="text-sm text-slate-600">
            각 분야의 평가 기준과 글쓰기 프레임워크가 달라야 실질적인 피드백이 됩니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {SHOWCASE_CARDS.map((card) => (
            <article
              key={card.track}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={card.image}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <p className="text-xs text-slate-500 mb-2">{card.audience}</p>
                <h3 className="font-editorial text-lg font-semibold text-slate-900 mb-3 text-balance">
                  {card.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6 flex-1">
                  {card.summary}
                </p>
                <button
                  type="button"
                  onClick={() => onStartTrack(card.track)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors cursor-pointer self-start whitespace-nowrap shrink-0"
                >
                  이 트랙으로 훈련하기
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3-Step Systematic Method */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-12">
          <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-8">
            체계적인 3단계 논술 훈련 사이클
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num}>
                <p className="font-mono text-sm font-medium text-blue-700 tabular-nums mb-3">
                  {step.num}.
                </p>
                <h3 className="text-base font-semibold text-slate-900 mb-2 text-balance">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
