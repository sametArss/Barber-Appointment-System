import type { AppointmentItem } from '@/domain/entities/booking';
import { computeDailyPartnerMetrics } from '@/domain/usecases/partnerMetrics';
import { AppointmentStatus } from '@/types/booking';

const NOW = new Date('2026-12-25T10:00:00Z').getTime();

function makeItem(overrides: Partial<AppointmentItem>): AppointmentItem {
  return {
    id: 'a1',
    customerUserId: 'c1',
    customerFullName: 'Ali Veli',
    customerPhoneNumber: '05551112233',
    businessId: 'b1',
    branchId: 'br1',
    branchName: 'Merkez',
    staffProfileId: 'st1',
    staffFullName: 'Ahmet Usta',
    serviceId: 's1',
    serviceName: 'Saç Kesimi',
    startAt: '2026-12-25T11:00:00Z',
    endAt: '2026-12-25T11:45:00Z',
    priceSnapshot: 400,
    durationSnapshot: 45,
    status: AppointmentStatus.Confirmed,
    statusName: 'Confirmed',
    cancellationReason: null,
    ...overrides,
  };
}

describe('computeDailyPartnerMetrics', () => {
  it('computes active/completed/cancelled counts, revenue and next customer', () => {
    const metrics = computeDailyPartnerMetrics(
      [
        makeItem({ id: 'done', startAt: '2026-12-25T08:00:00Z', priceSnapshot: 300, status: AppointmentStatus.Completed }),
        makeItem({ id: 'next2', startAt: '2026-12-25T14:00:00Z', priceSnapshot: 500, status: AppointmentStatus.Confirmed }),
        makeItem({ id: 'next1', startAt: '2026-12-25T11:30:00Z', priceSnapshot: 400, status: AppointmentStatus.Pending }),
        makeItem({ id: 'cancel', startAt: '2026-12-25T12:00:00Z', priceSnapshot: 900, status: AppointmentStatus.Cancelled }),
      ],
      NOW,
    );

    expect(metrics.totalCount).toBe(4);
    expect(metrics.activeCount).toBe(2);
    expect(metrics.completedCount).toBe(1);
    expect(metrics.cancelledCount).toBe(1);
    expect(metrics.estimatedRevenue).toBe(1200);
    expect(metrics.nextAppointment?.id).toBe('next1');
  });
});
