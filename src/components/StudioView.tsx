import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Wand2,
} from 'lucide-react';
import {
  AGENT_ROLES,
  CURATED_PROMPTS,
  SAMPLE_ESSAY_TEXTS,
  TRACKS,
} from '../data/tracks';
import { UNIVERSITY_EXAM_CATEGORIES } from '../data/writingGuide';
import {
  AgentFeedback,
  AgentId,
  AnalysisResult,
  CuratedPrompt,
  LearnerTrack,
} from '../types';

interface StudioViewProps {
  selectedTrack: LearnerTrack;
  onTrackChange: (track: LearnerTrack) => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
}

export function StudioView({
  selectedTrack,
  onTrackChange,
  onAnalysisComplete,
}: StudioViewProps) {
  const [uniCategory, setUniCategory] = useState<string>('전체');

  const trackPrompts = useMemo(() => {
    const base = CURATED_PROMPTS.filter((p) => p.track === selectedTrack);
    if (selectedTrack === 'university' && uniCategory !== '전체') {
      return base.filter((p) => p.examCategory === uniCategory);
    }
    return base;
  }, [selectedTrack, uniCategory]);

  const [activePrompt, setActivePrompt] = useState<CuratedPrompt>(
    () => trackPrompts[0] || CURATED_PROMPTS[0]
  );
  const [customMode, setCustomMode] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customPromptText, setCustomPromptText] = useState('');

  // AI prompt generator controls
  const [showGenerator, setShowGenerator] = useState(false);
  const [genKeyword, setGenKeyword] = useState('');
  const [genDifficulty, setGenDifficulty] = useState<'입문' | '표준' | '심화'>('표준');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Essay text & outline state
  const [essayText, setEssayText] = useState('');
  const [showOutline, setShowOutline] = useState(false);
  const [outlineNotes, setOutlineNotes] = useState<Record<number, string>>({});

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Multi-agent SSE execution state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [agentProgress, setAgentProgress] = useState<Partial<Record<AgentId, AgentFeedback>>>({});
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Sync default prompt when track changes
  useEffect(() => {
    const first = CURATED_PROMPTS.find((p) => p.track === selectedTrack);
    if (first) {
      setActivePrompt(first);
      setCustomMode(false);
      setOutlineNotes({});
    }
  }, [selectedTrack]);

  // Timer loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const effectiveTitle = customMode
    ? customTitle.trim() || '자유 논술 과제'
    : activePrompt.title;
  const effectivePromptText = useMemo(() => {
    if (customMode) return customPromptText.trim();
    if (!activePrompt.passages || activePrompt.passages.length === 0) {
      return activePrompt.promptText;
    }
    const passageText = activePrompt.passages
      .map((p) => `[${p.label} - ${p.source}] ${p.text}`)
      .join('\n');
    return `${activePrompt.promptText}\n\n${passageText}`.slice(0, 1480);
  }, [customMode, customPromptText, activePrompt]);

  // Live writing metrics
  const metrics = useMemo(() => {
    const raw = essayText;
    const trimmed = raw.trim();
    const withSpaces = trimmed.length;
    const withoutSpaces = trimmed.replace(/\s+/g, '').length;
    const paragraphs = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0)
      : [];
    const sentences = trimmed
      ? trimmed.split(/[.!?다요죠]\s+|[.!?]$/).filter((s) => s.trim().length > 2)
      : [];
    const wonGoJi = Math.ceil(withSpaces / 200);
    const avgSentenceLen =
      sentences.length > 0 ? Math.round(withSpaces / sentences.length) : 0;

    return {
      withSpaces,
      withoutSpaces,
      paragraphCount: paragraphs.length,
      sentenceCount: sentences.length,
      wonGoJi,
      avgSentenceLen,
      paragraphLengths: paragraphs.map((p) => p.trim().length),
    };
  }, [essayText]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLoadSample = () => {
    const sample = SAMPLE_ESSAY_TEXTS[activePrompt.id];
    if (sample) {
      setEssayText(sample);
      return;
    }
    // Load the closest available sample if current prompt doesn't have a specific one
    if (selectedTrack === 'workplace_report' || selectedTrack === 'career_essay') {
      const workPrompt = CURATED_PROMPTS.find((p) => p.id === 'work-1');
      if (workPrompt) {
        onTrackChange('workplace_report');
        setActivePrompt(workPrompt);
        setCustomMode(false);
        setEssayText(SAMPLE_ESSAY_TEXTS['work-1']);
      }
    } else {
      const examPrompt = CURATED_PROMPTS.find((p) => p.id === 'exam-1');
      if (examPrompt) {
        onTrackChange('student_exam');
        setActivePrompt(examPrompt);
        setCustomMode(false);
        setEssayText(SAMPLE_ESSAY_TEXTS['exam-1']);
      }
    }
  };

  const handleGeneratePrompt = async () => {
    setGenLoading(true);
    setGenError(null);
    try {
      const res = await fetch('/api/agents/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          track: selectedTrack,
          keyword: genKeyword.trim(),
          difficulty: genDifficulty,
          examCategory:
            selectedTrack === 'university' && uniCategory !== '전체'
              ? uniCategory
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '논제 생성에 실패했습니다.');
      }
      const nextPrompt: CuratedPrompt = {
        id: `ai-${Date.now()}`,
        track: selectedTrack,
        difficulty: genDifficulty,
        examCategory: data.examCategory || undefined,
        title: data.title,
        promptText: data.promptText,
        passages: Array.isArray(data.passages) ? data.passages : [],
        recommendedChars: data.recommendedChars || { min: 700, max: 1400 },
        frameworkName: data.frameworkName || '서론-본론-결론',
        frameworkSteps: Array.isArray(data.frameworkSteps) ? data.frameworkSteps : [],
        rubricFocus: Array.isArray(data.rubricFocus) ? data.rubricFocus : [],
      };
      setActivePrompt(nextPrompt);
      setCustomMode(false);
      setShowGenerator(false);
      setOutlineNotes({});
    } catch (err) {
      setGenError(err instanceof Error ? err.message : '논제 생성 중 오류가 발생했습니다.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalysisError(null);
    if (effectivePromptText.length < 5) {
      setAnalysisError('논제 또는 과제를 5자 이상 입력해 주세요.');
      return;
    }
    if (essayText.trim().length < 20) {
      setAnalysisError('원고를 공백 포함 최소 20자 이상 작성해 주세요.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setIsSynthesizing(false);
    setAgentProgress({});
    setTimerRunning(false);

    try {
      const res = await fetch('/api/agents/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          title: effectiveTitle,
          track: selectedTrack,
          promptText: effectivePromptText,
          content: essayText.trim(),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `서버 오류 (${res.status})`);
      }

      if (!res.body) {
        throw new Error('실시간 분석 스트림을 열 수 없습니다.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          const line = chunk.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          const payload = JSON.parse(line.slice(6));

          if (payload.type === 'agent_done' && payload.agentId && payload.agent) {
            setAgentProgress((prev) => ({
              ...prev,
              [payload.agentId]: payload.agent,
            }));
          } else if (payload.type === 'synthesizing') {
            setIsSynthesizing(true);
          } else if (payload.type === 'error') {
            throw new Error(payload.message || '분석 중 오류가 발생했습니다.');
          } else if (payload.type === 'complete' && payload.result) {
            onAnalysisComplete(payload.result as AnalysisResult);
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setAnalysisError(
          err instanceof Error ? err.message : '분석 요청 중 문제가 발생했습니다.'
        );
      }
    } finally {
      setIsAnalyzing(false);
      setIsSynthesizing(false);
    }
  };

  const applyOutlineToDraft = () => {
    const merged = activePrompt.frameworkSteps
      .map((step, idx) => (outlineNotes[idx] || '').trim())
      .filter((t) => t.length > 0)
      .join('\n\n');
    if (!merged) return;
    setEssayText((prev) => (prev.trim() ? `${prev.trim()}\n\n${merged}` : merged));
    setShowOutline(false);
  };

  const lengthState = useMemo(() => {
    if (customMode) return { label: '자유 분량', ok: metrics.withSpaces >= 100 };
    const { min, max } = activePrompt.recommendedChars;
    if (metrics.withSpaces === 0) return { label: `권장 ${min.toLocaleString()}~${max.toLocaleString()}자`, ok: false };
    if (metrics.withSpaces < min) return { label: `${(min - metrics.withSpaces).toLocaleString()}자 추가 권장`, ok: false };
    if (metrics.withSpaces > max) return { label: `${(metrics.withSpaces - max).toLocaleString()}자 축약 권장`, ok: false };
    return { label: '권장 분량 충족', ok: true };
  }, [activePrompt, customMode, metrics.withSpaces]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Track Selector Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900 mb-1">
            논술 훈련 스튜디오
          </h1>
          <p className="text-sm text-slate-600">
            트랙을 선택해 글을 작성하고 4인의 전문 에이전트에게 실시간 장단점 분석을 받아보세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          {TRACKS.map((track) => {
            const active = selectedTrack === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onTrackChange(track.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {track.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Zone: Prompt & Distraction-Free Editor */}
        <div className="lg:col-span-8 space-y-6">
          {/* Prompt Selection Sheet */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{TRACKS.find((t) => t.id === selectedTrack)?.label}</span>
                <span aria-hidden="true">·</span>
                <span>{customMode ? '직접 입력' : `${activePrompt.difficulty} 난이도`}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setShowGenerator((prev) => !prev)}
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  AI 맞춤 논제 출제
                </button>
                <span aria-hidden="true" className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setCustomMode((prev) => !prev)}
                  className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {customMode ? '추천 논제 보기' : '직접 논제 입력'}
                </button>
              </div>
            </div>

            {showGenerator && (
              <div className="mb-5 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="text"
                    value={genKeyword}
                    onChange={(e) => setGenKeyword(e.target.value)}
                    placeholder="관심 키워드 입력 (예: AI 저작권, 저출생, 사내 신규 프로젝트)"
                    className="sm:col-span-7 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <select
                    value={genDifficulty}
                    onChange={(e) => setGenDifficulty(e.target.value as '입문' | '표준' | '심화')}
                    className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="입문">입문</option>
                    <option value="표준">표준</option>
                    <option value="심화">심화</option>
                  </select>
                  <button
                    type="button"
                    disabled={genLoading}
                    onClick={handleGeneratePrompt}
                    className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {genLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : '출제하기'}
                  </button>
                </div>
                {genError && (
                  <p className="text-xs text-red-700">{genError}</p>
                )}
              </div>
            )}

            {customMode ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  maxLength={140}
                  placeholder="과제 또는 보고서 제목"
                  className="w-full px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <textarea
                  value={customPromptText}
                  onChange={(e) => setCustomPromptText(e.target.value)}
                  maxLength={1500}
                  rows={3}
                  placeholder="평가받고 싶은 논제, 질문, 또는 작성 목적(예: 팀장님께 신규 마케팅 예산 증액을 설득하는 1페이지 보고서)을 입력하세요."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            ) : (
              <div>
                {selectedTrack === 'university' && (
                  <div className="mb-4 pb-3 border-b border-slate-100">
                    <p className="text-[11px] text-slate-500 mb-2">
                      입시·학술 출제 경향 필터
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {UNIVERSITY_EXAM_CATEGORIES.map((cat) => {
                        const isSelected = uniCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setUniCategory(cat);
                              const matches =
                                cat === '전체'
                                  ? CURATED_PROMPTS.filter((p) => p.track === 'university')
                                  : CURATED_PROMPTS.filter(
                                      (p) => p.track === 'university' && p.examCategory === cat
                                    );
                              if (matches.length > 0) {
                                setActivePrompt(matches[0]);
                                setOutlineNotes({});
                              }
                            }}
                            className={`text-xs px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isSelected
                                ? 'bg-slate-900 text-white font-medium'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 mb-4">
                  {trackPrompts.map((p) => {
                    const selected = activePrompt.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActivePrompt(p);
                          setOutlineNotes({});
                        }}
                        className={`text-xs px-3 py-1.5 rounded-md border transition-colors cursor-pointer text-left ${
                          selected
                            ? 'bg-blue-50 border-blue-200 text-blue-800 font-medium'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {p.title}
                      </button>
                    );
                  })}
                </div>
                {activePrompt.examCategory && (
                  <p className="text-xs text-blue-700 mb-1">
                    {activePrompt.examCategory} · {activePrompt.difficulty}
                  </p>
                )}
                <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-2">
                  {activePrompt.title}
                </h2>
                <p className="text-sm text-slate-700 leading-[1.75]">
                  {activePrompt.promptText}
                </p>

                {activePrompt.passages && activePrompt.passages.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activePrompt.passages.map((passage) => (
                      <div
                        key={passage.label}
                        className="p-4 bg-[#fcfcfd] border border-slate-200 rounded-lg"
                      >
                        <p className="text-xs font-medium text-slate-500 mb-2">
                          {passage.label} · {passage.source}
                        </p>
                        <p className="font-editorial text-[13.5px] leading-[1.8] text-slate-800">
                          {passage.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Outline Builder Toggle */}
          {!customMode && activePrompt.frameworkSteps.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowOutline((prev) => !prev)}
                className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-slate-900">
                    글쓰기 설계 노트 ({activePrompt.frameworkName})
                  </span>
                </div>
                {showOutline ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showOutline && (
                <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-4">
                  {activePrompt.frameworkSteps.map((step, idx) => (
                    <div key={step.label}>
                      <label className="block text-xs font-medium text-slate-800 mb-1">
                        {step.label}
                        <span className="font-normal text-slate-500 ml-2">
                          {step.guide}
                        </span>
                      </label>
                      <textarea
                        rows={2}
                        value={outlineNotes[idx] || ''}
                        onChange={(e) =>
                          setOutlineNotes((prev) => ({
                            ...prev,
                            [idx]: e.target.value,
                          }))
                        }
                        placeholder="핵심 키워드나 첫 문장을 미리 정리해 보세요."
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                      />
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={applyOutlineToDraft}
                      className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      초안을 원고 작성창으로 가져오기
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Main Essay Editor */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="font-medium text-slate-800">원고 작성</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {metrics.withSpaces.toLocaleString()}자 (공백 제외 {metrics.withoutSpaces.toLocaleString()}자)
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  원고지 약 {metrics.wonGoJi}매
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="text-xs font-medium text-slate-600 hover:text-blue-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  예시 원고 불러오기
                </button>
                <span aria-hidden="true" className="text-slate-300">|</span>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatTime(elapsedSeconds)}</span>
                  <button
                    type="button"
                    aria-label={timerRunning ? '타이머 일시정지' : '타이머 시작'}
                    onClick={() => setTimerRunning((prev) => !prev)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="타이머 초기화"
                    onClick={() => {
                      setTimerRunning(false);
                      setElapsedSeconds(0);
                    }}
                    className="p-1 rounded hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <textarea
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              maxLength={12000}
              rows={15}
              placeholder="이곳에 논술 답안, 레포트, 기획안, 또는 자기소개서를 자유롭게 작성하거나 붙여 넣어 주세요. 문단은 빈 줄(엔터 두 번)로 구분하면 구조 진단 정확도가 높아집니다."
              className="w-full p-4 text-[15px] leading-[1.85] text-slate-900 bg-[#fcfcfd] border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-editorial resize-y"
            />

            {analysisError && (
              <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{analysisError}</span>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                {lengthState.label} · 문단 {metrics.paragraphCount}개 · 문장 {metrics.sentenceCount}개
              </p>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    멀티에이전트 분석 중
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    AI 멀티에이전트 분석 요청
                  </>
                )}
              </button>
            </div>
          </section>
        </div>

        {/* Right Zone: Live Structural Check & Multi-Agent Progress */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Active Multi-Agent Execution Panel */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">
              {isAnalyzing ? '실시간 에이전트 교차 심사' : '심사 에이전트 구성'}
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              {isAnalyzing
                ? '4인의 에이전트가 독립 분석을 마치는 즉시 수석 코치가 총평을 생성합니다.'
                : '원고 제출 시 아래 5단계 분석 파이프라인이 병렬로 가동됩니다.'}
            </p>

            <div className="divide-y divide-slate-100">
              {AGENT_ROLES.map((agent) => {
                const done = agentProgress[agent.id];
                return (
                  <div key={agent.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-medium text-slate-900">
                        {agent.name}
                      </span>
                      {done ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {done.score}점
                        </span>
                      ) : isAnalyzing ? (
                        <span className="inline-flex items-center gap-1 text-xs text-blue-700 shrink-0">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          분석 중
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 shrink-0">대기</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {done ? done.verdict : agent.focus}
                    </p>
                  </div>
                );
              })}

              <div className="py-3.5 last:pb-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-medium text-slate-900">
                    수석 코치 종합 에이전트
                  </span>
                  {isSynthesizing ? (
                    <span className="inline-flex items-center gap-1 text-xs text-blue-700 shrink-0">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      종합 중
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 shrink-0">대기</span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  강점·약점 압축, 모범 단락 리라이팅 및 집중 훈련 드릴 설계
                </p>
              </div>
            </div>
          </section>

          {/* Rubric Focus & Live Paragraph Balance */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {!customMode && activePrompt.rubricFocus.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  이 논제의 핵심 평가 포인트
                </h3>
                <ul className="space-y-2">
                  {activePrompt.rubricFocus.map((item) => (
                    <li
                      key={item}
                      className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed"
                    >
                      <span className="text-blue-700 font-mono mt-px">-</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={!customMode ? 'pt-5 border-t border-slate-100' : ''}>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                실시간 문단 균형 점검
              </h3>
              {metrics.paragraphCount === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  글을 작성하기 시작하면 문단별 분량 비중과 평균 문장 길이를 자동으로 계산합니다.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {metrics.paragraphLengths.slice(0, 6).map((len, idx) => {
                      const pct =
                        metrics.withSpaces > 0
                          ? Math.min(100, Math.round((len / metrics.withSpaces) * 100))
                          : 0;
                      return (
                        <div key={idx}>
                          <div className="flex justify-between text-xs text-slate-600 mb-1 tabular-nums">
                            <span>{idx + 1}문단</span>
                            <span className="font-mono">
                              {len}자 ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-700 rounded-full transition-all duration-150"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-xs text-slate-500 pt-1 tabular-nums">
                    평균 문장 길이 {metrics.avgSentenceLen}자
                    {metrics.avgSentenceLen > 85
                      ? ' · 만연체 주의 (문장을 짧게 나누어 보세요)'
                      : metrics.avgSentenceLen > 0
                        ? ' · 읽기 적절한 호흡입니다'
                        : ''}
                  </p>
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
