import { MakasLogo } from '@/components/common/MakasLogo';
import { formatCurrency } from '@/lib/utils';
import type { AvailableSlot, BranchServiceResponse, StaffResponse } from '@/types/booking';
import { formatReadableDate } from './bookingUtils';

interface BookingSummarySidebarProps {
  branchName?: string;
  selectedService: BranchServiceResponse | null;
  selectedStaff: StaffResponse | null;
  selectedDate: string;
  selectedSlot: AvailableSlot | null;
  step: number;
}

export const BookingSummarySidebar: React.FC<BookingSummarySidebarProps> = ({
  branchName,
  selectedService,
  selectedStaff,
  selectedDate,
  selectedSlot,
  step,
}) => (
  <aside className="rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-6 dark:border-zinc-800 dark:bg-[#141417] lg:sticky lg:top-24">
    <div className="flex items-center gap-3 border-b border-[#E4E4E7] pb-4 dark:border-zinc-800">
      <MakasLogo size="sm" showWordmark={false} />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C87D55]">
          Randevu Özeti
        </p>
        <h3 className="truncate font-display text-base font-semibold text-[#18181B] dark:text-[#FAF9F6]">
          {branchName ?? 'Seçiminiz'}
        </h3>
      </div>
    </div>

    <div className="mt-4 space-y-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[#71717A] dark:text-zinc-400">Hizmet</span>
        <span className="text-right font-medium text-[#18181B] tabular-nums dark:text-[#FAF9F6]">
          {selectedService
            ? `${selectedService.serviceName} (${selectedService.finalDurationMinutes} dk)`
            : 'Seçilmedi'}
        </span>
      </div>

      <div className="flex items-start justify-between gap-2">
        <span className="text-[#71717A] dark:text-zinc-400">Uzman</span>
        <span className="text-right font-medium text-[#18181B] dark:text-[#FAF9F6]">
          {selectedStaff ? selectedStaff.fullName : 'Seçilmedi'}
        </span>
      </div>

      <div className="flex items-start justify-between gap-2">
        <span className="text-[#71717A] dark:text-zinc-400">Tarih</span>
        <span className="text-right font-medium text-[#18181B] tabular-nums dark:text-[#FAF9F6]">
          {step >= 3 || selectedSlot ? formatReadableDate(selectedDate) : 'Seçilmedi'}
        </span>
      </div>

      <div className="flex items-start justify-between gap-2">
        <span className="text-[#71717A] dark:text-zinc-400">Saat</span>
        <span className="text-right font-semibold text-[#C87D55] tabular-nums">
          {selectedSlot
            ? `${selectedSlot.startTime.slice(0, 5)} – ${selectedSlot.endTime.slice(0, 5)}`
            : 'Seçilmedi'}
        </span>
      </div>
    </div>

    <div className="mt-5 flex items-center justify-between border-t border-[#E4E4E7] pt-4 dark:border-zinc-800">
      <span className="text-xs font-semibold text-[#71717A] dark:text-zinc-400">
        Toplam Tutar
      </span>
      <span className="font-display text-xl font-bold text-[#18181B] tabular-nums dark:text-[#FAF9F6]">
        {selectedService ? formatCurrency(selectedService.finalPrice) : '0 ₺'}
      </span>
    </div>

    <p className="mt-3 text-[11px] leading-relaxed text-[#71717A] dark:text-zinc-500">
      Randevu başlangıcından 2 saat öncesine kadar ücretsiz iptal edebilirsiniz.
    </p>
  </aside>
);
