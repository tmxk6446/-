import React, { useState } from 'react';
import { X, KeyRound, Cloud, Check, RefreshCw, Smartphone, Copy, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { getProjectKey, setProjectKey, syncWithServer, pushFullStateToServer } from '../utils/storage';

interface ProjectKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeyChanged?: (newKey: string) => void;
}

export const ProjectKeyModal: React.FC<ProjectKeyModalProps> = ({
  isOpen,
  onClose,
  onKeyChanged,
}) => {
  const currentKey = getProjectKey();
  const [inputKey, setInputKey] = useState(currentKey);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSaveAndSync = async () => {
    const cleanKey = (inputKey || 'DEFAULT').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
    if (!cleanKey) return;

    setIsSyncing(true);
    setStatusMessage('서버와 실시간 데이터를 동기화하는 중...');

    try {
      setProjectKey(cleanKey);
      if (onKeyChanged) onKeyChanged(cleanKey);

      // Sync from server
      const syncResult = await syncWithServer(cleanKey);
      
      // Also push current local state if newly created
      await pushFullStateToServer(cleanKey);

      setStatusMessage(`✅ 프로젝트 키 [${cleanKey}] 동기화 완료! (${syncResult.count}개 응답 수신)`);
      setTimeout(() => {
        onClose();
        setStatusMessage(null);
      }, 1200);
    } catch (err) {
      setStatusMessage(`❌ 동기화 실패: ${String(err)}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleQuickPreset = (preset: string) => {
    setInputKey(preset);
  };

  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}${window.location.pathname}?project=${encodeURIComponent(inputKey || currentKey)}`
    : '';

  const handleCopyShareLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FDFCF8] w-full max-w-lg rounded-[32px] border border-[#E8E4D9] shadow-2xl overflow-hidden animate-fade-in flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-[#E8E4D9] flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#5A5A40] text-white flex items-center justify-center shadow-sm">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#4A453E] flex items-center gap-2">
                <span>프로젝트 키 (실시간 기기 동기화)</span>
              </h2>
              <p className="text-xs text-[#8E8B82]">
                모든 스마트폰, 태블릿, PC 간 실시간 데이터 연동
              </p>
            </div>
          </div>

          <button
            id="btn-close-project-key-modal"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5F2ED] hover:bg-[#E8E4D9] text-[#8E8B82] hover:text-[#4A453E] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Active Status Box */}
          <div className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
              <div>
                <p className="text-[11px] font-bold text-[#8E8B82] uppercase tracking-wider">현재 연결된 프로젝트 키</p>
                <p className="text-base font-extrabold text-[#4A453E] font-mono tracking-tight">{currentKey}</p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>클라우드 동기화 활성</span>
            </span>
          </div>

          {/* Project Key Input */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#4A453E]">
              새 프로젝트 키 입력 또는 변경
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <KeyRound className="w-4 h-4 text-[#8E8B82] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="input-custom-project-key"
                  type="text"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value.toUpperCase())}
                  placeholder="예: 2025_CLASS_A, EDU_ROOM_1"
                  className="w-full bg-white border border-[#E8E4D9] rounded-2xl pl-10 pr-4 py-3 text-sm font-mono font-bold text-[#4A453E] focus:outline-none focus:border-[#5A5A40] transition-colors"
                />
              </div>
              <button
                id="btn-apply-project-key"
                disabled={isSyncing || !inputKey.trim()}
                onClick={handleSaveAndSync}
                className="px-5 py-3 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-2xl shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0"
              >
                {isSyncing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>적용 & 즉시 동기화</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-[#8E8B82]">추천 키 프리셋:</span>
            <div className="flex flex-wrap gap-1.5">
              {['DEFAULT', 'CLASS_1', 'CLASS_2', 'EDU_WORKSHOP', 'MIND_2025'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickPreset(preset)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-xl border transition-colors ${
                    inputKey === preset
                      ? 'bg-[#5A5A40] text-white border-[#5A5A40]'
                      : 'bg-white text-[#4A453E] border-[#E8E4D9] hover:bg-[#F5F2ED]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Share Link with Key */}
          <div className="p-4 bg-white rounded-2xl border border-[#E8E4D9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#4A453E] flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#5A5A40]" />
                <span>이 프로젝트 키가 포함된 학생용 접속 링크</span>
              </span>
              <button
                id="btn-copy-project-share-url"
                onClick={handleCopyShareLink}
                className="text-xs font-bold text-[#5A5A40] hover:underline flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '복사 완료!' : '링크 복사'}</span>
              </button>
            </div>
            <p className="text-[11px] text-[#8E8B82] font-mono truncate bg-[#F5F2ED] p-2 rounded-xl border border-[#E8E4D9]">
              {shareUrl}
            </p>
          </div>

          {/* Status feedback */}
          {statusMessage && (
            <div className="p-3 bg-white rounded-xl border border-[#5A5A40] text-xs font-semibold text-[#4A453E] animate-fade-in">
              {statusMessage}
            </div>
          )}

          {/* Explanatory Guide */}
          <div className="text-xs text-[#8E8B82] leading-relaxed space-y-1 bg-[#F5F2ED] p-3.5 rounded-2xl border border-[#E8E4D9]">
            <p className="font-semibold text-[#4A453E]">💡 멀티 디바이스 동기화 안내</p>
            <p>1. 같은 <strong>프로젝트 키</strong>를 가진 모든 기기(스마트폰, 태블릿, PC)는 실시간으로 데이터를 공유합니다.</p>
            <p>2. 연수생/학생들이 QR코드를 스캔하면 현재 설정된 프로젝트 키로 자동 연결됩니다.</p>
            <p>3. 반별/차시별로 독립된 데이터를 관리하고 싶다면 다른 프로젝트 키(예: <code>CLASS_2</code>)를 사용하세요.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F5F2ED] border-t border-[#E8E4D9] flex justify-end">
          <button
            id="btn-modal-done"
            onClick={onClose}
            className="px-5 py-2.5 bg-white hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-bold rounded-xl border border-[#E8E4D9] transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
