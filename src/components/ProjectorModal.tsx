import React, { useState } from 'react';
import { X, QrCode, SunMedium, MoonStar, Users, Heart, Maximize2, Minimize2 } from 'lucide-react';
import { QRCodeDisplay } from './QRCodeDisplay';
import { CategoryId, EmotionCategory, ResponseRecord, Session } from '../types';

interface ProjectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: Session;
  categories: EmotionCategory[];
  responses: ResponseRecord[];
}

export const ProjectorModal: React.FC<ProjectorModalProps> = ({
  isOpen,
  onClose,
  session,
  responses,
}) => {
  const [projectorStage, setProjectorStage] = useState<'before' | 'after'>('before');
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://mind-attendance.app';

  // Filter responses for this session
  const sessionResponses = responses.filter((r) => r.sessionId === session.id);
  const beforeResponses = sessionResponses.filter((r) => r.stage === '전');
  const afterResponses = sessionResponses.filter((r) => r.stage === '후');

  const activeResponses = projectorStage === 'before' ? beforeResponses : afterResponses;
  const totalStudents = session.students?.length || 0;
  const currentCount = activeResponses.length;
  const percentage = totalStudents > 0 ? Math.round((currentCount / totalStudents) * 100) : 0;

  // Category counts
  const categoryCounts: Record<CategoryId, number> = {
    positive: activeResponses.filter((r) => r.categoryId === 'positive').length,
    calm: activeResponses.filter((r) => r.categoryId === 'calm').length,
    fatigue: activeResponses.filter((r) => r.categoryId === 'fatigue').length,
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1F1E1B]/98 backdrop-blur-xl flex flex-col text-[#FDFCF8] overflow-y-auto font-sans">
      {/* Top Bar */}
      <div className="p-4 sm:p-6 flex items-center justify-between border-b border-[#3A3831]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#5A5A40] text-white flex items-center justify-center font-bold shadow-sm">
            <Heart className="w-5 h-5 fill-white/20" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-[#C5BFA8] uppercase tracking-wider block">
              대형 스크린 프로젝터 모드
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[#FDFCF8] truncate max-w-md sm:max-w-xl">
              {session.title}
            </h2>
          </div>
        </div>

        {/* Stage Toggle & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex p-1 bg-[#2B2924] rounded-2xl border border-[#3E3B33]">
            <button
              onClick={() => setProjectorStage('before')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                projectorStage === 'before'
                  ? 'bg-[#5A5A40] text-white shadow-sm'
                  : 'text-[#9E9B90] hover:text-white'
              }`}
            >
              <SunMedium className="w-3.5 h-3.5" />
              <span>수업 시작 전</span>
            </button>
            <button
              onClick={() => setProjectorStage('after')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                projectorStage === 'after'
                  ? 'bg-[#5A5A40] text-white shadow-sm'
                  : 'text-[#9E9B90] hover:text-white'
              }`}
            >
              <MoonStar className="w-3.5 h-3.5" />
              <span>수업 마친 후</span>
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2.5 text-[#9E9B90] hover:text-white bg-[#2B2924] rounded-xl border border-[#3E3B33]"
            title="전체화면 토글"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-2.5 text-[#9E9B90] hover:text-white bg-[#2B2924] rounded-xl border border-[#3E3B33]"
            title="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Big Display Area */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-6 sm:p-10 flex flex-col justify-center gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: QR Code & Connection Instructions */}
          <div className="lg:col-span-5 flex flex-col items-center text-center space-y-4 bg-[#2B2924] rounded-[32px] p-8 border border-[#3E3B33] shadow-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3D3A32] text-[#E0DBC8] text-xs font-bold border border-[#4F4B41]">
              <QrCode className="w-3.5 h-3.5" />
              <span>스마트폰 카메라로 접속</span>
            </div>

            <h3 className="text-2xl font-bold text-white">
              {projectorStage === 'before' ? '수업 시작 전 마음 출석!' : '수업 마치고 소감 남기기!'}
            </h3>
            <p className="text-xs sm:text-sm text-[#B5B0A2] max-w-xs leading-relaxed">
              {projectorStage === 'before'
                ? 'QR코드를 스캔하여 본인 이름을 선택하고 오늘의 마음과 기대평을 남겨주세요.'
                : 'QR코드를 스캔하여 수업 후 변화된 감정과 소감을 남겨주세요.'}
            </p>

            {/* QR Code Container */}
            <div className="p-3 bg-white rounded-2xl shadow-xl">
              <QRCodeDisplay value={currentUrl} size={190} />
            </div>

            <div className="text-xs text-[#8E8B82] font-mono break-all max-w-xs">
              {currentUrl}
            </div>
          </div>

          {/* Right Column: Live Participation & Mood Thermometer */}
          <div className="lg:col-span-7 space-y-6">
            {/* Live Counter Card */}
            <div className="bg-[#2B2924] rounded-[32px] p-6 sm:p-8 border border-[#3E3B33] shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C5BFA8]" />
                  <span className="text-sm font-bold text-[#E0DBC8]">실시간 참여 현황</span>
                </div>
                <span className="text-xs font-bold px-3 py-1 bg-[#3D3A32] rounded-full text-[#E0DBC8] border border-[#4F4B41]">
                  {percentage}% 완료
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-5xl sm:text-6xl font-black text-white tracking-tight">{currentCount}</span>
                <span className="text-xl font-bold text-[#8E8B82]">/ {totalStudents}명 참여</span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-[#1F1E1B] h-4 rounded-full overflow-hidden p-0.5 border border-[#3E3B33]">
                <div
                  className="h-full rounded-full transition-all duration-700 bg-[#5A5A40]"
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
            </div>

            {/* Category Mood Distribution */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-[#2B2924] p-4 sm:p-5 rounded-2xl border border-[#3E3B33] text-center">
                <span className="text-2xl block mb-1">✨</span>
                <span className="text-xs font-bold text-[#34D399] block">긍정과 에너지</span>
                <span className="text-2xl font-black text-white mt-1 block">{categoryCounts.positive}명</span>
              </div>

              <div className="bg-[#2B2924] p-4 sm:p-5 rounded-2xl border border-[#3E3B33] text-center">
                <span className="text-2xl block mb-1">🌿</span>
                <span className="text-xs font-bold text-[#38BDF8] block">차분과 평온</span>
                <span className="text-2xl font-black text-white mt-1 block">{categoryCounts.calm}명</span>
              </div>

              <div className="bg-[#2B2924] p-4 sm:p-5 rounded-2xl border border-[#3E3B33] text-center">
                <span className="text-2xl block mb-1">🥱</span>
                <span className="text-xs font-bold text-[#FB7185] block">피로와 긴장</span>
                <span className="text-2xl font-black text-white mt-1 block">{categoryCounts.fatigue}명</span>
              </div>
            </div>

            {/* Live Ticker of Recent Student Submissions */}
            <div className="bg-[#2B2924] rounded-2xl p-4 border border-[#3E3B33] space-y-2">
              <span className="text-[11px] font-bold text-[#8E8B82] uppercase tracking-wider block">
                실시간 최근 참여자
              </span>
              <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto pr-1 custom-scrollbar">
                {activeResponses.length === 0 ? (
                  <span className="text-xs text-[#8E8B82] italic py-1">아직 제출된 응답이 없습니다. 첫 번째로 참여해보세요!</span>
                ) : (
                  activeResponses.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-1.5 bg-[#1F1E1B] px-3 py-1.5 rounded-xl border border-[#3E3B33] text-xs font-semibold text-[#E0DBC8]"
                    >
                      <span className="font-bold text-white">{r.studentName}</span>
                      <span>•</span>
                      <span>{r.emotionEmoji} {r.emotion}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
