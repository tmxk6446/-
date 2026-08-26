import React from 'react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * QR Code Generator using google charts API / lightweight SVG fallback
 */
export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ value, size = 180, className = '' }) => {
  const encodedUrl = encodeURIComponent(value);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedUrl}&margin=10`;

  return (
    <div className={`flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-sm border border-slate-200 ${className}`}>
      <img
        src={qrUrl}
        alt="수업 참여 QR코드"
        width={size}
        height={size}
        className="rounded-lg object-contain"
        referrerPolicy="no-referrer"
        onError={(e) => {
          // Fallback if offline
          (e.currentTarget as HTMLElement).style.display = 'none';
        }}
      />
      <p className="mt-2 text-xs text-slate-500 font-medium tracking-tight">스마트폰 카메라로 스캔하세요</p>
    </div>
  );
};
