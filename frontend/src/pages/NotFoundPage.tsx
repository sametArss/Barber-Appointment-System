import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { MakasLogo } from '@/components/common/MakasLogo';
import { Button } from '@/components/ui';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4 py-12 dark:bg-[#0C0C0E]">
      <div className="w-full max-w-md rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-8 text-center dark:border-zinc-800 dark:bg-[#141417]">
        <div className="mx-auto mb-5 flex justify-center">
          <MakasLogo size="lg" showWordmark={false} />
        </div>
        <p className="font-display text-4xl font-bold tracking-[-0.02em] text-[#C87D55] tabular-nums">
          404
        </p>
        <h1 className="mt-2 font-display text-xl font-semibold text-[#18181B] dark:text-[#FAF9F6]">
          Sayfa bulunamadı
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#71717A] dark:text-zinc-400">
          Aradığınız bağlantı taşınmış veya kaldırılmış olabilir. Ana sayfaya dönebilir ya da yakınınızdaki stüdyoları keşfedebilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link to="/">
            <Button variant="primary">
              <Home className="h-4 w-4" />
              Ana Sayfa
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline">
              <Compass className="h-4 w-4" />
              Salonları Keşfet
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
