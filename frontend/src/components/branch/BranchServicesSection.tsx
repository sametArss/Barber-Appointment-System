import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Search, Users } from 'lucide-react';
import { Button, Skeleton } from '@/components/ui';
import { formatCurrency } from '@/lib/utils';
import type { BranchServiceResponse, StaffResponse } from '@/types/booking';

interface BranchServicesSectionProps {
  services: BranchServiceResponse[];
  staff: StaffResponse[];
  loading: boolean;
  onSelectService: (serviceId: string) => void;
}

export const BranchServicesSection: React.FC<BranchServicesSectionProps> = ({
  services,
  staff,
  loading,
  onSelectService,
}) => {
  const [query, setQuery] = useState('');

  const filteredServices = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    if (!q) return services;
    return services.filter((srv) =>
      `${srv.serviceName} ${srv.description ?? ''}`.toLocaleLowerCase('tr').includes(q),
    );
  }, [services, query]);

  const getEligibleStaffCount = (serviceId: string) =>
    staff.filter((m) => (m.assignedServiceIds ?? []).includes(serviceId)).length;

  return (
    <section className="rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-6 dark:border-zinc-800 dark:bg-[#141417]">
      <div className="flex flex-col gap-3 border-b border-[#E4E4E7] pb-4 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C87D55]">
            Hizmet Menüsü
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#18181B] dark:text-[#FAF9F6]">
            Hizmetler &amp; Fiyatlar
          </h2>
        </div>

        <span className="inline-flex w-fit items-center rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#71717A] tabular-nums dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          {services.length} Hizmet
        </span>
      </div>

      {services.length > 4 && (
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Hizmet ara (örn. saç kesimi, sakal, boya)..."
            className="h-10 w-full rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#C87D55] focus:bg-[#FFFFFF] focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
      )}

      <div className="mt-4 divide-y divide-[#E4E4E7] dark:divide-zinc-800">
        {loading ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 w-full rounded-[8px]" />
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#71717A] dark:text-zinc-400">
            {services.length === 0
              ? 'Bu şube için henüz listelenmiş hizmet bulunmuyor.'
              : 'Aramanızla eşleşen hizmet bulunamadı.'}
          </div>
        ) : (
          filteredServices.map((srv) => {
            const eligibleCount = getEligibleStaffCount(srv.serviceId);
            return (
              <div
                key={srv.id}
                className="flex flex-col justify-between gap-4 py-4 transition-colors sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#18181B] dark:text-[#FAF9F6] sm:text-base">
                      {srv.serviceName}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#71717A] tabular-nums dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      <Clock className="h-3 w-3 text-[#C87D55]" />
                      {srv.finalDurationMinutes} dk
                    </span>
                    {eligibleCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#15803D] tabular-nums dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <Users className="h-3 w-3" />
                        {eligibleCount} uzman
                      </span>
                    )}
                  </div>

                  {srv.description && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#71717A] dark:text-zinc-400">
                      {srv.description}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                  <span className="font-display text-base font-bold text-[#18181B] tabular-nums dark:text-[#FAF9F6]">
                    {formatCurrency(srv.finalPrice)}
                  </span>

                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => onSelectService(srv.serviceId)}
                  >
                    Randevu Al
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
