import React from 'react';
import { Heart, LayoutDashboard, Presentation, QrCode, ChevronDown, KeyRound, Cloud } from 'lucide-react';
import { Session } from '../types';
import { getProjectKey } from '../utils/storage';

interface NavbarProps {
  currentView: 'main' | 'before' | 'after' | 'admin';
  onNavigate: (view: 'main' | 'before' | 'after' | 'admin') => void;
  sessions: Session[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onOpenProjector: () => void;
  onOpenShareQR: () => void;
  onOpenProjectKey: () => void;
  isAdminUnlocked: boolean;
  onAdminClick: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  sessions,
  activeSessionId,
  onSelectSession,
  onOpenProjector,
  onOpenShareQR,
  onOpenProjectKey,
  isAdminUnlocked,
  onAdminClick,
}) => {
  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const projectKey = getProjectKey();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8E4D9]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-18 sm:h-20 flex items-center justify-between gap-3">
        {/* Logo & Title */}
        <div
          id="nav-logo"
          onClick={() => onNavigate('main')}
          className="flex items-center gap-3.5 cursor-pointer select-none group"
        >
          <div className="w-10 h-10 bg-[#5A5A40] rounded-xl flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Heart className="w-5 h-5 fill-white/20" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#4A453E] text-xl tracking-tight">마음 출석부</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-[#F5F2ED] text-[#5A5A40] px-2 py-0.5 rounded-full border border-[#E8E4D9]">
                Before & After
              </span>
            </div>
            <p className="text-xs text-[#8E8B82] uppercase tracking-widest hidden sm:block">Emotion Attendance System</p>
          </div>
        </div>

        {/* Center: Session Switcher & Project Key */}
        <div className="hidden lg:flex items-center gap-2">
          {/* Project Key Indicator */}
          <button
            id="nav-project-key-btn"
            onClick={onOpenProjectKey}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#F5F2ED] hover:bg-[#E8E4D9] rounded-full border border-[#E8E4D9] text-xs font-mono font-bold text-[#5A5A40] transition-colors"
            title="프로젝트 키 설정 / 기기 간 실시간 동기화"
          >
            <Cloud className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-[#8E8B82] font-sans text-[11px]">키:</span>
            <span>{projectKey}</span>
          </button>

          {/* Session Switcher */}
          <div className="flex items-center gap-2 bg-[#F5F2ED] px-4 py-2 rounded-full border border-[#E8E4D9]">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shrink-0"></span>
            <div className="relative flex items-center">
              <span className="text-xs font-semibold text-[#8E8B82] mr-1.5 shrink-0">현재 세션:</span>
              <select
                id="nav-session-select"
                value={activeSessionId}
                onChange={(e) => onSelectSession(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#4A453E] pr-6 pl-0.5 py-0.5 focus:outline-none cursor-pointer appearance-none max-w-[200px] truncate"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#8E8B82] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Right Navigation & Tools */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Project Key for mobile/tablet */}
          <button
            id="nav-mobile-key-btn"
            onClick={onOpenProjectKey}
            className="lg:hidden flex items-center gap-1 px-2.5 py-2 text-xs font-mono font-bold text-[#5A5A40] bg-[#F5F2ED] hover:bg-[#E8E4D9] rounded-xl transition-colors border border-[#E8E4D9]"
            title="프로젝트 키 동기화"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="truncate max-w-[60px]">{projectKey}</span>
          </button>

          {/* Share Link & QR Code Button */}
          <button
            id="nav-share-qr-btn"
            onClick={onOpenShareQR}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#5A5A40] bg-[#F5F2ED] hover:bg-[#E8E4D9] rounded-xl transition-colors border border-[#E8E4D9]"
            title="학생/연수생 접속 링크 복사 및 QR코드 생성"
          >
            <QrCode className="w-4 h-4 text-[#5A5A40]" />
            <span className="hidden sm:inline">접속링크 & QR</span>
          </button>

          {/* Projector / Large Screen Button */}
          <button
            id="nav-projector-btn"
            onClick={onOpenProjector}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4A453E] bg-[#F5F2ED] hover:bg-[#E8E4D9] rounded-xl transition-colors border border-[#E8E4D9]"
            title="빔 프로젝터 화면 띄우기 (QR코드 & 실시간 집계)"
          >
            <Presentation className="w-4 h-4 text-[#5A5A40]" />
            <span className="hidden sm:inline">대형화면 모드</span>
          </button>

          {/* Admin / Teacher Switch Button */}
          <button
            id="nav-admin-toggle-btn"
            onClick={onAdminClick}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all border ${
              currentView === 'admin'
                ? 'bg-[#5A5A40] text-white border-[#5A5A40] shadow-sm'
                : 'bg-white hover:bg-[#F5F2ED] text-[#4A453E] border-[#E8E4D9]'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 ${currentView === 'admin' ? 'text-amber-200' : 'text-[#5A5A40]'}`} />
            <span>{currentView === 'admin' ? '참여자 화면' : '선생님 관리자'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

