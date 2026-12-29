import React from 'react';

interface PhuMyHungLogoProps {
  variant?: 'sidebar' | 'banner' | 'card';
  lang?: 'en' | 'vi';
}

export const PhuMyHungLogo: React.FC<PhuMyHungLogoProps> = ({
  variant = 'sidebar',
  lang = 'vi',
}) => {
  if (variant === 'card') {
    return (
      <div className="inline-flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-linear-to-br from-[#e8b900] to-[#c49700] flex items-center justify-center shadow-xs border border-[#f7da63]/50 shrink-0">
          <svg
            viewBox="0 0 32 32"
            className="w-5 h-5 text-[#0b1d33]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M4 25H28M7 25V13L13 9V25M13 15H19V25M19 25V7L25 11V25"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="5" r="1.6" fill="currentColor" />
          </svg>
        </div>
        <div className="leading-tight">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#f1d575]">
            {lang === 'en' ? 'INVESTOR · PMH' : 'CHỦ ĐẦU TƯ · PMH'}
          </div>
          <div className="text-xs font-extrabold text-white">
            {lang === 'en' ? 'Phu My Hung Corp.' : 'Phú Mỹ Hưng Corp.'}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#e8b900] text-[#0b1d33] shadow-2xs">
        <svg
          viewBox="0 0 28 28"
          className="w-4 h-4 text-[#0b1d33] shrink-0"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M3 23H25M6 23V12L12 8V23M12 14H17V23M17 23V6L22 9.5V23"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[10px] font-extrabold uppercase tracking-wider">
          {lang === 'en'
            ? 'PHU MY HUNG · CRESCENT LAKE · LOT CR5-1B'
            : 'PHÚ MỸ HƯNG · KHU HỒ BÁN NGUYỆT · LÔ CR5-1B'}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#f2c929] via-[#e8b900] to-[#c79800] p-0.5 shadow-sm shrink-0">
        <div className="w-full h-full rounded-[10px] bg-[#0b1d33] flex flex-col items-center justify-center border border-[#e8b900]/40">
          <svg
            viewBox="0 0 32 24"
            className="w-5 h-4 text-[#e8b900]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M3 21H29M6 21V10L12 6V21M12 12H19V21M19 21V4L26 8.5V21"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[7px] font-black tracking-widest text-[#e8b900] leading-none mt-0.5">
            PMH
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="inline-flex items-center gap-1.5">
          <span className="bg-[#e8b900] text-[#0b1d33] px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider uppercase">
            PHÚ MỸ HƯNG
          </span>
        </div>
        <h1 className="text-[19px] font-extrabold text-white tracking-tight mt-1 leading-tight truncate">
          CR5-1B Project
        </h1>
      </div>
    </div>
  );
};
