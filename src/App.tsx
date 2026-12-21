/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuideView } from './components/GuideView';
import { HistoryView } from './components/HistoryView';
import { LandingView } from './components/LandingView';
import { ReportView } from './components/ReportView';
import { StudioView } from './components/StudioView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { saveEssayEvaluation } from './lib/firestoreService';
import { AnalysisResult, LearnerTrack, SavedEssayRecord } from './types';

type AppView = 'home' | 'studio' | 'guide' | 'report' | 'history';

function AppShell() {
  const { user, profile, signIn, refreshProfile } = useAuth();
  const [view, setView] = useState<AppView>('home');
  const [selectedTrack, setSelectedTrack] = useState<LearnerTrack>('student_exam');

  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | SavedEssayRecord | null>(
    null
  );
  const [isCurrentSaved, setIsCurrentSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);

  const navigate = (next: AppView) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartTrack = (track: LearnerTrack) => {
    setSelectedTrack(track);
    navigate('studio');
  };

  const handleAnalysisComplete = async (result: AnalysisResult) => {
    setCurrentAnalysis(result);
    setSaveError(null);
    setIsCurrentSaved(false);
    navigate('report');

    // Automatically save to Firestore if the learner is signed in
    if (user && profile) {
      setIsSaving(true);
      try {
        const saved = await saveEssayEvaluation(user.uid, result, profile);
        setCurrentAnalysis(saved);
        setIsCurrentSaved(true);
        setHistoryRefreshToken((n) => n + 1);
        await refreshProfile();
      } catch (err) {
        console.error(err);
        setSaveError('리포트 자동 저장에 실패했습니다. 잠시 후 다시 저장 버튼을 눌러 주세요.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleManualSave = async () => {
    if (!currentAnalysis || isCurrentSaved) return;
    if (!user) {
      await signIn();
      return;
    }
    if (!profile) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const saved = await saveEssayEvaluation(user.uid, currentAnalysis, profile);
      setCurrentAnalysis(saved);
      setIsCurrentSaved(true);
      setHistoryRefreshToken((n) => n + 1);
      await refreshProfile();
    } catch (err) {
      console.error(err);
      setSaveError('리포트 저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenSavedEssay = (essay: SavedEssayRecord) => {
    setCurrentAnalysis(essay);
    setIsCurrentSaved(true);
    setSaveError(null);
    navigate('report');
  };

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: '훈련 소개' },
    { id: 'studio', label: '논술 스튜디오' },
    { id: 'guide', label: '훈련 가이드' },
    { id: 'report', label: '분석 리포트' },
    { id: 'history', label: '성장 기록' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa] text-slate-900">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-editorial text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            논리정원
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-slate-900 border-blue-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => (user ? navigate('history') : signIn())}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {user ? '내 기록' : '로그인'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile inline navigation row inside main scroll flow (keeps sticky header compact) */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-4 overflow-x-auto no-print">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.id)}
            className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 ${
              view === item.id ? 'text-blue-700' : 'text-slate-600'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <main className="flex-1">
        {view === 'home' && (
          <LandingView
            onStartTrack={handleStartTrack}
            onOpenStudio={() => navigate('studio')}
          />
        )}
        {view === 'studio' && (
          <StudioView
            selectedTrack={selectedTrack}
            onTrackChange={setSelectedTrack}
            onAnalysisComplete={handleAnalysisComplete}
          />
        )}
        {view === 'guide' && <GuideView onStartTrack={handleStartTrack} />}
        {view === 'report' && (
          <ReportView
            analysis={currentAnalysis}
            isSaved={isCurrentSaved}
            isSaving={isSaving}
            saveError={saveError}
            onSaveEssay={handleManualSave}
            onBackToStudio={() => navigate('studio')}
            onOpenHistory={() => navigate('history')}
            onDrillAdded={() => setHistoryRefreshToken((n) => n + 1)}
          />
        )}
        {view === 'history' && (
          <HistoryView
            refreshToken={historyRefreshToken}
            onOpenEssay={handleOpenSavedEssay}
            onOpenStudio={() => navigate('studio')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-editorial text-slate-700">논리정원</p>
          <p>대한민국 학생과 직장인을 위한 AI 멀티에이전트 논술 훈련 플랫폼</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
