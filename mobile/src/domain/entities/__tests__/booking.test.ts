import {
  buildUpcomingDates,
  formatCurrencyTRY,
  formatDistanceLabel,
  formatSlotTime,
  groupSlotsByPeriod,
  type TimeSlot,
} from '@/domain/entities/booking';

describe('booking domain helpers', () => {
  it('formats TRY currency, distances and slot times cleanly', () => {
    expect(formatCurrencyTRY(350)).toContain('350');
    expect(formatDistanceLabel(1.45, 1450)).toBe('1.4 km');
    expect(formatDistanceLabel(0.4, 420)).toBe('420 m');
    expect(formatSlotTime('09:30:00')).toBe('09:30');
  });

  it('builds 14 upcoming ISO dates starting with Bugün', () => {
    const dates = buildUpcomingDates(14, new Date(2026, 11, 25));
    expect(dates).toHaveLength(14);
    expect(dates[0].isoDate).toBe('2026-12-25');
    expect(dates[0].dayShort).toBe('Bugün');
    expect(dates[0].isToday).toBe(true);
    expect(dates[1].isoDate).toBe('2026-12-26');
    expect(dates[1].isToday).toBe(false);
  });

  it('groups slots into morning, afternoon and evening', () => {
    const slots: TimeSlot[] = [
      { startTime: '09:30:00', endTime: '10:00:00', startAtUtc: 'u1', endAtUtc: 'e1' },
      { startTime: '13:00:00', endTime: '13:30:00', startAtUtc: 'u2', endAtUtc: 'e2' },
      { startTime: '18:30:00', endTime: '19:00:00', startAtUtc: 'u3', endAtUtc: 'e3' },
    ];
    const grouped = groupSlotsByPeriod(slots);
    expect(grouped.morning).toHaveLength(1);
    expect(grouped.afternoon).toHaveLength(1);
    expect(grouped.evening).toHaveLength(1);
  });
});
