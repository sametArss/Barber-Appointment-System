import React from 'react';
import { MakasLoader } from '@/components/common/MakasLogo';

interface ScissorsPreloaderProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'fullscreen';
}

export const ScissorsPreloader: React.FC<ScissorsPreloaderProps> = ({
  label = 'Yükleniyor...',
  size = 'md',
}) => {
  if (size === 'fullscreen') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF9F6]/92 backdrop-blur-sm dark:bg-[#0C0C0E]/92">
        <MakasLoader label={label} className="min-h-0" />
      </div>
    );
  }

  return <MakasLoader label={label} className={size === 'sm' ? 'min-h-0 py-4' : 'min-h-[220px] py-8'} />;
};
