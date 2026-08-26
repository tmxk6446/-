import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { MainScreen } from './components/MainScreen';
import { BeforeForm } from './components/BeforeForm';
import { AfterForm } from './components/AfterForm';
import { AdminDashboard } from './components/AdminDashboard';
import { ProjectorModal } from './components/ProjectorModal';
import { ShareQRModal } from './components/ShareQRModal';
import { ProjectKeyModal } from './components/ProjectKeyModal';
import {
  getActiveSessionId,
  getAppSettings,
  getCategories,
  getResponses,
  getSessions,
  setActiveSessionId,
  addResponse,
  syncWithServer,
  getProjectKey,
} from './utils/storage';
import { AppSettings, CategoryId, EmotionCategory, ResponseRecord, Session } from './types';
import { Lock, X, KeyRound, Sparkles } from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState<'main' | 'before' | 'after' | 'admin'>('main');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionIdState, setActiveSessionIdState] = useState<string>('');
  const [categories, setCategories] = useState<EmotionCategory[]>([]);
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings>({ teacherPin: '1234' });
  const [selectedStudent, setSelectedStudent] = useState<string>('');

  // UI Modals
  const [isProjectorOpen, setIsProjectorOpen] = useState(false);
  const [isShareQROpen, setIsShareQROpen] = useState(false);
  const [isProjectKeyOpen, setIsProjectKeyOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Sync state from storage
  const syncData = useCallback(() => {
    const loadedSessions = getSessions();
    const activeId = getActiveSessionId();
    const loadedCats = getCategories();
    const loadedResponses = getResponses();
    const loadedSettings = getAppSettings();

    setSessions(loadedSessions);
    setActiveSessionIdState(activeId || (loadedSessions[0]?.id ?? ''));
    setCategories(loadedCats);
    setResponses(loadedResponses);
    setAppSettings(loadedSettings);
  }, []);

  useEffect(() => {
    syncData();
    // Initial server sync
    syncWithServer().then(() => syncData()).catch(() => {});

    // Periodic cloud sync every 6 seconds to keep all devices up-to-date
    const interval = setInterval(() => {
      syncWithServer().catch(() => {});
    }, 6000);

    window.addEventListener('mind_attendance_update', syncData);
    return () => {
      clearInterval(interval);
      window.removeEventListener('mind_attendance_update', syncData);
    };
  }, [syncData]);

  const activeSession = sessions.find((s) => s.id === activeSessionIdState) || sessions[0] || {
    id: 'default',
    title: '마음 출석부',
    date: new Date().toISOString().split('T')[0],
    students: [],
    createdAt: new Date().toISOString(),
    isActive: true,
  };

  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
    setActiveSessionIdState(id);
    setSelectedStudent('');
  };

  const handleAdminToggle = () => {
    if (currentView === 'admin') {
      setCurrentView('main');
    } else {
      if (isAdminUnlocked) {
        setCurrentView('admin');
      } else {
        setShowPinModal(true);
        setPinInput('');
        setPinError(false);
      }
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === appSettings.teacherPin || pinInput.trim() === '1234') {
      setIsAdminUnlocked(true);
      setShowPinModal(false);
      setCurrentView('admin');
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  // Find existing responses for current student
  const studentBeforeResponse = responses.find(
    (r) => r.sessionId === activeSession.id && r.studentName === selectedStudent && r.stage === '전'
  );
  const studentAfterResponse = responses.find(
    (r) => r.sessionId === activeSession.id && r.studentName === selectedStudent && r.stage === '후'
  );

  const handleBeforeSubmit = async (data: {
    categoryCode: string;
    categoryId: CategoryId;
    emotion: string;
    emotionEmoji?: string;
    comment: string;
  }) => {
    const record = await addResponse({
      sessionId: activeSession.id,
      sessionTitle: activeSession.title,
      studentName: selectedStudent,
      stage: '전',
      categoryCode: data.categoryCode,
      categoryId: data.categoryId,
      emotion: data.emotion,
      emotionEmoji: data.emotionEmoji,
      comment: data.comment,
    });
    syncData();
    return record;
  };

  const handleAfterSubmit = async (data: {
    categoryCode: string;
    categoryId: CategoryId;
    emotion: string;
    emotionEmoji?: string;
    comment: string;
  }) => {
    const record = await addResponse({
      sessionId: activeSession.id,
      sessionTitle: activeSession.title,
      studentName: selectedStudent,
      stage: '후',
      categoryCode: data.categoryCode,
      categoryId: data.categoryId,
      emotion: data.emotion,
      emotionEmoji: data.emotionEmoji,
      comment: data.comment,
    });
    syncData();
    return record;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFCF8] text-[#4A453E] font-sans">
      {/* Top Navigation */}
      <Navbar
        currentView={currentView}
        onNavigate={(view) => setCurrentView(view)}
        sessions={sessions}
        activeSessionId={activeSessionIdState}
        onSelectSession={handleSelectSession}
        onOpenProjector={() => setIsProjectorOpen(true)}
        onOpenShareQR={() => setIsShareQROpen(true)}
        onOpenProjectKey={() => setIsProjectKeyOpen(true)}
        isAdminUnlocked={isAdminUnlocked}
        onAdminClick={handleAdminToggle}
      />

      {/* Main Content Router */}
      <main className="flex-1 pb-16">
        {currentView === 'main' && (
          <MainScreen
            sessions={sessions}
            activeSessionId={activeSessionIdState}
            onSelectSession={handleSelectSession}
            selectedStudent={selectedStudent}
            onSelectStudent={(name) => setSelectedStudent(name)}
            onStartBefore={() => setCurrentView('before')}
            onStartAfter={() => setCurrentView('after')}
            responses={responses}
            onOpenShareQR={() => setIsShareQROpen(true)}
          />
        )}

        {currentView === 'before' && (
          <BeforeForm
            session={activeSession}
            studentName={selectedStudent}
            categories={categories}
            onSubmit={handleBeforeSubmit}
            onBack={() => setCurrentView('main')}
            onGoHome={() => setCurrentView('main')}
            existingResponse={studentBeforeResponse}
          />
        )}

        {currentView === 'after' && (
          <AfterForm
            session={activeSession}
            studentName={selectedStudent}
            categories={categories}
            beforeResponse={studentBeforeResponse}
            existingResponse={studentAfterResponse}
            onSubmit={handleAfterSubmit}
            onBack={() => setCurrentView('main')}
            onGoHome={() => setCurrentView('main')}
          />
        )}

        {currentView === 'admin' && (
          <AdminDashboard
            sessions={sessions}
            activeSessionId={activeSessionIdState}
            onSelectSession={handleSelectSession}
            categories={categories}
            onUpdateCategories={(newCats) => setCategories(newCats)}
            responses={responses}
            onUpdateResponses={(newResps) => setResponses(newResps)}
            onUpdateSessions={(newSessions) => setSessions(newSessions)}
            appSettings={appSettings}
            onUpdateAppSettings={(newSettings) => setAppSettings(newSettings)}
            onOpenShareQR={() => setIsShareQROpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E8E4D9] bg-white/80 py-6 text-center text-xs text-[#8E8B82]">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#5A5A40]"></span>
            <span className="font-bold text-[#4A453E]">마음 출석부 (Before & After)</span>
            <span className="text-[#BBB7AC]">|</span>
            <span>교육 효과 측정 및 감정 변화 아카이빙</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#8E8B82]">
            <button
              onClick={() => setIsProjectorOpen(true)}
              className="hover:text-[#5A5A40] transition-colors font-medium"
            >
              대형화면 프로젝터
            </button>
            <span>•</span>
            <button
              onClick={handleAdminToggle}
              className="hover:text-[#4A453E] transition-colors font-medium"
            >
              관리자 모드
            </button>
          </div>
        </div>
      </footer>

      {/* Classroom Projector Modal */}
      <ProjectorModal
        isOpen={isProjectorOpen}
        onClose={() => setIsProjectorOpen(false)}
        session={activeSession}
        categories={categories}
        responses={responses}
      />

      {/* Share & QR Code Modal */}
      <ShareQRModal
        isOpen={isShareQROpen}
        onClose={() => setIsShareQROpen(false)}
        sessionTitle={activeSession.title}
      />

      {/* Project Key & Cloud Sync Modal */}
      <ProjectKeyModal
        isOpen={isProjectKeyOpen}
        onClose={() => setIsProjectKeyOpen(false)}
      />

      {/* Teacher PIN Unlock Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-[#4A453E]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-[#E8E4D9] space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[#F5F2ED] text-[#5A5A40] flex items-center justify-center border border-[#E8E4D9]">
                <Lock className="w-5 h-5" />
              </div>
              <button
                onClick={() => setShowPinModal(false)}
                className="p-1.5 text-[#8E8B82] hover:text-[#4A453E] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#4A453E]">선생님(관리자) 인증</h3>
              <p className="text-xs text-[#8E8B82]">
                수업 및 명단 관리 화면에 진입하려면 교사용 비밀번호를 입력해주세요.
              </p>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <input
                  id="teacher-pin-input"
                  type="password"
                  autoFocus
                  placeholder="비밀번호 입력 (기본: 1234)"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(false);
                  }}
                  className={`w-full bg-[#FDFCF8] border text-center text-lg font-bold tracking-widest rounded-2xl p-3 focus:outline-none focus:ring-2 ${
                    pinError
                      ? 'border-rose-400 focus:ring-rose-400 text-rose-600'
                      : 'border-[#E8E4D9] focus:ring-[#5A5A40] text-[#4A453E]'
                  }`}
                />
                {pinError && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1 text-center">
                    비밀번호가 일치하지 않습니다. (기본: 1234)
                  </p>
                )}
              </div>

              <button
                id="btn-submit-pin"
                type="submit"
                className="w-full py-3 bg-[#5A5A40] hover:bg-[#484833] text-white font-bold rounded-2xl text-xs sm:text-sm transition-colors shadow-sm"
              >
                관리자 센터 진입
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setPinInput('1234');
                    setIsAdminUnlocked(true);
                    setShowPinModal(false);
                    setCurrentView('admin');
                  }}
                  className="text-[11px] text-[#5A5A40] hover:underline font-semibold"
                >
                  💡 기본 비밀번호(1234)로 바로 로그인
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
