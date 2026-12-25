import type { AppointmentItem } from '@/domain/entities/booking';
import {
  canCancelAppointment,
  canReviewAppointment,
  formatAppointmentDateTime,
  partitionAppointments,
} from '@/domain/usecases/appointmentFilters';
import { AppointmentStatus } from '@/types/booking';

const NOW = new Date('2026-12-25T12:00:00Z').getTime();

function makeAppt(overrides: Partial<AppointmentItem>): AppointmentItem {
  return {
    id: 'a1',
    customerUserId: 'c1',
    customerFullName: 'Samet Arslan',
    customerPhoneNumber: '05551234567',
    businessId: 'b1',
    branchId: 'br1',
    branchName: 'Kadıköy Şubesi',
    staffProfileId: 'st1',
    staffFullName: 'Ahmet Usta',
    serviceId: 's1',
    serviceName: 'Saç Kesimi',
    startAt: '2026-12-26T10:00:00Z',
    endAt: '2026-12-26T10:45:00Z',
    priceSnapshot: 300,
    durationSnapshot: 45,
    status: AppointmentStatus.Confirmed,
    statusName: 'Confirmed',
    cancellationReason: null,
    hasReview: false,
    ...overrides,
  };
}

describe('appointmentFilters use-cases', () => {
  it('partitions appointments into upcoming, past and cancelled accurately', () => {
    const items = [
      makeAppt({ id: 'u2', startAt: '2026-12-28T10:00:00Z', status: AppointmentStatus.Confirmed }),
      makeAppt({ id: 'u1', startAt: '2026-12-26T10:00:00Z', status: AppointmentStatus.Pending }),
      makeAppt({ id: 'p1', startAt: '2026-12-20T10:00:00Z', status: AppointmentStatus.Completed }),
      makeAppt({ id: 'c1', startAt: '2026-12-27T10:00:00Z', status: AppointmentStatus.Cancelled }),
      makeAppt({ id: 'c2', startAt: '2026-12-19T10:00:00Z', status: AppointmentStatus.NoShow }),
    ];

    const result = partitionAppointments(items, NOW);
    expect(result.upcoming.map((x) => x.id)).toEqual(['u1', 'u2']);
    expect(result.past.map((x) => x.id)).toEqual(['p1']);
    expect(result.cancelled.map((x) => x.id)).toEqual(['c1', 'c2']);
  });

  it('determines cancel and review eligibility correctly', () => {
    const futureConfirmed = makeAppt({ startAt: '2026-12-26T10:00:00Z', status: AppointmentStatus.Confirmed });
    const completedUnreviewed = makeAppt({ status: AppointmentStatus.Completed, hasReview: false });
    const completedReviewed = makeAppt({ status: AppointmentStatus.Completed, hasReview: true });

    expect(canCancelAppointment(futureConfirmed, NOW)).toBe(true);
    expect(canCancelAppointment(completedUnreviewed, NOW)).toBe(false);
    expect(canReviewAppointment(completedUnreviewed)).toBe(true);
    expect(canReviewAppointment(completedReviewed)).toBe(false);
  });

  it('formats ISO timestamps into readable TR date-time string', () => {
    const formatted = formatAppointmentDateTime('2026-12-25T14:30:00');
    expect(formatted).toBe('25.12.2026 · 14:30');
  });
});
