import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  LogOut,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { COMPETENCY_META, TRACK_LABEL_MAP, TRACKS } from '../data/tracks';
import {
  deleteTrainingDrill,
  deleteUserEssay,
  listUserDrills,
  listUserEssays,
  updateTrainingDrill,
} from '../lib/firestoreService';
import { CompetencyKey, LearnerTrack, SavedEssayRecord, TrainingDrill } from '../types';

interface HistoryViewProps {
  refreshToken: number;
  onOpenEssay: (essay: SavedEssayRecord) => void;
  onOpenStudio: () => void;
}

export function HistoryView({ refreshToken, onOpenEssay, onOpenStudio }: HistoryViewProps) {
  const { user, profile, authReady, authError, signIn, signOutUser, savePreferences } = useAuth();

  const [essays, setEssays] = useState<SavedEssayRecord[]>([]);
  const [drills, setDrills] = useState<TrainingDrill[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filter state
  const [trackFilter, setTrackFilter] = useState<LearnerTrack | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Preferences form
  const [displayName, setDisplayName] = useState('');
  const [prefTrack, setPrefTrack] = useState<LearnerTrack>('student_exam');
  const [goalStatement, setGoalStatement] = useState('');
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefMessage, setPrefMessage] = useState<string | null>(null);

  // Drill note drafts
  const [drillNotes, setDrillNotes] = useState<Record<string, string>>({});
  const [drillBusyId, setDrillBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPrefTrack(profile.learnerTrack);
      setGoalStatement(profile.goalStatement);
    }
  }, [profile]);

  useEffect(() => {
    if (!authReady || !user) {
      setEssays([]);
      setDrills([]);
      return;
    }
    setLoading(true);
    setLoadError(null);
    Promise.all([listUserEssays(user.uid), listUserDrills(user.uid)])
      .then(([loadedEssays, loadedDrills]) => {
        setEssays(loadedEssays);
        setDrills(loadedDrills);
        const initialNotes: Record<string, string> = {};
        loadedDrills.forEach((d) => {
          initialNotes[d.id] = d.learnerNote || '';
        });
        setDrillNotes(initialNotes);
      })
      .catch((err) => {
        console.error(err);
        setLoadError('저장된 기록을 불러오는 중 문제가 발생했습니다.');
      })
      .finally(() => setLoading(false));
  }, [authReady, user, refreshToken]);

  const filteredEssays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return essays.filter((e) => {
      if (trackFilter !== 'all' && e.track !== trackFilter) return false;
      if (q && !e.title.toLowerCase().includes(q) && !e.promptText.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [essays, trackFilter, searchQuery]);

  const trendData = useMemo(() => {
    return [...essays]
      .slice(0, 12)
      .reverse()
      .map((e, idx) => ({
        name: `${idx + 1}회`,
        total: e.overallScore,
        logic: e.scores.logic,
        evidence: e.scores.evidence,
        expression: e.scores.expression,
      }));
  }, [essays]);

  const competencyAverages = useMemo(() => {
    if (essays.length === 0) return [];
    const keys: CompetencyKey[] = ['logic', 'evidence', 'expression', 'persuasion', 'alignment'];
    return keys
      .map((key) => {
        const sum = essays.reduce((acc, e) => acc + (e.scores[key] || 0), 0);
        return {
          key,
          label: COMPETENCY_META[key].label,
          avg: Math.round(sum / essays.length),
        };
      })
      .sort((a, b) => b.avg - a.avg);
  }, [essays]);

  const handleSavePrefs = async () => {
    setPrefSaving(true);
    setPrefMessage(null);
    try {
      await savePreferences({
        displayName: displayName.trim() || '학습자',
        learnerTrack: prefTrack,
        goalStatement: goalStatement.trim(),
      });
      setPrefMessage('학습 목표가 저장되었습니다.');
      window.setTimeout(() => setPrefMessage(null), 2500);
    } catch {
      setPrefMessage('저장 중 오류가 발생했습니다.');
    } finally {
      setPrefSaving(false);
    }
  };

  const handleDeleteEssay = async (essayId: string) => {
    if (!user) return;
    try {
      await deleteUserEssay(user.uid, essayId);
      setEssays((prev) => prev.filter((e) => e.id !== essayId));
    } catch (err) {
      console.error(err);
      setLoadError('답안 삭제 중 문제가 발생했습니다.');
    }
  };

  const handleCompleteDrill = async (drill: TrainingDrill) => {
    if (!user || drill.status === 'completed') return;
    setDrillBusyId(drill.id);
    try {
      const note = drillNotes[drill.id] || '';
      await updateTrainingDrill(user.uid, drill.id, note, 'completed');
      setDrills((prev) =>
        prev.map((d) =>
          d.id === drill.id ? { ...d, learnerNote: note, status: 'completed' } : d
        )
      );
    } catch (err) {
      console.error(err);
      setLoadError('훈련 미션 저장 중 문제가 발생했습니다.');
    } finally {
      setDrillBusyId(null);
    }
  };

  const handleDeleteDrill = async (drillId: string) => {
    if (!user) return;
    try {
      await deleteTrainingDrill(user.uid, drillId);
      setDrills((prev) => prev.filter((d) => d.id !== drillId));
    } catch (err) {
      console.error(err);
      setLoadError('훈련 미션 삭제 중 문제가 발생했습니다.');
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h1 className="font-editorial text-2xl font-semibold text-slate-900 mb-3">
            나만의 논술 성장 기록을 시작하세요
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto mb-8">
            Google 계정으로 로그인하면 작성한 모든 논술 답안, AI 멀티에이전트 장단점 리포트,
            점수 성장 그래프와 집중 훈련 드릴이 안전하게 저장됩니다.
          </p>
          {authError && (
            <p className="text-xs text-red-700 mb-4">{authError}</p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={signIn}
              className="px-6 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Google 계정으로 로그인
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              로그인 없이 바로 글쓰기
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            {profile?.displayName || '학습자'} · {TRACK_LABEL_MAP[profile?.learnerTrack || 'student_exam']}
          </p>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900">
            성장 기록 및 역량 추적
          </h1>
        </div>
        <button
          type="button"
          onClick={signOutUser}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          로그아웃
        </button>
      </div>

      {loadError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {loadError}
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs text-slate-500 mb-2">누적 분석 원고</p>
          <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {essays.length}
            <span className="text-sm font-sans font-normal text-slate-500 ml-1">편</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs text-slate-500 mb-2">최근 평균 점수</p>
          <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {essays.length > 0
              ? Math.round(essays.reduce((s, e) => s + e.overallScore, 0) / essays.length)
              : '-'}
            {essays.length > 0 && (
              <span className="text-sm font-sans font-normal text-slate-500 ml-1">점</span>
            )}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs text-slate-500 mb-2">완료한 집중 훈련</p>
          <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {drills.filter((d) => d.status === 'completed').length}
            <span className="text-sm font-sans font-normal text-slate-500 ml-1">
              / {drills.length}
            </span>
          </p>
        </div>
      </section>

      {/* Growth Trend Chart & Competency Profile */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-1">
            회차별 점수 성장 추이
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            종합 점수와 논리·근거·표현 역량의 변화를 시간 순으로 확인합니다.
          </p>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          ) : trendData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <p className="text-sm text-slate-500 mb-4">
                아직 저장된 논술 리포트가 없습니다.
              </p>
              <button
                type="button"
                onClick={onOpenStudio}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                첫 번째 논술 작성하기
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="종합"
                    stroke="#1d4ed8"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="logic"
                    name="논리"
                    stroke="#0f766e"
                    strokeWidth={1.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="evidence"
                    name="근거"
                    stroke="#b45309"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-1">
              누적 역량 강약점
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              저장된 모든 리포트를 기준으로 평균 순위를 산출했습니다.
            </p>
            {competencyAverages.length === 0 ? (
              <p className="text-sm text-slate-500">데이터가 쌓이면 자동으로 분석됩니다.</p>
            ) : (
              <div className="space-y-3.5">
                {competencyAverages.map((item, idx) => (
                  <div key={item.key}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-700 font-medium">
                        {item.label}
                        {idx === 0 && (
                          <span className="text-emerald-700 font-normal ml-1.5">강점</span>
                        )}
                        {idx === competencyAverages.length - 1 && (
                          <span className="text-amber-700 font-normal ml-1.5">보완</span>
                        )}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {item.avg}점
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          idx === competencyAverages.length - 1 ? 'bg-amber-600' : 'bg-blue-700'
                        }`}
                        style={{ width: `${item.avg}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Saved Essays History Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <h2 className="font-editorial text-lg font-semibold text-slate-900">
            저장된 논술 리포트
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="제목 검색"
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as LearnerTrack | 'all')}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">전체 트랙</option>
              {TRACKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredEssays.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            조건에 맞는 저장된 리포트가 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 text-left">
                  <th className="py-2.5 pr-4 font-medium">제목</th>
                  <th className="py-2.5 px-3 font-medium">트랙</th>
                  <th className="py-2.5 px-3 font-medium text-right">분량</th>
                  <th className="py-2.5 px-3 font-medium text-right">종합 점수</th>
                  <th className="py-2.5 px-3 font-medium text-right">작성일</th>
                  <th className="py-2.5 pl-3 font-medium text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEssays.map((essay) => (
                  <tr key={essay.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 pr-4">
                      <button
                        type="button"
                        onClick={() => onOpenEssay(essay)}
                        className="text-left font-medium text-slate-900 hover:text-blue-700 cursor-pointer"
                      >
                        {essay.title}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {TRACK_LABEL_MAP[essay.track]}
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono text-slate-600 text-right tabular-nums whitespace-nowrap">
                      {essay.charCount.toLocaleString()}자
                    </td>
                    <td className="py-3.5 px-3 text-sm font-mono font-semibold text-slate-900 text-right tabular-nums whitespace-nowrap">
                      {essay.overallScore}점
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono text-slate-500 text-right tabular-nums whitespace-nowrap">
                      {new Date(essay.createdAtMs).toLocaleDateString('ko-KR')}
                    </td>
                    <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label="리포트 삭제"
                        onClick={() => handleDeleteEssay(essay.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Targeted Drills & Preferences */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-1">
            약점 집중 훈련 미션
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            리포트에서 저장한 보완 과제를 직접 작성해 완료 처리할 수 있습니다.
          </p>

          {drills.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              저장된 훈련 미션이 없습니다. 분석 리포트 하단에서 맞춤 미션을 추가해 보세요.
            </p>
          ) : (
            <div className="space-y-4">
              {drills.map((drill) => {
                const done = drill.status === 'completed';
                return (
                  <div
                    key={drill.id}
                    className="p-4 border border-slate-200 rounded-lg bg-[#fcfcfd] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 mb-0.5">
                          {COMPETENCY_META[drill.category].label} · {done ? '완료됨' : '진행 중'}
                        </p>
                        <h3 className="text-sm font-semibold text-slate-900">{drill.title}</h3>
                      </div>
                      <button
                        type="button"
                        aria-label="미션 삭제"
                        onClick={() => handleDeleteDrill(drill.id)}
                        className="p-1 text-slate-400 hover:text-red-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{drill.instruction}</p>
                    <textarea
                      rows={2}
                      disabled={done}
                      value={drillNotes[drill.id] ?? drill.learnerNote}
                      onChange={(e) =>
                        setDrillNotes((prev) => ({ ...prev, [drill.id]: e.target.value }))
                      }
                      placeholder="개선해 쓴 핵심 문장이나 메모를 남겨 보세요."
                      className="w-full p-2.5 text-sm bg-white border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    {done ? (
                      <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        훈련 완료
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={drillBusyId === drill.id}
                        onClick={() => handleCompleteDrill(drill)}
                        className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                      >
                        {drillBusyId === drill.id ? '저장 중...' : '연습 저장 및 완료 처리'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-slate-900">
            학습 목표 설정
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">표시 이름</label>
            <input
              type="text"
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">주요 훈련 트랙</label>
            <select
              value={prefTrack}
              onChange={(e) => setPrefTrack(e.target.value as LearnerTrack)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {TRACKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">나의 글쓰기 목표</label>
            <textarea
              rows={3}
              maxLength={200}
              value={goalStatement}
              onChange={(e) => setGoalStatement(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          {prefMessage && <p className="text-xs text-blue-700">{prefMessage}</p>}
          <button
            type="button"
            disabled={prefSaving}
            onClick={handleSavePrefs}
            className="w-full py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
          >
            {prefSaving ? '저장 중...' : '목표 저장하기'}
          </button>
        </div>
      </section>
    </div>
  );
}
