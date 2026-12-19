import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, Scissors } from 'lucide-react';
import { Button } from '@/components/ui';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 py-12 dark:bg-[#0B0F19]">
      <div className="w-full max-w-md rounded-[28px] border border-slate-200/80 bg-white/95 p-8 text-center shadow-xl backdrop-blur-xl dark:border-amber-500/20 dark:bg-slate-900/90">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <Scissors className="h-7 w-7" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
          404 • Sayfa Bulunamadı
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-slate-900 dark:text-white">
          Aradığınız sayfa burada değil
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Bağlantı taşınmış veya hatalı yazılmış olabilir. Ana sayfaya dönebilir ya da yakınınızdaki salonları keşfedebilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/">
            <Button className="gap-2 rounded-xl bg-[#D97706] font-semibold text-white hover:bg-[#B45309] dark:bg-amber-500 dark:text-slate-950">
              <Home className="h-4 w-4" />
              Ana Sayfa
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline" className="gap-2 rounded-xl">
              <Compass className="h-4 w-4" />
              Salonları Keşfet
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
