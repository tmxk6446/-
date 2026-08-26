import React, { useState, useMemo } from 'react';
import { Sparkles, SunMedium, MoonStar, ArrowRight, UserCheck, CheckCircle2, Search, UserPlus, Users, Calendar, AlertCircle, Heart, QrCode, Share2 } from 'lucide-react';
import { ResponseRecord, Session } from '../types';

interface MainScreenProps {
  sessions: Session[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  selectedStudent: string;
  onSelectStudent: (name: string) => void;
  onStartBefore: () => void;
  onStartAfter: () => void;
  responses: ResponseRecord[];
  onOpenShareQR?: () => void;
}

export const MainScreen: React.FC<MainScreenProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  selectedStudent,
  onSelectStudent,
  onStartBefore,
  onStartAfter,
  responses,
  onOpenShareQR,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [customNameInput, setCustomNameInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [validationWarning, setValidationWarning] = useState<string | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const students = activeSession?.students || [];

  // Filter students by search
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    return students.filter((s) => s.toLowerCase().includes(searchQuery.toLowerCase().trim()));
  }, [students, searchQuery]);

  // Session responses today
  const sessionResponses = useMemo(() => {
    return responses.filter((r) => r.sessionId === activeSessionId);
  }, [responses, activeSessionId]);

  const beforeResponses = sessionResponses.filter((r) => r.stage === '전');
  const afterResponses = sessionResponses.filter((r) => r.stage === '후');

  // Calculate mood percentages
  const totalResponsesCount = sessionResponses.length;
  const positiveCount = sessionResponses.filter((r) => r.categoryId === 'positive').length;
  const calmCount = sessionResponses.filter((r) => r.categoryId === 'calm').length;
  const fatigueCount = sessionResponses.filter((r) => r.categoryId === 'fatigue').length;

  const positivePercent = totalResponsesCount > 0 ? Math.round((positiveCount / totalResponsesCount) * 100) : 0;
  const calmPercent = totalResponsesCount > 0 ? Math.round((calmCount / totalResponsesCount) * 100) : 0;
  const fatiguePercent = totalResponsesCount > 0 ? Math.round((fatigueCount / totalResponsesCount) * 100) : 0;

  // Selected student status
  const studentBefore = sessionResponses.find((r) => r.studentName === selectedStudent && r.stage === '전');
  const studentAfter = sessionResponses.find((r) => r.studentName === selectedStudent && r.stage === '후');

  const handleStudentClick = (name: string) => {
    onSelectStudent(name);
    setValidationWarning(null);
    setShowCustomInput(false);
  };

  const handleCustomNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNameInput.trim()) return;
    onSelectStudent(customNameInput.trim());
    setValidationWarning(null);
    setShowCustomInput(false);
    setCustomNameInput('');
  };

  const handleBeforeClick = () => {
    if (!selectedStudent) {
      setValidationWarning('먼저 아래 명단에서 본인의 이름을 선택하거나 입력해주세요!');
      return;
    }
    onStartBefore();
  };

  const handleAfterClick = () => {
    if (!selectedStudent) {
      setValidationWarning('먼저 아래 명단에서 본인의 이름을 선택하거나 입력해주세요!');
      return;
    }
    onStartAfter();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-[32px] bg-white border border-[#E8E4D9] p-6 sm:p-8 shadow-sm">
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F2ED] border border-[#E8E4D9] text-[#5A5A40] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#5A5A40]" />
              <span>오늘의 마음 연결 플랫폼</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4A453E] tracking-tight leading-tight">
              반가워요! 오늘 나의 마음 온도는 몇 도인가요?
            </h1>
            <p className="text-[#8E8B82] text-sm sm:text-base leading-relaxed">
              수업 시작 전 솔직한 기대감과, 수업 후 나에게 남은 의미 있는 변화를 가볍게 기록해보세요.
            </p>

            {/* Quick Share & QR Action Buttons */}
            {onOpenShareQR && (
              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  id="btn-hero-share-qr"
                  onClick={onOpenShareQR}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-full shadow-sm transition-all"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>참여자 접속 링크 & QR코드 열기</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Stats Pill */}
          <div className="shrink-0 bg-[#F5F2ED] rounded-2xl p-5 border border-[#E8E4D9] text-center min-w-[190px]">
            <div className="flex items-center justify-center gap-1.5 text-xs text-[#8E8B82] font-semibold mb-1">
              <Users className="w-3.5 h-3.5 text-[#5A5A40]" />
              <span>오늘 출석 현황</span>
            </div>
            <div className="text-3xl font-black text-[#4A453E]">
              {new Set(sessionResponses.map((r) => r.studentName)).size}
              <span className="text-sm font-semibold text-[#8E8B82] ml-1">/ {students.length}명</span>
            </div>
            <div className="text-[11px] text-[#8E8B82] mt-1.5 flex items-center justify-center gap-2 font-medium">
              <span className="text-[#5A5A40] font-bold">시작 전 {beforeResponses.length}</span>
              <span>•</span>
              <span className="text-emerald-700 font-bold">마친 후 {afterResponses.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Validation Alert */}
      {validationWarning && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm flex items-center gap-2 animate-pulse">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-semibold">{validationWarning}</span>
        </div>
      )}

      {/* Selected Student Banner (if any) */}
      {selectedStudent && (
        <div className="flex items-center justify-between bg-[#F5F2ED] px-5 py-3 rounded-2xl border border-[#E8E4D9]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#5A5A40]"></span>
            <span className="text-xs text-[#8E8B82]">현재 선택된 참여자:</span>
            <strong className="text-sm font-bold text-[#4A453E] underline underline-offset-4">{selectedStudent}</strong>
          </div>
          <button
            onClick={() => onSelectStudent('')}
            className="text-xs text-[#8E8B82] hover:text-[#4A453E] font-medium"
          >
            선택 해제
          </button>
        </div>
      )}

      {/* Step 1 & Step 2 Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1: 수업 시작 전 기분 기록하기 */}
        <div
          id="btn-step-before"
          onClick={handleBeforeClick}
          className={`bg-white p-8 rounded-[32px] border transition-all cursor-pointer shadow-sm hover:shadow-md flex flex-col items-center text-center group ${
            studentBefore
              ? 'border-emerald-300 bg-[#F5F2ED]/40'
              : 'border-[#E8E4D9] hover:border-[#5A5A40]'
          }`}
        >
          <div className="w-16 h-16 bg-[#E0E7FF] text-[#4F46E5] rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <SunMedium className="w-8 h-8" />
          </div>

          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E8B82] mb-1">
            STEP 1. PRE-SESSION
          </span>
          <h3 className="text-xl font-bold text-[#4A453E] mb-2">
            수업 시작 전 기분
          </h3>
          <p className="text-sm text-[#8E8B82] leading-relaxed max-w-xs mb-6">
            현재 기분을 기록하고<br />오늘 수업의 기대감을 남겨주세요.
          </p>

          <button
            type="button"
            className={`mt-auto px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-sm flex items-center gap-2 ${
              studentBefore
                ? 'bg-[#F5F2ED] text-[#5A5A40] border border-[#E8E4D9]'
                : 'bg-[#5A5A40] text-white hover:bg-[#484833]'
            }`}
          >
            <span>{studentBefore ? `기록 완료됨 (${studentBefore.emotion})` : '기록하기'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Step 2: 수업 마치고 소감 남기기 */}
        <div
          id="btn-step-after"
          onClick={handleAfterClick}
          className={`bg-white p-8 rounded-[32px] border-2 transition-all cursor-pointer shadow-sm hover:shadow-md flex flex-col items-center text-center group relative ${
            studentAfter
              ? 'border-emerald-400 bg-emerald-50/30'
              : 'border-[#5A5A40]'
          }`}
        >
          <div className="absolute -top-3 right-8 bg-[#5A5A40] text-white text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider shadow-sm">
            지금 입력 시간
          </div>

          <div className="w-16 h-16 bg-[#FEF3C7] text-[#D97706] rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <MoonStar className="w-8 h-8" />
          </div>

          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E8B82] mb-1">
            STEP 2. POST-SESSION
          </span>
          <h3 className="text-xl font-bold text-[#4A453E] mb-2">
            수업 마치고 소감
          </h3>
          <p className="text-sm text-[#8E8B82] leading-relaxed max-w-xs mb-6">
            변화된 마음을 확인하고<br />소중한 소감을 들려주세요.
          </p>

          <button
            type="button"
            className={`mt-auto px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-sm flex items-center gap-2 ${
              studentAfter
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-[#5A5A40] text-white hover:bg-[#484833]'
            }`}
          >
            <span>{studentAfter ? `소감 완료됨 (${studentAfter.emotion})` : '소감 남기기'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mood Thermometer (Visual Chart) */}
      <div className="bg-white rounded-[32px] border border-[#E8E4D9] p-6 sm:p-8 flex flex-col shadow-sm">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E8E4D9]">
          <h3 className="font-bold flex items-center gap-2.5 text-lg text-[#4A453E]">
            <span className="w-1.5 h-6 bg-[#5A5A40] rounded-full"></span>
            오늘 우리 반 마음 온도
          </h3>
          <span className="text-xs text-[#8E8B82] font-semibold">
            총 {totalResponsesCount}건의 마음 응답 집계
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-6 items-end pb-4 pt-6">
          {/* Positive bar */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-full bg-[#ECFDF5] rounded-2xl relative flex items-end justify-center border border-[#10B981]/20" style={{ height: '150px' }}>
              <div
                className="w-full bg-[#10B981] rounded-b-2xl opacity-85 transition-all duration-700"
                style={{ height: `${Math.max(positivePercent, 10)}%` }}
              />
              <span className="absolute -top-7 font-bold text-[#059669] text-xl">
                {positivePercent}%
              </span>
            </div>
            <div className="text-center">
              <span className="text-xs sm:text-sm font-bold text-[#4A453E] block">A. 긍정과 에너지</span>
              <span className="text-[11px] text-[#8E8B82]">{positiveCount}명</span>
            </div>
          </div>

          {/* Calm bar */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-full bg-[#F0F9FF] rounded-2xl relative flex items-end justify-center border border-[#0EA5E9]/20" style={{ height: '150px' }}>
              <div
                className="w-full bg-[#0EA5E9] rounded-b-2xl opacity-85 transition-all duration-700"
                style={{ height: `${Math.max(calmPercent, 10)}%` }}
              />
              <span className="absolute -top-7 font-bold text-[#0284C7] text-xl">
                {calmPercent}%
              </span>
            </div>
            <div className="text-center">
              <span className="text-xs sm:text-sm font-bold text-[#4A453E] block">B. 차분과 평온</span>
              <span className="text-[11px] text-[#8E8B82]">{calmCount}명</span>
            </div>
          </div>

          {/* Fatigue bar */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-full bg-[#FFF1F2] rounded-2xl relative flex items-end justify-center border border-[#F43F5E]/20" style={{ height: '150px' }}>
              <div
                className="w-full bg-[#F43F5E] rounded-b-2xl opacity-85 transition-all duration-700"
                style={{ height: `${Math.max(fatiguePercent, 10)}%` }}
              />
              <span className="absolute -top-7 font-bold text-[#E11D48] text-xl">
                {fatiguePercent}%
              </span>
            </div>
            <div className="text-center">
              <span className="text-xs sm:text-sm font-bold text-[#4A453E] block">C. 피로와 긴장</span>
              <span className="text-[11px] text-[#8E8B82]">{fatigueCount}명</span>
            </div>
          </div>
        </div>
      </div>

      {/* Session & Student Selector Box */}
      <div className="bg-white rounded-[32px] border border-[#E8E4D9] p-6 sm:p-8 shadow-sm space-y-6">
        {/* Session Selector Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E4D9]">
          <div>
            <span className="text-xs font-bold text-[#8E8B82] uppercase tracking-wider">현재 수업 세션</span>
            <div className="flex items-center gap-2 mt-0.5">
              <h3 className="text-lg font-bold text-[#4A453E]">{activeSession?.title}</h3>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#8E8B82] mt-1">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#8E8B82]" />
                {activeSession?.date || '오늘'}
              </span>
              {activeSession?.instructor && <span>강사/교사: {activeSession.instructor}</span>}
            </div>
          </div>

          {/* Session Switch dropdown for quick select */}
          {sessions.length > 1 && (
            <div className="text-left sm:text-right">
              <label className="block text-[11px] font-semibold text-[#8E8B82] mb-1">수업 세션 변경</label>
              <select
                id="main-session-dropdown"
                value={activeSessionId}
                onChange={(e) => onSelectSession(e.target.value)}
                className="bg-[#F5F2ED] border border-[#E8E4D9] text-xs font-bold rounded-xl px-3 py-2 text-[#4A453E] focus:outline-none focus:ring-2 focus:ring-[#5A5A40]"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Student Name Selection Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#4A453E] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#5A5A40]" />
                명단에서 이름 선택 ({students.length}명 등록됨)
              </h4>
              <p className="text-xs text-[#8E8B82] mt-0.5">본인의 이름을 클릭하여 출석 단계를 시작하세요.</p>
            </div>

            {/* Quick search input */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8E8B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="student-search-input"
                  type="text"
                  placeholder="이름 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-[#FDFCF8] border border-[#E8E4D9] text-xs rounded-xl pl-8 pr-3 py-1.5 w-36 sm:w-44 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
                />
              </div>

              <button
                id="btn-toggle-custom-name"
                onClick={() => setShowCustomInput(!showCustomInput)}
                className="text-xs font-semibold text-[#4A453E] hover:text-[#5A5A40] px-2.5 py-1.5 rounded-xl border border-[#E8E4D9] bg-[#FDFCF8] hover:bg-[#F5F2ED] flex items-center gap-1 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#5A5A40]" />
                <span>직접 입력</span>
              </button>
            </div>
          </div>

          {/* Custom Name Input (if not in list) */}
          {showCustomInput && (
            <form onSubmit={handleCustomNameSubmit} className="p-3 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] flex items-center gap-2">
              <input
                id="custom-name-field"
                type="text"
                placeholder="명단에 없는 경우 이름을 직접 입력하세요"
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                className="flex-1 bg-white border border-[#E8E4D9] text-xs sm:text-sm rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
                autoFocus
              />
              <button
                id="btn-submit-custom-name"
                type="submit"
                className="px-4 py-2 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
              >
                선택 완료
              </button>
            </form>
          )}

          {/* Student Names Grid / Chips */}
          <div className="max-h-64 overflow-y-auto p-1 pr-2 custom-scrollbar">
            {filteredStudents.length === 0 ? (
              <div className="py-8 text-center text-[#8E8B82] text-xs">
                검색된 이름이 없습니다. [직접 입력] 버튼으로 이름을 작성해보세요.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {filteredStudents.map((name) => {
                  const isSelected = selectedStudent === name;
                  const hasBefore = sessionResponses.some((r) => r.studentName === name && r.stage === '전');
                  const hasAfter = sessionResponses.some((r) => r.studentName === name && r.stage === '후');

                  return (
                    <div
                      key={name}
                      id={`student-chip-${name}`}
                      onClick={() => handleStudentClick(name)}
                      className={`p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between text-xs ${
                        isSelected
                          ? 'bg-[#5A5A40] text-white shadow-lg shadow-[#5A5A4022] font-bold ring-4 ring-[#5A5A4011] border border-[#5A5A40]'
                          : hasBefore && hasAfter
                          ? 'bg-[#F5F2ED] border border-[#E8E4D9] font-medium text-[#5A5A40]'
                          : hasBefore
                          ? 'bg-[#F5F2ED] border border-[#E8E4D9] text-[#4A453E]'
                          : 'bg-[#FDFCF8] hover:bg-[#F5F2ED] border border-[#E8E4D9] text-[#4A453E]'
                      }`}
                    >
                      <span className="truncate mr-1 font-medium">{name}</span>
                      
                      {/* Status indicator badge */}
                      <div className="flex items-center gap-1 shrink-0">
                        {hasBefore && hasAfter ? (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-md border ${
                            isSelected
                              ? 'bg-white/20 text-white border-white/30'
                              : 'bg-white text-[#5A5A40] border-[#E8E4D9]'
                          }`}>
                            완료
                          </span>
                        ) : hasBefore ? (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-md border ${
                            isSelected
                              ? 'bg-white/20 text-white border-white/30'
                              : 'bg-white text-[#8E8B82] border-[#E8E4D9]'
                          }`}>
                            시작전
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-end gap-4 text-[11px] text-[#8E8B82] pt-3 border-t border-[#E8E4D9]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#5A5A40]"></span>
              선택됨
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              전후 기록 완료
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
