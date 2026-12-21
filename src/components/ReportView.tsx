import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquare,
  Printer,
  Send,
  Wand2,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { COMPETENCY_META, TRACK_LABEL_MAP } from '../data/tracks';
import {
  createTrainingDrill,
  listCoachMessages,
  saveCoachMessage,
} from '../lib/firestoreService';
import {
  AgentId,
  AnalysisResult,
  CoachMessageItem,
  CompetencyKey,
  SavedEssayRecord,
} from '../types';

interface ReportViewProps {
  analysis: AnalysisResult | SavedEssayRecord | null;
  isSaved: boolean;
  isSaving: boolean;
  saveError: string | null;
  onSaveEssay: () => Promise<void>;
  onBackToStudio: () => void;
  onOpenHistory: () => void;
  onDrillAdded: () => void;
}

export function ReportView({
  analysis,
  isSaved,
  isSaving,
  saveError,
  onSaveEssay,
  onBackToStudio,
  onOpenHistory,
  onDrillAdded,
}: ReportViewProps) {
  const { user, signIn } = useAuth();
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>('logic');
  const [copied, setCopied] = useState(false);

  // Drill creation feedback
  const [addingDrill, setAddingDrill] = useState(false);
  const [drillAdded, setDrillAdded] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);

  // Interactive paragraph polish state
  const [polishInput, setPolishInput] = useState('');
  const [polishGoal, setPolishGoal] = useState('간결하고 설득력 있게');
  const [polishLoading, setPolishLoading] = useState(false);
  const [polishResult, setPolishResult] = useState<{ revised: string; explanation: string } | null>(null);
  const [polishError, setPolishError] = useState<string | null>(null);

  // Coach chat state
  const [messages, setMessages] = useState<CoachMessageItem[]>([]);
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const savedEssayId =
    analysis && 'id' in analysis && typeof analysis.id === 'string' ? analysis.id : null;

  useEffect(() => {
    setDrillAdded(false);
    setDrillError(null);
    setPolishResult(null);
    setPolishError(null);
    setChatError(null);
    setSelectedAgentId('logic');

    if (analysis) {
      setPolishInput(analysis.content.split(/\n\s*\n/)[0]?.slice(0, 600) || '');
    }

    if (user && savedEssayId) {
      listCoachMessages(user.uid, savedEssayId)
        .then((loaded) => setMessages(loaded))
        .catch(() => setMessages([]));
    } else {
      setMessages([]);
    }
  }, [savedEssayId, analysis?.title, user]);

  if (!analysis) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="font-editorial text-2xl font-semibold text-slate-900 mb-3">
          아직 분석된 리포트가 없습니다
        </h1>
        <p className="text-sm text-slate-600 mb-8">
          논술 스튜디오에서 원고를 작성하고 멀티에이전트 분석을 요청하거나, 성장 기록에서 이전 리포트를 열어보세요.
        </p>
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onBackToStudio}
            className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
          >
            논술 스튜디오로 이동
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            성장 기록 보기
          </button>
        </div>
      </div>
    );
  }

  const radarData = (Object.keys(COMPETENCY_META) as CompetencyKey[]).map((key) => ({
    subject: COMPETENCY_META[key].label,
    score: analysis.scores[key] ?? 0,
    fullMark: 100,
  }));

  const activeAgent =
    analysis.report.agents.find((a) => a.agentId === selectedAgentId) ||
    analysis.report.agents[0];

  const handleCopyReport = async () => {
    const summaryText = [
      `[논리정원 분석 리포트] ${analysis.title}`,
      `트랙: ${TRACK_LABEL_MAP[analysis.track]} / 종합 점수: ${analysis.overallScore}점 (${analysis.gradeLabel})`,
      '',
      `[수석 코치 총평]`,
      analysis.report.masterSummary,
      '',
      `[핵심 강점]`,
      ...analysis.strengths.map((s) => `- ${s}`),
      '',
      `[우선 보완 약점]`,
      ...analysis.weaknesses.map((w) => `- ${w}`),
      '',
      `[집중 훈련 미션]`,
      `${analysis.report.nextDrill.title}: ${analysis.report.nextDrill.instruction}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleAddDrill = async () => {
    if (!user) {
      await signIn();
      return;
    }
    setAddingDrill(true);
    setDrillError(null);
    try {
      await createTrainingDrill(user.uid, {
        essayId: savedEssayId || undefined,
        category: analysis.report.nextDrill.category,
        title: analysis.report.nextDrill.title,
        instruction: analysis.report.nextDrill.instruction,
      });
      setDrillAdded(true);
      onDrillAdded();
    } catch (err) {
      setDrillError(
        err instanceof Error ? err.message : '드릴 저장 중 오류가 발생했습니다.'
      );
    } finally {
      setAddingDrill(false);
    }
  };

  const handlePolish = async () => {
    if (polishInput.trim().length < 10) {
      setPolishError('윤문할 문장을 10자 이상 입력해 주세요.');
      return;
    }
    setPolishLoading(true);
    setPolishError(null);
    try {
      const res = await fetch('/api/agents/rewrite-sentence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          track: analysis.track,
          originalText: polishInput.trim(),
          goal: polishGoal,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '윤문 요청 실패');
      setPolishResult(data);
    } catch (err) {
      setPolishError(err instanceof Error ? err.message : '윤문 중 오류가 발생했습니다.');
    } finally {
      setPolishLoading(false);
    }
  };

  const handleSendQuestion = async () => {
    const q = question.trim();
    if (q.length < 2) return;
    setChatLoading(true);
    setChatError(null);

    const tempUserMsg: CoachMessageItem = {
      id: `local-u-${Date.now()}`,
      role: 'user',
      text: q,
      createdAtMs: Date.now(),
    };
    const nextHistory = [...messages, tempUserMsg];
    setMessages(nextHistory);
    setQuestion('');

    try {
      if (user && savedEssayId) {
        await saveCoachMessage(user.uid, savedEssayId, 'user', q);
      }

      const res = await fetch('/api/agents/coach-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          track: analysis.track,
          promptText: analysis.promptText,
          essayText: analysis.content,
          masterSummary: analysis.report.masterSummary,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          question: q,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '답변 생성 실패');

      const assistantText = String(data.reply || '');
      const tempAssistantMsg: CoachMessageItem = {
        id: `local-a-${Date.now()}`,
        role: 'assistant',
        text: assistantText,
        createdAtMs: Date.now(),
      };
      setMessages((prev) => [...prev, tempAssistantMsg]);

      if (user && savedEssayId) {
        await saveCoachMessage(user.uid, savedEssayId, 'assistant', assistantText);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : '질문 처리 중 오류가 발생했습니다.');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Top Action Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <button
            type="button"
            onClick={onBackToStudio}
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            스튜디오로 돌아가기
          </button>
          <p className="text-xs text-slate-500 mb-1.5">
            {TRACK_LABEL_MAP[analysis.track]} · {analysis.charCount.toLocaleString()}자 (공백 포함)
          </p>
          <h1 className="font-editorial text-2xl lg:text-3xl font-semibold text-slate-900 text-balance">
            {analysis.title}
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? '복사 완료' : '리포트 복사'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            인쇄
          </button>
          {isSaved ? (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              저장 완료
            </button>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveEssay}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {user ? '성장 기록에 저장' : '로그인하고 기록 저장'}
            </button>
          )}
        </div>
      </div>

      {saveError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {saveError}
        </div>
      )}

      {/* Score Overview + Master Coach Synthesis */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">종합 역량 평가</p>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-4xl font-semibold text-slate-900 tabular-nums">
                  {analysis.overallScore}
                </span>
                <span className="text-sm text-slate-500">/ 100 · {analysis.gradeLabel}</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#334155', fontSize: 12 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickCount={5}
                />
                <Radar
                  name="역량 점수"
                  dataKey="score"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  fill="#1d4ed8"
                  fillOpacity={0.14}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-5 gap-2 pt-4 border-t border-slate-100 text-center">
            {(Object.keys(COMPETENCY_META) as CompetencyKey[]).map((key) => (
              <div key={key}>
                <p className="text-[11px] text-slate-500 mb-0.5 whitespace-nowrap">
                  {COMPETENCY_META[key].label.split(' ')[0]}
                </p>
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {analysis.scores[key]}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 lg:p-8 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-slate-900 mb-3">
              수석 코치 종합 총평
            </h2>
            <p className="text-[15px] text-slate-700 leading-[1.8] whitespace-pre-line">
              {analysis.report.masterSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 mb-3">
                <CheckCircle2 className="w-4 h-4" />
                핵심 강점
              </h3>
              <ul className="space-y-2.5">
                {analysis.strengths.map((item, idx) => (
                  <li key={idx} className="text-sm text-slate-700 leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 mb-3">
                <AlertTriangle className="w-4 h-4" />
                우선 보완할 약점
              </h3>
              <ul className="space-y-2.5">
                {analysis.weaknesses.map((item, idx) => (
                  <li key={idx} className="text-sm text-slate-700 leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Agent Deep Dive Tabs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-slate-900 mb-1">
              에이전트 4인 심층 진단
            </h2>
            <p className="text-xs text-slate-500">
              각 에이전트 탭을 눌러 세부 평가 근거와 실행 전략을 확인하세요.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {analysis.report.agents.map((agent) => {
              const active = activeAgent?.agentId === agent.agentId;
              return (
                <button
                  key={agent.agentId}
                  type="button"
                  onClick={() => setSelectedAgentId(agent.agentId)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {agent.agentName.replace(' 에이전트', '')} · {agent.score}
                </button>
              );
            })}
          </div>
        </div>

        {activeAgent && (
          <div className="pt-4 border-t border-slate-100 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {activeAgent.agentName}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeAgent.roleTitle} · 한 줄 판정: {activeAgent.verdict}
                </p>
              </div>
              <span className="font-mono text-2xl font-semibold text-blue-700 tabular-nums">
                {activeAgent.score}점
              </span>
            </div>

            <p className="text-sm text-slate-700 leading-[1.8]">
              {activeAgent.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              <div>
                <h4 className="text-xs font-semibold text-emerald-800 mb-2.5">
                  이 관점에서의 강점
                </h4>
                <ul className="space-y-2">
                  {activeAgent.strengths.map((s, i) => (
                    <li key={i} className="text-sm text-slate-700 leading-relaxed flex gap-2">
                      <span className="text-emerald-700 font-mono">+</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-amber-800 mb-2.5">
                  이 관점에서의 보완점
                </h4>
                <ul className="space-y-2">
                  {activeAgent.weaknesses.map((w, i) => (
                    <li key={i} className="text-sm text-slate-700 leading-relaxed flex gap-2">
                      <span className="text-amber-700 font-mono">−</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs font-semibold text-slate-800 mb-1">
                바로 적용할 퇴고 전략
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {activeAgent.actionTip}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Sentence-by-Sentence Rewrites & Sample Revision */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
          <h2 className="font-editorial text-xl font-semibold text-slate-900 mb-1">
            문장별 윤문 제안
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            원문에서 설득력과 가독성을 크게 높일 수 있는 핵심 문장을 비교합니다.
          </p>

          {analysis.report.sentenceRewrites.length === 0 ? (
            <p className="text-sm text-slate-500">제안된 개별 문장 교정 내역이 없습니다.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {analysis.report.sentenceRewrites.map((rw, idx) => (
                <div key={idx} className="py-5 first:pt-0 last:pb-0 space-y-2.5">
                  <p className="text-xs text-slate-500">
                    교정 {idx + 1} · {rw.category}
                  </p>
                  <div className="p-3 bg-slate-50 rounded-lg text-sm text-slate-600 leading-relaxed">
                    <span className="font-medium text-slate-500 mr-2">원문</span>
                    {rw.original}
                  </div>
                  <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-lg text-sm text-slate-900 leading-relaxed">
                    <span className="font-medium text-blue-800 mr-2">개선</span>
                    {rw.revised}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rw.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-2">
              모범 리라이팅 단락 예시
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              가장 아쉬웠던 핵심 문단을 보완 방향에 맞춰 재구성한 참고 예시입니다.
            </p>
            <p className="font-editorial text-[14.5px] leading-[1.9] text-slate-800 whitespace-pre-line bg-[#fcfcfd] border border-slate-200 rounded-lg p-4">
              {analysis.report.sampleRevision}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="text-xs text-blue-700 font-medium mb-1">
              맞춤 집중 훈련 미션 · {COMPETENCY_META[analysis.report.nextDrill.category].label}
            </p>
            <h3 className="text-base font-semibold text-slate-900 mb-2">
              {analysis.report.nextDrill.title}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              {analysis.report.nextDrill.instruction}
            </p>
            {drillError && (
              <p className="text-xs text-red-700 mb-3">{drillError}</p>
            )}
            <button
              type="button"
              disabled={addingDrill || drillAdded}
              onClick={handleAddDrill}
              className="no-print w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {drillAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  훈련 목록에 저장됨
                </>
              ) : addingDrill ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4" />
                  {user ? '이 미션을 내 훈련 목록에 추가' : '로그인하고 훈련 미션 저장'}
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Polish Lab & Coach Chat */}
      <section className="no-print grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">
              실시간 문단 다듬기 연습
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            직접 고쳐 쓴 문단이나 아쉬운 문장을 넣고 원하는 방향을 선택해 즉시 비교해 보세요.
          </p>
          <textarea
            rows={4}
            value={polishInput}
            onChange={(e) => setPolishInput(e.target.value)}
            maxLength={2000}
            className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white leading-relaxed"
          />
          <div className="flex flex-wrap items-center gap-2">
            {['간결하고 설득력 있게', '두괄식 보고서 문체로', '학술적이고 객관적으로', '감정 배제·논리 강화'].map(
              (goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setPolishGoal(goal)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    polishGoal === goal
                      ? 'bg-blue-50 border-blue-200 text-blue-800 font-medium'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {goal}
                </button>
              )
            )}
          </div>
          {polishError && <p className="text-xs text-red-700">{polishError}</p>}
          <button
            type="button"
            disabled={polishLoading}
            onClick={handlePolish}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {polishLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            문장 다듬기 실행
          </button>

          {polishResult && (
            <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-lg space-y-2">
              <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-line">
                {polishResult.revised}
              </p>
              <p className="text-xs text-slate-600 pt-2 border-t border-blue-100">
                {polishResult.explanation}
              </p>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare className="w-4 h-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">
              AI 수석 코치에게 후속 질문
            </h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            반론 처리 방법, 더 좋은 근거 예시, 문단 배치 등 궁금한 점을 직접 물어보세요.
          </p>

          <div className="flex-1 min-h-[200px] max-h-[320px] overflow-y-auto space-y-3 mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                예시 질문: "둘째 문단의 근거가 약하다고 했는데 어떤 통계나 사례를 넣으면 좋을까요?"
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-lg text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-slate-900 text-white ml-8'
                      : 'bg-white border border-slate-200 text-slate-800 mr-6'
                  }`}
                >
                  {m.text}
                </div>
              ))
            )}
            {chatLoading && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-500 p-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                답변 작성 중
              </div>
            )}
          </div>

          {chatError && <p className="text-xs text-red-700 mb-2">{chatError}</p>}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendQuestion();
                }
              }}
              maxLength={1000}
              placeholder="피드백에 대해 추가 질문을 입력하세요"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="button"
              disabled={chatLoading || question.trim().length < 2}
              onClick={handleSendQuestion}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
