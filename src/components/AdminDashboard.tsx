import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Users,
  BookOpen,
  FileSpreadsheet,
  Download,
  Plus,
  Trash2,
  Edit2,
  Check,
  RotateCcw,
  Sparkles,
  Search,
  Copy,
  CheckCircle2,
  TrendingUp,
  FileText,
  Clock,
  ShieldCheck,
  Zap,
  ArrowRight,
  Heart,
  QrCode,
  Share2,
  Cloud,
  KeyRound,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { AppSettings, CategoryId, EmotionCategory, EmotionItem, ResponseRecord, Session } from '../types';
import {
  exportResponsesToCSV,
  generateGASCode,
  getMatchedPairsForSession,
  resetCategoriesToDefault,
  saveCategories,
  saveSessions,
  saveAppSettings,
  clearAllResponses,
  resetResponsesToSample,
  syncAllResponsesToWebhook,
  sendToGoogleSheetWebhook,
  getProjectKey,
  setProjectKey,
  syncWithServer,
  pushFullStateToServer,
} from '../utils/storage';

interface AdminDashboardProps {
  sessions: Session[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  categories: EmotionCategory[];
  onUpdateCategories: (categories: EmotionCategory[]) => void;
  responses: ResponseRecord[];
  onUpdateResponses: (responses: ResponseRecord[]) => void;
  onUpdateSessions: (sessions: Session[]) => void;
  appSettings: AppSettings;
  onUpdateAppSettings: (settings: AppSettings) => void;
  onOpenShareQR?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  categories,
  onUpdateCategories,
  responses,
  onUpdateSessions,
  appSettings,
  onUpdateAppSettings,
  onOpenShareQR,
}) => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'roster' | 'emotions' | 'table' | 'sheets'>('analytics');

  // Selected Session for analytics
  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  // Roster Management States
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionInstructor, setNewSessionInstructor] = useState('');
  const [batchStudentsText, setBatchStudentsText] = useState('');
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  // Emotion Dictionary States
  const [editingEmotion, setEditingEmotion] = useState<{ id: string; name: string; emoji: string } | null>(null);
  const [newWordName, setNewWordName] = useState('');
  const [newWordEmoji, setNewWordEmoji] = useState('✨');
  const [newWordCategory, setNewWordCategory] = useState<CategoryId>('positive');
  const [showAddWordForm, setShowAddWordForm] = useState(false);

  // Raw Table Filtering
  const [tableSearch, setTableSearch] = useState('');
  const [tableStageFilter, setTableStageFilter] = useState<'all' | '전' | '후'>('all');
  const [tableCategoryFilter, setTableCategoryFilter] = useState<string>('all');

  // Report Copy State
  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedGasCode, setCopiedGasCode] = useState(false);

  // Project Key & Real-time Cloud Sync States
  const [projectKeyInput, setProjectKeyInput] = useState(getProjectKey());
  const [projectKeySaved, setProjectKeySaved] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudSyncMsg, setCloudSyncMsg] = useState<string | null>(null);

  const handleApplyProjectKey = async () => {
    const clean = (projectKeyInput || 'DEFAULT').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
    if (!clean) return;
    setIsCloudSyncing(true);
    setCloudSyncMsg('클라우드 서버와 프로젝트 키 동기화 중...');
    try {
      setProjectKey(clean);
      const res = await syncWithServer(clean);
      await pushFullStateToServer(clean);
      setProjectKeySaved(true);
      setCloudSyncMsg(`✅ [${clean}] 프로젝트 키 적용 및 동기화 완료! (${res.count}개 응답 수신)`);
      setTimeout(() => setProjectKeySaved(false), 3000);
    } catch (e) {
      setCloudSyncMsg(`❌ 동기화 오류: ${String(e)}`);
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleForcePullServer = async () => {
    setIsCloudSyncing(true);
    setCloudSyncMsg('서버에서 최신 데이터를 가져오는 중...');
    try {
      const res = await syncWithServer();
      setCloudSyncMsg(`✅ 서버 동기화 완료! (총 ${res.count}개 응답)`);
    } catch (e) {
      setCloudSyncMsg(`❌ 가져오기 실패: ${String(e)}`);
    } finally {
      setIsCloudSyncing(false);
      setTimeout(() => setCloudSyncMsg(null), 4000);
    }
  };

  const handleForcePushServer = async () => {
    setIsCloudSyncing(true);
    setCloudSyncMsg('이 기기의 데이터를 서버에 강제 전송하는 중...');
    try {
      const ok = await pushFullStateToServer();
      if (ok) {
        setCloudSyncMsg('✅ 현재 기기의 모든 세션 및 응답이 서버에 백업되었습니다.');
      } else {
        setCloudSyncMsg('❌ 서버 저장 실패 (서버 연결 확인 필요)');
      }
    } catch (e) {
      setCloudSyncMsg(`❌ 전송 실패: ${String(e)}`);
    } finally {
      setIsCloudSyncing(false);
      setTimeout(() => setCloudSyncMsg(null), 4000);
    }
  };

  // Webhook settings
  const [webhookInput, setWebhookInput] = useState(appSettings.googleSheetWebhookUrl || '');
  const [webhookSaved, setWebhookSaved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const handleSyncAllToSheets = async () => {
    if (!webhookInput.trim()) {
      alert('먼저 구글 앱스 스크립트 웹 앱 URL을 입력해 주세요.');
      return;
    }
    if (responses.length === 0) {
      alert('전송할 응답 데이터가 없습니다.');
      return;
    }
    setIsSyncing(true);
    setSyncStatus('구글 시트로 데이터를 전송하고 있습니다...');
    try {
      const result = await syncAllResponsesToWebhook(webhookInput.trim(), responses);
      if (result.success) {
        setSyncStatus(`✅ 총 ${result.count}건의 응답 기록이 구글 시트에 전송되었습니다.`);
      } else {
        setSyncStatus(`❌ 전송 중 오류 발생: ${result.error || '확인 필요'}`);
      }
    } catch (err) {
      setSyncStatus(`❌ 전송 실패: ${String(err)}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncStatus(null), 5000);
    }
  };

  const handleTestWebhook = async () => {
    if (!webhookInput.trim()) {
      alert('먼저 웹 앱 URL을 입력해 주세요.');
      return;
    }
    setIsSyncing(true);
    setSyncStatus('테스트 데이터를 구글 시트로 전송 중...');
    try {
      const testRecord: ResponseRecord = {
        id: `test_${Date.now()}`,
        sessionId: activeSessionId,
        sessionTitle: currentSession?.title || '테스트 수업',
        studentName: '연동 테스트',
        stage: '전',
        categoryId: 'positive',
        categoryCode: 'A',
        emotion: '설레는',
        emotionEmoji: '✨',
        comment: '구글 시트 실시간 연동 테스트 성공!',
        timestamp: new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }),
        date: new Date().toISOString().split('T')[0],
      };
      const res = await sendToGoogleSheetWebhook(webhookInput.trim(), testRecord);
      if (res.success) {
        setSyncStatus('✅ 구글 시트 연동 테스트 완료! 스프레드시트의 Raw Data 시트를 확인해 보세요.');
      } else {
        setSyncStatus(`❌ 테스트 전송 실패: ${res.message}`);
      }
    } catch (err) {
      setSyncStatus(`❌ 테스트 실패: ${String(err)}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncStatus(null), 5000);
    }
  };

  // Filtered session responses
  const sessionResponses = useMemo(() => {
    return responses.filter((r) => r.sessionId === activeSessionId);
  }, [responses, activeSessionId]);

  const beforeResponses = useMemo(() => sessionResponses.filter((r) => r.stage === '전'), [sessionResponses]);
  const afterResponses = useMemo(() => sessionResponses.filter((r) => r.stage === '후'), [sessionResponses]);

  // Category counts (Before vs After)
  const categoryStats = useMemo(() => {
    const stats: Record<CategoryId, { before: number; after: number; title: string }> = {
      positive: { before: 0, after: 0, title: 'A. 긍정과 에너지' },
      calm: { before: 0, after: 0, title: 'B. 차분과 평온' },
      fatigue: { before: 0, after: 0, title: 'C. 피로와 긴장' },
    };

    beforeResponses.forEach((r) => {
      if (stats[r.categoryId]) stats[r.categoryId].before++;
    });

    afterResponses.forEach((r) => {
      if (stats[r.categoryId]) stats[r.categoryId].after++;
    });

    return stats;
  }, [beforeResponses, afterResponses]);

  // Matched pairs for individual tracking
  const matchedPairs = useMemo(() => {
    return getMatchedPairsForSession(activeSessionId);
  }, [activeSessionId, responses]);

  // Auto-generated 1-second Educational Effect Report text
  const reportSummaryText = useMemo(() => {
    const totalStudents = currentSession?.students?.length || 0;
    const beforeCount = beforeResponses.length;
    const afterCount = afterResponses.length;
    const bothCount = matchedPairs.filter((p) => p.before && p.after).length;

    const bPos = categoryStats.positive.before;
    const bCalm = categoryStats.calm.before;
    const bFat = categoryStats.fatigue.before;

    const aPos = categoryStats.positive.after;
    const aCalm = categoryStats.calm.after;
    const aFat = categoryStats.fatigue.after;

    const bFatPercent = beforeCount > 0 ? Math.round((bFat / beforeCount) * 100) : 0;
    const aPosPercent = afterCount > 0 ? Math.round((aPos / afterCount) * 100) : 0;
    const aFatPercent = afterCount > 0 ? Math.round((aFat / afterCount) * 100) : 0;

    return `[마음 출석부 교육 효과 결과 보고서]
📌 수업/연수명: ${currentSession?.title || '수업'}
📅 일자: ${currentSession?.date || new Date().toISOString().split('T')[0]} (강사: ${currentSession?.instructor || '담당 교사'})
👥 참여 인원: 총 ${totalStudents}명 중 사전 참여 ${beforeCount}명 (${totalStudents ? Math.round((beforeCount / totalStudents) * 100) : 0}%), 사후 참여 ${afterCount}명 (${totalStudents ? Math.round((afterCount / totalStudents) * 100) : 0}%)

📊 전/후 감정 변화 핵심 요약:
1. 수업 전: [피로/긴장] ${bFat}명(${bFatPercent}%), [차분/평온] ${bCalm}명, [긍정/에너지] ${bPos}명
2. 수업 후: [긍정/에너지] ${aPos}명(${aPosPercent}%), [차분/평온] ${aCalm}명, [피로/긴장] ${aFat}명(${aFatPercent}%)
✨ 성과 분석: 수업 전 긴장 및 피로도(${bFatPercent}%)가 수업 후 긍정적 성취 및 의욕(${aPosPercent}%)으로 대폭 전환되었으며, 총 ${bothCount}명의 참여자가 긍정적 감정 성장을 경험함.`;
  }, [currentSession, beforeResponses, afterResponses, matchedPairs, categoryStats]);

  const handleCopyReport = () => {
    navigator.clipboard.writeText(reportSummaryText);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  };

  const handleCopyGasCode = () => {
    navigator.clipboard.writeText(generateGASCode());
    setCopiedGasCode(true);
    setTimeout(() => setCopiedGasCode(false), 2500);
  };

  const handleSaveWebhook = () => {
    const updated = { ...appSettings, googleSheetWebhookUrl: webhookInput.trim() };
    saveAppSettings(updated);
    onUpdateAppSettings(updated);
    setWebhookSaved(true);
    setTimeout(() => setWebhookSaved(false), 2500);
  };

  // Session Handlers
  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionTitle.trim()) return;

    const rawNames = batchStudentsText
      .split(/[\n,;\t]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const uniqueStudents: string[] = Array.from(new Set(rawNames));

    const newSession: Session = {
      id: `session_${Date.now()}`,
      title: newSessionTitle.trim(),
      instructor: newSessionInstructor.trim() || '담당 교사',
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      isActive: true,
      students: uniqueStudents.length > 0 ? uniqueStudents : ['참여자 1', '참여자 2', '참여자 3'],
    };

    const updated = [newSession, ...sessions];
    saveSessions(updated);
    onUpdateSessions(updated);
    onSelectSession(newSession.id);

    setNewSessionTitle('');
    setNewSessionInstructor('');
    setBatchStudentsText('');
    setIsCreatingSession(false);
  };

  const handleDeleteSession = (sessionId: string) => {
    if (sessions.length <= 1) {
      alert('최소 1개의 수업 세션이 유지되어야 합니다.');
      return;
    }
    if (confirm('정말로 이 수업 세션을 삭제하시겠습니까? (응답 기록은 보존됩니다)')) {
      const updated = sessions.filter((s) => s.id !== sessionId);
      saveSessions(updated);
      onUpdateSessions(updated);
      if (activeSessionId === sessionId) {
        onSelectSession(updated[0].id);
      }
    }
  };

  // Emotion Dictionary Handlers
  const handleSaveEditWord = (catId: CategoryId, wordId: string) => {
    if (!editingEmotion || !editingEmotion.name.trim()) return;

    const updatedCategories = categories.map((cat) => {
      if (cat.id === catId) {
        return {
          ...cat,
          defaultEmotions: cat.defaultEmotions.map((item) => {
            if (item.id === wordId) {
              return {
                ...item,
                name: editingEmotion.name.trim(),
                emoji: editingEmotion.emoji.trim() || '✨',
              };
            }
            return item;
          }),
        };
      }
      return cat;
    });

    saveCategories(updatedCategories);
    onUpdateCategories(updatedCategories);
    setEditingEmotion(null);
  };

  const handleDeleteWord = (catId: CategoryId, wordId: string) => {
    const updatedCategories = categories.map((cat) => {
      if (cat.id === catId) {
        return {
          ...cat,
          defaultEmotions: cat.defaultEmotions.filter((item) => item.id !== wordId),
        };
      }
      return cat;
    });

    saveCategories(updatedCategories);
    onUpdateCategories(updatedCategories);
  };

  const handleAddNewWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWordName.trim()) return;

    const newWord: EmotionItem = {
      id: `custom_${Date.now()}`,
      name: newWordName.trim(),
      emoji: newWordEmoji.trim() || '✨',
      category: newWordCategory,
    };

    const updatedCategories = categories.map((cat) => {
      if (cat.id === newWordCategory) {
        return {
          ...cat,
          defaultEmotions: [newWord, ...cat.defaultEmotions],
        };
      }
      return cat;
    });

    saveCategories(updatedCategories);
    onUpdateCategories(updatedCategories);
    setNewWordName('');
    setNewWordEmoji('✨');
    setShowAddWordForm(false);
  };

  const handleResetEmotions = () => {
    if (confirm('감정 단어 사전을 기본 45개 단어로 초기화하시겠습니까?')) {
      const def = resetCategoriesToDefault();
      onUpdateCategories(def);
    }
  };

  // Filtered raw table
  const filteredTableResponses = useMemo(() => {
    return responses.filter((r) => {
      const matchSession = r.sessionId === activeSessionId;
      const matchStage = tableStageFilter === 'all' || r.stage === tableStageFilter;
      const matchCat = tableCategoryFilter === 'all' || r.categoryId === tableCategoryFilter;
      const matchSearch =
        !tableSearch.trim() ||
        r.studentName.toLowerCase().includes(tableSearch.toLowerCase().trim()) ||
        r.emotion.toLowerCase().includes(tableSearch.toLowerCase().trim()) ||
        (r.comment && r.comment.toLowerCase().includes(tableSearch.toLowerCase().trim()));

      return matchSession && matchStage && matchCat && matchSearch;
    });
  }, [responses, activeSessionId, tableStageFilter, tableCategoryFilter, tableSearch]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header with Title and Session Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#5A5A40] text-white flex items-center justify-center font-bold shadow-sm">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#4A453E]">선생님 관리자 센터</h1>
              <span className="text-[10px] font-bold text-[#5A5A40] bg-[#F5F2ED] px-2.5 py-0.5 rounded-full border border-[#E8E4D9]">
                Admin Console
              </span>
            </div>
            <p className="text-xs text-[#8E8B82] mt-0.5">
              실시간 전/후 감정 변화 분석, 학생 명단 관리, 감정 단어 사전 커스텀 및 보고서 자동 생성
            </p>
          </div>
        </div>

        {/* Right Session selector & Share QR button */}
        <div className="flex items-center gap-2">
          {onOpenShareQR && (
            <button
              id="admin-btn-share-qr"
              onClick={onOpenShareQR}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-2xl shadow-sm transition-all shrink-0"
              title="연수생/학생 접속 링크 복사 및 QR코드 열기"
            >
              <QrCode className="w-4 h-4" />
              <span>접속링크 & QR코드</span>
            </button>
          )}

          {/* Current Active Session Selector */}
          <div className="flex items-center gap-2 bg-[#F5F2ED] p-2 rounded-2xl border border-[#E8E4D9]">
            <BookOpen className="w-4 h-4 text-[#5A5A40] ml-1 shrink-0" />
            <select
              id="admin-active-session-select"
              value={activeSessionId}
              onChange={(e) => onSelectSession(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-bold text-[#4A453E] focus:outline-none cursor-pointer max-w-[180px] sm:max-w-[220px] truncate"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.students?.length || 0}명)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Admin Tab Navigation */}
      <div className="flex overflow-x-auto gap-2 p-1.5 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] custom-scrollbar">
        <button
          id="tab-btn-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'analytics'
              ? 'bg-[#5A5A40] text-white shadow-sm'
              : 'text-[#8E8B82] hover:text-[#4A453E]'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>전/후 감정 분석 & 요약</span>
        </button>

        <button
          id="tab-btn-roster"
          onClick={() => setActiveTab('roster')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'roster'
              ? 'bg-[#5A5A40] text-white shadow-sm'
              : 'text-[#8E8B82] hover:text-[#4A453E]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>수업 및 명단 관리 (Roster)</span>
        </button>

        <button
          id="tab-btn-emotions"
          onClick={() => setActiveTab('emotions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'emotions'
              ? 'bg-[#5A5A40] text-white shadow-sm'
              : 'text-[#8E8B82] hover:text-[#4A453E]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>감정 사전 커스텀 (45+)</span>
        </button>

        <button
          id="tab-btn-table"
          onClick={() => setActiveTab('table')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'table'
              ? 'bg-[#5A5A40] text-white shadow-sm'
              : 'text-[#8E8B82] hover:text-[#4A453E]'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>응답 원시 데이터 ({sessionResponses.length})</span>
        </button>

        <button
          id="tab-btn-sheets"
          onClick={() => setActiveTab('sheets')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'sheets'
              ? 'bg-[#5A5A40] text-white shadow-sm'
              : 'text-[#8E8B82] hover:text-[#4A453E]'
          }`}
        >
          <Cloud className="w-4 h-4" />
          <span>기기 동기화 (Project Key) & 구글 시트</span>
        </button>
      </div>

      {/* TAB 1: ANALYTICS & BEFORE/AFTER SUMMARY */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Top 4 Quick Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-[24px] border border-[#E8E4D9] shadow-sm">
              <div className="flex items-center justify-between text-[#8E8B82] mb-2">
                <span className="text-xs font-bold uppercase">총 등록 인원</span>
                <Users className="w-4 h-4 text-[#8E8B82]" />
              </div>
              <div className="text-2xl font-bold text-[#4A453E]">
                {currentSession?.students?.length || 0}
                <span className="text-xs font-semibold text-[#8E8B82] ml-1">명</span>
              </div>
              <p className="text-[11px] text-[#8E8B82] mt-1">오늘 진행 수업 명단</p>
            </div>

            <div className="bg-white p-5 rounded-[24px] border border-[#E8E4D9] shadow-sm">
              <div className="flex items-center justify-between text-[#5A5A40] mb-2">
                <span className="text-xs font-bold uppercase">수업 전 작성 (Before)</span>
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-[#5A5A40]">
                {beforeResponses.length}
                <span className="text-xs font-semibold text-[#8E8B82] ml-1">
                  ({currentSession?.students?.length ? Math.round((beforeResponses.length / currentSession.students.length) * 100) : 0}%)
                </span>
              </div>
              <p className="text-[11px] text-[#8E8B82] mt-1">시작 전 기분 & 기대평</p>
            </div>

            <div className="bg-white p-5 rounded-[24px] border border-[#E8E4D9] shadow-sm">
              <div className="flex items-center justify-between text-[#4F46E5] mb-2">
                <span className="text-xs font-bold uppercase">수업 후 작성 (After)</span>
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-[#4F46E5]">
                {afterResponses.length}
                <span className="text-xs font-semibold text-[#8E8B82] ml-1">
                  ({currentSession?.students?.length ? Math.round((afterResponses.length / currentSession.students.length) * 100) : 0}%)
                </span>
              </div>
              <p className="text-[11px] text-[#8E8B82] mt-1">종료 후 소감 & 변화</p>
            </div>

            <div className="bg-white p-5 rounded-[24px] border border-[#E8E4D9] shadow-sm">
              <div className="flex items-center justify-between text-emerald-600 mb-2">
                <span className="text-xs font-bold uppercase">전/후 매칭 완료</span>
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-emerald-700">
                {matchedPairs.filter((p) => p.before && p.after).length}
                <span className="text-xs font-semibold text-[#8E8B82] ml-1">명 매칭</span>
              </div>
              <p className="text-[11px] text-[#8E8B82] mt-1">1:1 감정 변화 추적</p>
            </div>
          </div>

          {/* Before vs After Emotion Distribution Matrix */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E8E4D9]">
              <div>
                <h3 className="text-lg font-bold text-[#4A453E] flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#5A5A40]" />
                  <span>수업 전(Before) vs 수업 후(After) 감정 카테고리 분포 비교</span>
                </h3>
                <p className="text-xs text-[#8E8B82] mt-0.5">
                  수업 진행 전후 참여자들의 긍정 에너지, 평온, 피로도의 비중 변화를 시각적으로 확인합니다.
                </p>
              </div>

              <button
                id="btn-copy-report-1"
                onClick={handleCopyReport}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#F5F2ED] hover:bg-[#E8E4D9] text-[#5A5A40] text-xs font-bold rounded-xl border border-[#E8E4D9] transition-colors shrink-0"
              >
                {copiedReport ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedReport ? '결과 보고서 복사됨!' : '1초 보고서 텍스트 복사'}</span>
              </button>
            </div>

            {/* Comparison Bars */}
            <div className="space-y-6">
              {/* Category A. 긍정과 에너지 */}
              <div className="p-4 bg-[#ECFDF5]/60 rounded-2xl border border-[#10B981]/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#10B981]"></span>
                    <span className="text-xs sm:text-sm font-bold text-[#4A453E]">A. 긍정과 에너지 (설렘, 의욕, 자신감, 성취)</span>
                  </div>
                  <div className="text-xs font-bold text-[#059669]">
                    수업 전 {categoryStats.positive.before}명 ➡️ 수업 후 {categoryStats.positive.after}명
                    {categoryStats.positive.after > categoryStats.positive.before && (
                      <span className="text-emerald-700 ml-1.5 font-bold">
                        (+{categoryStats.positive.after - categoryStats.positive.before}명 증가 🚀)
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8E8B82] mb-1">
                      <span>수업 전 비중</span>
                      <span className="font-bold text-[#4A453E]">
                        {beforeResponses.length ? Math.round((categoryStats.positive.before / beforeResponses.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-[#E8E4D9] h-3.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#10B981] opacity-75 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${beforeResponses.length ? (categoryStats.positive.before / beforeResponses.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-[#8E8B82] mb-1">
                      <span>수업 후 비중</span>
                      <span className="font-bold text-[#059669]">
                        {afterResponses.length ? Math.round((categoryStats.positive.after / afterResponses.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-[#E8E4D9] h-3.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#10B981] h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${afterResponses.length ? (categoryStats.positive.after / afterResponses.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Category B. 차분과 평온 */}
              <div className="p-4 bg-[#F0F9FF]/60 rounded-2xl border border-[#0EA5E9]/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#0EA5E9]"></span>
                    <span className="text-xs sm:text-sm font-bold text-[#4A453E]">B. 차분과 평온 (안정, 생각, 여유, 담담함)</span>
                  </div>
                  <div className="text-xs font-bold text-[#0284C7]">
                    수업 전 {categoryStats.calm.before}명 ➡️ 수업 후 {categoryStats.calm.after}명
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8E8B82] mb-1">
                      <span>수업 전 비중</span>
                      <span className="font-bold text-[#4A453E]">
                        {beforeResponses.length ? Math.round((categoryStats.calm.before / beforeResponses.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-[#E8E4D9] h-3.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#0EA5E9] opacity-75 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${beforeResponses.length ? (categoryStats.calm.before / beforeResponses.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-[#8E8B82] mb-1">
                      <span>수업 후 비중</span>
                      <span className="font-bold text-[#0284C7]">
                        {afterResponses.length ? Math.round((categoryStats.calm.after / afterResponses.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-[#E8E4D9] h-3.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#0EA5E9] h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${afterResponses.length ? (categoryStats.calm.after / afterResponses.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Category C. 피로와 긴장 */}
              <div className="p-4 bg-[#FFF1F2]/60 rounded-2xl border border-[#F43F5E]/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#F43F5E]"></span>
                    <span className="text-xs sm:text-sm font-bold text-[#4A453E]">C. 피로와 긴장 (피곤, 졸림, 막막함, 부담)</span>
                  </div>
                  <div className="text-xs font-bold text-[#E11D48]">
                    수업 전 {categoryStats.fatigue.before}명 ➡️ 수업 후 {categoryStats.fatigue.after}명
                    {categoryStats.fatigue.after < categoryStats.fatigue.before && (
                      <span className="text-[#5A5A40] ml-1.5 font-bold">
                        ({categoryStats.fatigue.before - categoryStats.fatigue.after}명 완화 및 해소 📉)
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8E8B82] mb-1">
                      <span>수업 전 비중</span>
                      <span className="font-bold text-[#E11D48]">
                        {beforeResponses.length ? Math.round((categoryStats.fatigue.before / beforeResponses.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-[#E8E4D9] h-3.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#F43F5E] opacity-75 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${beforeResponses.length ? (categoryStats.fatigue.before / beforeResponses.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-[#8E8B82] mb-1">
                      <span>수업 후 비중</span>
                      <span className="font-bold text-[#4A453E]">
                        {afterResponses.length ? Math.round((categoryStats.fatigue.after / afterResponses.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-[#E8E4D9] h-3.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#F43F5E] h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${afterResponses.length ? (categoryStats.fatigue.after / afterResponses.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Individual Student Journey Matrix */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E4D9]">
              <div>
                <h3 className="text-lg font-bold text-[#4A453E] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#5A5A40]" />
                  <span>참여자별 1:1 감정 변화 여정 (Before ➡️ After 매칭)</span>
                </h3>
                <p className="text-xs text-[#8E8B82] mt-0.5">
                  한 참여자가 수업 시작 전 기대와 종료 후 어떤 감정으로 변화했는지 추적합니다.
                </p>
              </div>

              <span className="text-xs font-bold text-[#5A5A40] bg-[#F5F2ED] px-3 py-1 rounded-full border border-[#E8E4D9]">
                총 {matchedPairs.length}명 참여
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchedPairs.map((pair) => {
                const hasBoth = pair.before && pair.after;

                return (
                  <div
                    key={pair.studentName}
                    className={`rounded-2xl p-4 border transition-all ${
                      hasBoth
                        ? 'bg-[#FDFCF8] border-[#5A5A40]/40 shadow-xs'
                        : 'bg-white border-[#E8E4D9] opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-[#4A453E] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#5A5A40]"></span>
                        {pair.studentName}
                      </span>
                      {hasBoth ? (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          전/후 완료
                        </span>
                      ) : pair.before ? (
                        <span className="text-[10px] font-bold text-[#5A5A40] bg-[#F5F2ED] px-2 py-0.5 rounded-full border border-[#E8E4D9]">
                          시작 전만 완료
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-[#4F46E5] bg-[#E0E7FF] px-2 py-0.5 rounded-full border border-indigo-200">
                          종료 후만 완료
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      {/* Before chip */}
                      <div className="flex-1 p-2.5 bg-[#F5F2ED] rounded-xl border border-[#E8E4D9]">
                        <span className="text-[10px] font-bold text-[#8E8B82] block">수업 전</span>
                        {pair.before ? (
                          <div className="mt-0.5">
                            <span className="font-bold text-[#4A453E]">
                              {pair.before.emotionEmoji} {pair.before.emotion}
                            </span>
                            {pair.before.comment && (
                              <p className="text-[11px] text-[#8E8B82] mt-1 line-clamp-1">"{pair.before.comment}"</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#8E8B82] italic">미작성</span>
                        )}
                      </div>

                      <ArrowRight className="w-4 h-4 text-[#8E8B82] shrink-0" />

                      {/* After chip */}
                      <div className="flex-1 p-2.5 bg-white rounded-xl border border-[#5A5A40]">
                        <span className="text-[10px] font-bold text-[#5A5A40] block">수업 후</span>
                        {pair.after ? (
                          <div className="mt-0.5">
                            <span className="font-bold text-[#4A453E]">
                              {pair.after.emotionEmoji} {pair.after.emotion}
                            </span>
                            {pair.after.comment && (
                              <p className="text-[11px] text-[#8E8B82] mt-1 line-clamp-1">"{pair.after.comment}"</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#8E8B82] italic">미작성</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1-Second Report Box */}
          <div className="bg-white text-[#4A453E] rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#5A5A40]" />
                <h3 className="text-base sm:text-lg font-bold text-[#4A453E]">1초 자동 완성 교육 결과 보고서</h3>
              </div>
              <button
                id="btn-copy-report-2"
                onClick={handleCopyReport}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full transition-colors shadow-sm"
              >
                {copiedReport ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedReport ? '복사 완료!' : '클립보드 복사'}</span>
              </button>
            </div>

            <pre className="p-4 bg-[#FDFCF8] rounded-2xl text-xs sm:text-sm font-mono text-[#4A453E] whitespace-pre-wrap leading-relaxed border border-[#E8E4D9]">
              {reportSummaryText}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 2: ROSTER & SESSIONS MANAGEMENT */}
      {activeTab === 'roster' && (
        <div className="space-y-6">
          {/* Create New Session / Class Form */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E4D9]">
              <div>
                <h3 className="text-lg font-bold text-[#4A453E] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#5A5A40]" />
                  <span>수업명 등록 및 학생 명단 일괄 붙여넣기 (Sheet 2: Roster)</span>
                </h3>
                <p className="text-xs text-[#8E8B82] mt-0.5">
                  엑셀이나 한글, 구글 시트에서 복사한 학생 명단을 한 번에 붙여넣어 자동으로 생성합니다.
                </p>
              </div>

              <button
                id="btn-toggle-create-session"
                onClick={() => setIsCreatingSession(!isCreatingSession)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{isCreatingSession ? '닫기' : '새 수업 생성'}</span>
              </button>
            </div>

            {isCreatingSession && (
              <form onSubmit={handleCreateSession} className="p-5 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#4A453E] mb-1">수업/연수명 *</label>
                    <input
                      id="new-session-title"
                      type="text"
                      required
                      placeholder="예: 2026학년도 1학기 AI 프로젝트 수업"
                      value={newSessionTitle}
                      onChange={(e) => setNewSessionTitle(e.target.value)}
                      className="w-full bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4A453E] mb-1">강사/교사명 (선택)</label>
                    <input
                      id="new-session-instructor"
                      type="text"
                      placeholder="예: 홍길동 교사"
                      value={newSessionInstructor}
                      onChange={(e) => setNewSessionInstructor(e.target.value)}
                      className="w-full bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[#4A453E]">학생 명단 일괄 붙여넣기 (줄바꿈 또는 쉼표 구분)</label>
                    <span className="text-[11px] text-[#8E8B82]">엑셀 열 전체 복사 후 Ctrl+V 가능</span>
                  </div>
                  <textarea
                    id="new-session-batch-students"
                    rows={4}
                    placeholder="김지수&#10;이도현&#10;박서준&#10;정수아&#10;최민우"
                    value={batchStudentsText}
                    onChange={(e) => setBatchStudentsText(e.target.value)}
                    className="w-full bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] resize-none text-[#4A453E]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreatingSession(false)}
                    className="px-4 py-2 bg-white hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-semibold rounded-full border border-[#E8E4D9]"
                  >
                    취소
                  </button>
                  <button
                    id="btn-save-new-session"
                    type="submit"
                    className="px-5 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-sm"
                  >
                    수업 생성 및 명단 등록
                  </button>
                </div>
              </form>
            )}

            {/* List of Registered Sessions */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-[#8E8B82] uppercase tracking-wider">등록된 수업 목록</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sessions.map((session) => {
                  const isCurrent = session.id === activeSessionId;
                  const sessionCount = responses.filter((r) => r.sessionId === session.id).length;

                  return (
                    <div
                      key={session.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        isCurrent
                          ? 'bg-[#FDFCF8] border-[#5A5A40] shadow-sm ring-1 ring-[#5A5A40]'
                          : 'bg-[#F5F2ED] border-[#E8E4D9] hover:border-[#5A5A40]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="text-sm font-bold text-[#4A453E]">{session.title}</h5>
                            {isCurrent && (
                              <span className="text-[10px] font-bold text-[#5A5A40] bg-[#F5F2ED] px-2 py-0.5 rounded-full border border-[#E8E4D9]">
                                선택됨
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#8E8B82] mt-1">
                            강사: {session.instructor || '담당 교사'} • 등록일: {session.date}
                          </p>
                          <div className="text-xs font-semibold text-[#5A5A40] mt-2">
                            등록 학생: {session.students?.length || 0}명 • 기록된 응답: {sessionCount}건
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {!isCurrent && (
                            <button
                              id={`btn-select-session-${session.id}`}
                              onClick={() => onSelectSession(session.id)}
                              className="px-3 py-1.5 bg-white hover:bg-[#F5F2ED] text-[#4A453E] text-xs font-bold rounded-lg border border-[#E8E4D9] shadow-xs"
                            >
                              선택
                            </button>
                          )}
                          <button
                            id={`btn-delete-session-${session.id}`}
                            onClick={() => handleDeleteSession(session.id)}
                            className="p-1.5 text-[#8E8B82] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="수업 삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Preview of student names */}
                      <div className="mt-3 pt-3 border-t border-[#E8E4D9]">
                        <span className="text-[10px] font-semibold text-[#8E8B82] block mb-1">학생 명단 미리보기:</span>
                        <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto pr-1 custom-scrollbar">
                          {session.students?.slice(0, 15).map((name) => (
                            <span key={name} className="text-[11px] bg-white px-2 py-0.5 rounded-md border border-[#E8E4D9] text-[#4A453E]">
                              {name}
                            </span>
                          ))}
                          {(session.students?.length || 0) > 15 && (
                            <span className="text-[11px] text-[#8E8B82] self-center">
                              외 {(session.students?.length || 0) - 15}명
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EMOTION DICTIONARY CUSTOMIZATION (PRD 2.4 & 5.2) */}
      {activeTab === 'emotions' && (
        <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E4D9]">
            <div>
              <h3 className="text-lg font-bold text-[#4A453E] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#5A5A40]" />
                <span>감정 사전 실시간 커스텀 (Sheet 3: Emotion Dictionary)</span>
              </h3>
              <p className="text-xs text-[#8E8B82] mt-0.5">
                카테고리별 감정 단어를 자유롭게 추가·수정·삭제할 수 있습니다. (기본 45개 제공)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-reset-emotions"
                onClick={handleResetEmotions}
                className="flex items-center gap-1 text-xs font-semibold text-[#4A453E] hover:text-[#5A5A40] px-3.5 py-2 rounded-full border border-[#E8E4D9] hover:bg-[#F5F2ED]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>기본 45단어 복원</span>
              </button>

              <button
                id="btn-add-word-toggle"
                onClick={() => setShowAddWordForm(!showAddWordForm)}
                className="flex items-center gap-1 text-xs font-bold text-white bg-[#5A5A40] hover:bg-[#484833] px-4 py-2 rounded-full shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>단어 추가</span>
              </button>
            </div>
          </div>

          {/* Add Word Form Modal / Inline */}
          {showAddWordForm && (
            <form onSubmit={handleAddNewWord} className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[140px]">
                <label className="block text-[11px] font-bold text-[#4A453E] mb-1">감정 단어명 *</label>
                <input
                  id="new-word-name"
                  type="text"
                  required
                  placeholder="예: 멍한, 벅찬, 든든한"
                  value={newWordName}
                  onChange={(e) => setNewWordName(e.target.value)}
                  className="w-full bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
                />
              </div>

              <div className="w-24">
                <label className="block text-[11px] font-bold text-[#4A453E] mb-1">이모지</label>
                <input
                  id="new-word-emoji"
                  type="text"
                  value={newWordEmoji}
                  onChange={(e) => setNewWordEmoji(e.target.value)}
                  className="w-full bg-white border border-[#E8E4D9] text-center text-sm rounded-xl px-2 py-1.5 focus:outline-none text-[#4A453E]"
                />
              </div>

              <div className="min-w-[160px]">
                <label className="block text-[11px] font-bold text-[#4A453E] mb-1">카테고리</label>
                <select
                  id="new-word-category"
                  value={newWordCategory}
                  onChange={(e) => setNewWordCategory(e.target.value as CategoryId)}
                  className="w-full bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl px-3 py-1.5 focus:outline-none text-[#4A453E]"
                >
                  <option value="positive">A. 긍정과 에너지</option>
                  <option value="calm">B. 차분과 평온</option>
                  <option value="fatigue">C. 피로와 긴장</option>
                </select>
              </div>

              <div className="self-end">
                <button
                  id="btn-submit-new-word"
                  type="submit"
                  className="px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-xs"
                >
                  사전에 저장
                </button>
              </div>
            </form>
          )}

          {/* 3 Categories Emotion Word Grids */}
          <div className="space-y-6">
            {categories.map((cat) => (
              <div key={cat.id} className="p-5 rounded-2xl border border-[#E8E4D9] bg-[#FDFCF8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8E8B82]">
                      {cat.code} 카테고리
                    </span>
                    <h4 className="text-base font-bold text-[#4A453E]">{cat.title}</h4>
                    <span className="text-xs font-semibold text-[#8E8B82]">({cat.defaultEmotions.length}개 단어)</span>
                  </div>
                  <span className="text-xs text-[#8E8B82] hidden sm:inline">{cat.description}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {cat.defaultEmotions.map((item) => {
                    const isEditing = editingEmotion?.id === item.id;

                    if (isEditing) {
                      return (
                        <div key={item.id} className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#5A5A40] shadow-sm">
                          <input
                            type="text"
                            value={editingEmotion.emoji}
                            onChange={(e) => setEditingEmotion({ ...editingEmotion, emoji: e.target.value })}
                            className="w-8 text-center text-xs border border-[#E8E4D9] rounded-lg p-1"
                          />
                          <input
                            type="text"
                            value={editingEmotion.name}
                            onChange={(e) => setEditingEmotion({ ...editingEmotion, name: e.target.value })}
                            className="w-20 text-xs font-bold border border-[#E8E4D9] rounded-lg p-1 text-[#4A453E]"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveEditWord(cat.id, item.id)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                            title="저장"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        className="group flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E8E4D9] text-xs font-semibold text-[#4A453E] hover:border-[#5A5A40] shadow-xs"
                      >
                        <span>{item.emoji}</span>
                        <span>{item.name}</span>
                        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 ml-1 transition-opacity">
                          <button
                            onClick={() => setEditingEmotion({ id: item.id, name: item.name, emoji: item.emoji })}
                            className="p-0.5 text-[#8E8B82] hover:text-[#5A5A40] rounded"
                            title="단어 수정"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteWord(cat.id, item.id)}
                            className="p-0.5 text-[#8E8B82] hover:text-rose-600 rounded"
                            title="단어 삭제"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: RAW RESPONSES DATA TABLE (Sheet 1: Responses) */}
      {activeTab === 'table' && (
        <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E4D9]">
            <div>
              <h3 className="text-lg font-bold text-[#4A453E] flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#5A5A40]" />
                <span>응답 기록 전체 목록 (Sheet 1: Responses)</span>
              </h3>
              <p className="text-xs text-[#8E8B82] mt-0.5">
                날짜, 구분(전/후), 감정 카테고리별로 정렬 및 필터링하여 확인하고 엑셀(CSV)로 다운로드합니다.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-export-csv"
                onClick={() => exportResponsesToCSV(filteredTableResponses, currentSession?.title)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>엑셀(CSV) 다운로드</span>
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-3 p-3 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9]">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[#8E8B82] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="table-search-input"
                type="text"
                placeholder="이름, 감정, 멘트 검색..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="w-full bg-white border border-[#E8E4D9] text-xs rounded-xl pl-8 pr-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
              />
            </div>

            {/* Stage filter */}
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-[#8E8B82] mr-1">구분:</span>
              <select
                id="table-stage-filter"
                value={tableStageFilter}
                onChange={(e) => setTableStageFilter(e.target.value as any)}
                className="bg-white border border-[#E8E4D9] text-xs rounded-xl px-2.5 py-1.5 focus:outline-none text-[#4A453E]"
              >
                <option value="all">전체 단계</option>
                <option value="전">수업 전 (Before)</option>
                <option value="후">수업 후 (After)</option>
              </select>
            </div>

            {/* Category filter */}
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-[#8E8B82] mr-1">카테고리:</span>
              <select
                id="table-category-filter"
                value={tableCategoryFilter}
                onChange={(e) => setTableCategoryFilter(e.target.value)}
                className="bg-white border border-[#E8E4D9] text-xs rounded-xl px-2.5 py-1.5 focus:outline-none text-[#4A453E]"
              >
                <option value="all">전체 카테고리</option>
                <option value="positive">A. 긍정과 에너지</option>
                <option value="calm">B. 차분과 평온</option>
                <option value="fatigue">C. 피로와 긴장</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border border-[#E8E4D9] rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F2ED] text-[#4A453E] font-bold border-b border-[#E8E4D9]">
                <tr>
                  <th className="py-3 px-3.5">타임스탬프</th>
                  <th className="py-3 px-3.5">이름</th>
                  <th className="py-3 px-3.5">구분</th>
                  <th className="py-3 px-3.5">감정 카테고리</th>
                  <th className="py-3 px-3.5">상세 감정</th>
                  <th className="py-3 px-3.5">주관식 멘트 (기대/소감)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4D9] text-[#4A453E]">
                {filteredTableResponses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#8E8B82]">
                      해당 조건의 응답 기록이 없습니다.
                    </td>
                  </tr>
                ) : (
                  filteredTableResponses.map((record) => (
                    <tr key={record.id} className="hover:bg-[#F5F2ED]/60 transition-colors">
                      <td className="py-3 px-3.5 text-[#8E8B82] font-mono text-[11px] whitespace-nowrap">
                        {record.timestamp}
                      </td>
                      <td className="py-3 px-3.5 font-bold text-[#4A453E] whitespace-nowrap">
                        {record.studentName}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        {record.stage === '전' ? (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5F2ED] text-[#5A5A40] border border-[#E8E4D9]">
                            수업 전
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            수업 후
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-[11px] text-[#8E8B82] whitespace-nowrap">
                        {record.categoryCode}
                      </td>
                      <td className="py-3 px-3.5 font-bold whitespace-nowrap text-[#4A453E]">
                        <span className="mr-1">{record.emotionEmoji || '✨'}</span>
                        <span>{record.emotion}</span>
                      </td>
                      <td className="py-3 px-3.5 text-[#4A453E] max-w-xs sm:max-w-md truncate">
                        {record.comment || <span className="text-[#8E8B82] italic">내용 없음</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Quick Demo reset buttons */}
          <div className="flex items-center justify-between text-xs text-[#8E8B82] pt-2">
            <span>총 {filteredTableResponses.length}개의 데이터 표시 중</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (confirm('샘플 데모 데이터를 다시 채워넣으시겠습니까?')) {
                    resetResponsesToSample();
                  }
                }}
                className="text-[#5A5A40] hover:underline text-[11px]"
              >
                샘플 데이터 채우기
              </button>
              <span>•</span>
              <button
                onClick={() => {
                  if (confirm('모든 응답 기록을 초기화(삭제)하시겠습니까?')) {
                    clearAllResponses();
                  }
                }}
                className="text-rose-600 hover:underline text-[11px]"
              >
                전체 응답 비우기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MULTI-DEVICE CLOUD SYNC (PROJECT KEY) & GOOGLE SHEETS */}
      {activeTab === 'sheets' && (
        <div className="space-y-6">
          {/* SECTION 1: Project Key Multi-Device Real-time Sync */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E8E4D9]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#5A5A40] text-white flex items-center justify-center shadow-sm shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-[#4A453E]">어느 기기에서나 실시간 동기화 (Project Key)</h3>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                      <span>실시간 클라우드 연결됨</span>
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8B82] mt-1">
                    동일한 <strong>프로젝트 키</strong>를 입력한 모든 스마트폰, 태블릿, PC에서 최신의 출석부 명단과 응답이 실시간으로 동기화됩니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Project Key Controls */}
            <div className="p-5 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#4A453E] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#5A5A40]" />
                    <span>현재 활성화된 프로젝트 키 (Project Key)</span>
                  </span>
                  <p className="text-[11px] text-[#8E8B82] mt-0.5">
                    반별/강의별로 독립된 키(예: <code>2025_CLASS_A</code>, <code>EDU_ROOM_1</code>)를 지정할 수 있습니다.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono font-bold text-[#5A5A40] bg-white px-3 py-1.5 rounded-xl border border-[#E8E4D9] shadow-inner">
                    {getProjectKey()}
                  </span>
                </div>
              </div>

              {/* Input form */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    id="admin-project-key-input"
                    type="text"
                    placeholder="프로젝트 키 입력 (예: CLASS_A, EDU_2025)"
                    value={projectKeyInput}
                    onChange={(e) => setProjectKeyInput(e.target.value.toUpperCase())}
                    className="w-full bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl pl-3.5 pr-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] font-mono font-bold text-[#4A453E]"
                  />
                </div>
                <button
                  id="admin-btn-apply-project-key"
                  disabled={isCloudSyncing || !projectKeyInput.trim()}
                  onClick={handleApplyProjectKey}
                  className="px-5 py-2.5 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isCloudSyncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{projectKeySaved ? '적용 완료!' : '프로젝트 키 적용 및 동기화'}</span>
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold text-[#8E8B82] mr-1">빠른 키 선택:</span>
                {['DEFAULT', 'CLASS_1', 'CLASS_2', 'EDU_WORKSHOP', 'MIND_2025'].map((keyName) => (
                  <button
                    key={keyName}
                    type="button"
                    onClick={() => {
                      setProjectKeyInput(keyName);
                    }}
                    className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors ${
                      projectKeyInput === keyName
                        ? 'bg-[#5A5A40] text-white border-[#5A5A40]'
                        : 'bg-white text-[#4A453E] border-[#E8E4D9] hover:bg-[#E8E4D9]'
                    }`}
                  >
                    {keyName}
                  </button>
                ))}
              </div>

              {/* Sync Actions (Pull, Push, QR Share) */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E8E4D9]">
                <button
                  id="admin-btn-force-pull"
                  disabled={isCloudSyncing}
                  onClick={handleForcePullServer}
                  className="px-3.5 py-2 bg-white hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-bold rounded-xl border border-[#E8E4D9] transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                  <span>서버에서 최신 데이터 즉시 가져오기 (Pull)</span>
                </button>

                <button
                  id="admin-btn-force-push"
                  disabled={isCloudSyncing}
                  onClick={handleForcePushServer}
                  className="px-3.5 py-2 bg-white hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-bold rounded-xl border border-[#E8E4D9] transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Cloud className="w-3.5 h-3.5 text-[#5A5A40]" />
                  <span>현재 기기 데이터 서버에 전체 백업 (Push)</span>
                </button>

                {onOpenShareQR && (
                  <button
                    id="admin-btn-sync-share-qr"
                    onClick={onOpenShareQR}
                    className="px-3.5 py-2 bg-[#5A5A40]/10 hover:bg-[#5A5A40]/20 text-[#5A5A40] text-xs font-bold rounded-xl border border-[#5A5A40]/30 transition-colors flex items-center gap-1.5 ml-auto"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>이 프로젝트 키가 포함된 QR코드 열기</span>
                  </button>
                )}
              </div>

              {cloudSyncMsg && (
                <div className="p-3 bg-white rounded-xl border border-[#5A5A40] text-xs font-semibold text-[#4A453E] animate-fade-in">
                  {cloudSyncMsg}
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: Integration Setup Box (Google Sheets Webhook) */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8E4D9]">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-[#4A453E]">구글 스프레드시트 (Google Apps Script) 영구 적재</h3>
                  <span className="text-[10px] font-bold text-[#5A5A40] bg-[#F5F2ED] px-2.5 py-0.5 rounded-full border border-[#E8E4D9]">
                    Spreadsheet Webhook
                  </span>
                </div>
                <p className="text-xs text-[#8E8B82] mt-1">
                  구글 시트에 데이터를 실시간 자동 적재할 수 있는 Google Apps Script 코드와 연동 설정입니다.
                </p>
              </div>

              <button
                id="btn-copy-gas-code"
                onClick={handleCopyGasCode}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-xs transition-colors shrink-0"
              >
                {copiedGasCode ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{copiedGasCode ? 'GAS 스크립트 복사됨!' : 'GAS 스크립트 복사'}</span>
              </button>
            </div>

            {/* 3 Sheets Architecture Visualizer */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] space-y-1.5">
                <div className="text-xs font-bold text-[#5A5A40] flex items-center gap-1">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Sheet 1: 응답 기록 (Responses)</span>
                </div>
                <p className="text-[11px] text-[#8E8B82] leading-relaxed">
                  타임스탬프, 날짜, 수업명, 이름, 구분(전/후), 감정 카테고리, 상세 감정, 기대/소감 멘트 자동 누적
                </p>
              </div>

              <div className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] space-y-1.5">
                <div className="text-xs font-bold text-[#5A5A40] flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>Sheet 2: 명단 관리 (Roster)</span>
                </div>
                <p className="text-[11px] text-[#8E8B82] leading-relaxed">
                  수업명별 참여자 명단 목록 보관 및 관리
                </p>
              </div>

              <div className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] space-y-1.5">
                <div className="text-xs font-bold text-[#5A5A40] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sheet 3: 감정 사전 (Dictionary)</span>
                </div>
                <p className="text-[11px] text-[#8E8B82] leading-relaxed">
                  A/B/C 카테고리 및 45+개 감정 단어 사전 정의
                </p>
              </div>
            </div>

            {/* Webhook URL Input Form */}
            <div className="p-5 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#4A453E]">
                  구글 앱스 스크립트 웹 앱 URL (Webhook URL)
                </label>
                {webhookInput && (
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                    연동 URL 등록됨
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="webhook-url-input"
                  type="url"
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  value={webhookInput}
                  onChange={(e) => setWebhookInput(e.target.value)}
                  className="flex-1 bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] font-mono text-[#4A453E]"
                />
                <button
                  id="btn-save-webhook"
                  onClick={handleSaveWebhook}
                  className="px-5 py-2.5 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-xs transition-colors shrink-0"
                >
                  {webhookSaved ? '저장 완료!' : '연동 URL 저장'}
                </button>
              </div>

              {/* Action buttons: Test & Bulk Sync */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E4D9]">
                <button
                  id="btn-test-webhook"
                  disabled={isSyncing}
                  onClick={handleTestWebhook}
                  className="px-3.5 py-2 bg-white hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-bold rounded-xl border border-[#E8E4D9] transition-colors disabled:opacity-50"
                >
                  🧪 1건 테스트 데이터 전송
                </button>
                <button
                  id="btn-sync-all-webhook"
                  disabled={isSyncing || responses.length === 0}
                  onClick={handleSyncAllToSheets}
                  className="px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>현재 저장된 {responses.length}개 전체 응답 구글 시트로 동기화</span>
                </button>
              </div>

              {syncStatus && (
                <div className="p-3 bg-white rounded-xl border border-[#5A5A40] text-xs font-semibold text-[#4A453E] animate-fade-in">
                  {syncStatus}
                </div>
              )}

              <p className="text-[11px] text-[#8E8B82]">
                💡 URL이 등록되면 참여자가 [수업 전] 또는 [수업 후] 기록을 제출할 때마다 구글 시트의 <strong>Raw Data</strong> 시트로 실시간 자동 전송됩니다.
              </p>
            </div>

            {/* Step-by-step Setup Guide */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-[#8E8B82] uppercase tracking-wider">3분 만에 구글 시트 연동하기</h4>
              <div className="space-y-2.5 text-xs text-[#4A453E]">
                <div className="flex items-start gap-2.5 p-3 bg-[#FDFCF8] border border-[#E8E4D9] rounded-xl">
                  <span className="w-5 h-5 rounded-full bg-[#5A5A40] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    1
                  </span>
                  <span>
                    Google Drive에서 새 <strong>'스프레드시트'</strong>를 생성하고 상단 메뉴 <strong>[확장 프로그램] &gt; [Apps Script]</strong>를 클릭합니다.
                  </span>
                </div>

                <div className="flex items-start gap-2.5 p-3 bg-[#FDFCF8] border border-[#E8E4D9] rounded-xl">
                  <span className="w-5 h-5 rounded-full bg-[#5A5A40] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    2
                  </span>
                  <span>
                    상단의 <strong>[GAS 스크립트 복사]</strong> 버튼을 눌러 코드를 복사한 뒤, Apps Script 에디터에 붙여넣고 저장(Ctrl+S)합니다.
                  </span>
                </div>

                <div className="flex items-start gap-2.5 p-3 bg-[#FDFCF8] border border-[#E8E4D9] rounded-xl">
                  <span className="w-5 h-5 rounded-full bg-[#5A5A40] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    3
                  </span>
                  <span>
                    상단 함수 목록에서 <strong>[setupSheets]</strong>를 선택하고 [실행] 버튼을 누르면 3개의 시트 탭이 자동 생성됩니다.
                  </span>
                </div>

                <div className="flex items-start gap-2.5 p-3 bg-[#FDFCF8] border border-[#E8E4D9] rounded-xl">
                  <span className="w-5 h-5 rounded-full bg-[#5A5A40] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    4
                  </span>
                  <span>
                    우측 상단 <strong>[배포] &gt; [새 배포] &gt; [웹 앱]</strong>을 선택하고 액세스 권한을 <strong>[모든 사용자(Anyone)]</strong>로 설정하여 배포 후 생성된 URL을 위 입력창에 등록하면 끝납니다!
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
