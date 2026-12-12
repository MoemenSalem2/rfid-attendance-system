'use client';

import { useI18n } from '@/lib/i18n-context';
import { VistulaLogo } from '@/components/layout/VistulaLogo';

export function UniversityBanner() {
  const { t } = useI18n();

  return (
    <div className="w-full bg-university-blue text-white py-5 px-8 relative overflow-hidden">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between relative z-10">
        <div className="flex items-center gap-4">
          <VistulaLogo size={64} />
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-university-gold">
                VISTULA UNIVERSITY
              </span>
              <span className="text-white/30 text-xs">•</span>
              <span className="text-xs text-white/75 hidden sm:inline">
                Akademia Finansów i Biznesu Vistula
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('Vistula RFID Attendance System')}
            </h1>
            <p className="text-university-gold/90 text-sm font-medium">
              {t('Vistula University in Warsaw')}
            </p>
          </div>
        </div>
      </div>
      {/* Decorative abstract elements similar to USOS building background */}
      <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-black/10 to-transparent pointer-events-none" />
      <div className="absolute right-10 top-0 h-full flex items-center opacity-10 pointer-events-none">
        <svg width="400" height="200" viewBox="0 0 400 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 100h400M50 0v200M100 0v200M150 0v200M200 0v200M250 0v200M300 0v200M350 0v200" stroke="white" strokeWidth="2"/>
        </svg>
      </div>
    </div>
  );
}
