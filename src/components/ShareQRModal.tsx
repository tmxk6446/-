import React, { useState } from 'react';
import { X, Copy, Check, QrCode, Share2, Download, ExternalLink, Sparkles, Smartphone, KeyRound } from 'lucide-react';
import { getProjectKey } from '../utils/storage';

interface ShareQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionTitle: string;
  projectKey?: string;
}

export const ShareQRModal: React.FC<ShareQRModalProps> = ({
  isOpen,
  onClose,
  sessionTitle,
  projectKey,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentProjectKey = projectKey || getProjectKey();

  // Generate URL including project query param
  const getShareUrl = () => {
    if (typeof window === 'undefined') return 'https://mind-attendance.app';
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = new URL(base);
    url.searchParams.set('project', currentProjectKey);
    return url.toString();
  };

  const currentUrl = getShareUrl();

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(currentUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = currentUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      console.error('Failed to copy', e);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `[마음 출석부] ${sessionTitle}`,
          text: `오늘 수업 마음 출석부에 참여해 주세요! (${sessionTitle})`,
          url: currentUrl,
        });
      } catch (err) {
        console.log('Share canceled or failed', err);
      }
    } else {
      handleCopyLink();
    }
  };

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(
    currentUrl
  )}&margin=15`;

  const handleDownloadQR = () => {
    const link = document.createElement('a');
    link.href = qrImageUrl;
    link.download = `마음출석부_QR코드_${sessionTitle.replace(/[^a-zA-Z0-9가-힣]/g, '_')}.png`;
    link.target = '_blank';
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FDFCF8] w-full max-w-md rounded-[32px] border border-[#E8E4D9] shadow-2xl overflow-hidden animate-fade-in flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-[#E8E4D9] flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#5A5A40] text-white flex items-center justify-center shadow-sm">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#4A453E] flex items-center gap-1.5">
                <span>참여 링크 & QR코드</span>
              </h2>
              <p className="text-xs text-[#8E8B82] truncate max-w-[240px]">
                {sessionTitle}
              </p>
            </div>
          </div>

          <button
            id="btn-close-share-modal"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5F2ED] hover:bg-[#E8E4D9] text-[#8E8B82] hover:text-[#4A453E] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[80vh]">
          {/* QR Code Presentation Box */}
          <div className="bg-white rounded-3xl p-6 border border-[#E8E4D9] shadow-sm flex flex-col items-center text-center">
            <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F2ED] text-[#5A5A40] text-xs font-semibold border border-[#E8E4D9]">
                <Smartphone className="w-3.5 h-3.5" />
                <span>스마트폰 카메라로 즉시 스캔</span>
              </div>
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#5A5A40]/10 text-[#5A5A40] text-xs font-bold font-mono border border-[#5A5A40]/20">
                <KeyRound className="w-3 h-3" />
                <span>키: {currentProjectKey}</span>
              </div>
            </div>

            {/* QR display component */}
            <div className="p-2 bg-white rounded-2xl border-2 border-[#5A5A40]/30 shadow-inner mb-3">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                  currentUrl
                )}&margin=10`}
                alt="접속용 QR코드"
                width={200}
                height={200}
                className="rounded-xl object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <p className="text-xs text-[#4A453E] font-medium leading-relaxed mt-1">
              연수생 및 학생들이 별도 앱 설치 없이<br />
              카메라로 QR을 비추면 바로 출석부에 접속합니다.
            </p>

            <button
              id="btn-download-qr-image"
              onClick={handleDownloadQR}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A5A40] hover:text-[#484833] hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              <span>QR 이미지 파일로 저장하기</span>
            </button>
          </div>

          {/* Direct Link Copy Box */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#4A453E]">
              접속 주소 직접 복사 (채팅창 / 안내문용)
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-white border border-[#E8E4D9] rounded-2xl px-3.5 py-2.5 text-xs text-[#4A453E] font-mono truncate shadow-inner">
                {currentUrl}
              </div>
              <button
                id="btn-copy-share-url"
                onClick={handleCopyLink}
                className="shrink-0 px-4 py-2.5 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-bold rounded-2xl shadow-sm transition-all flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>복사됨!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>링크 복사</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Additional Share Options */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              id="btn-quick-native-share"
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#F5F2ED] hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-bold border border-[#E8E4D9] transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#5A5A40]" />
              <span>모바일로 공유하기</span>
            </button>

            <a
              href={currentUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#F5F2ED] hover:bg-[#E8E4D9] text-[#4A453E] text-xs font-bold border border-[#E8E4D9] transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-[#5A5A40]" />
              <span>새 창으로 열기</span>
            </a>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 bg-[#F5F2ED] border-t border-[#E8E4D9] text-center">
          <p className="text-[11px] text-[#8E8B82]">
            💡 대형 스크린이나 빔 프로젝터에 띄우시려면 우측 상단 <strong>[대형화면 모드]</strong>를 이용하세요.
          </p>
        </div>
      </div>
    </div>
  );
};
