import type { AppointmentItem } from '@/domain/entities/booking';
import { AppointmentStatus } from '@/types/booking';

export interface DailyPartnerMetrics {
  totalCount: number;
  activeCount: number;
  completedCount: number;
  cancelledCount: number;
  estimatedRevenue: number;
  nextAppointment: AppointmentItem | null;
}

export function computeDailyPartnerMetrics(
  appointments: readonly AppointmentItem[],
  nowMs = Date.now(),
): DailyPartnerMetrics {
  let activeCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let estimatedRevenue = 0;

  const upcomingCandidates: AppointmentItem[] = [];

  for (const item of appointments) {
    if (
      item.status === AppointmentStatus.Confirmed ||
      item.status === AppointmentStatus.Pending
    ) {
      activeCount += 1;
      estimatedRevenue += item.priceSnapshot;
      if (new Date(item.startAt).getTime() >= nowMs) {
        upcomingCandidates.push(item);
      }
    } else if (item.status === AppointmentStatus.Completed) {
      completedCount += 1;
      estimatedRevenue += item.priceSnapshot;
    } else {
      cancelledCount += 1;
    }
  }

  upcomingCandidates.sort(
    (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
  );

  return {
    totalCount: appointments.length,
    activeCount,
    completedCount,
    cancelledCount,
    estimatedRevenue,
    nextAppointment: upcomingCandidates[0] ?? null,
  };
}
