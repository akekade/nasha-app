import {
  dayKey,
  formatDateRange,
  formatRelative,
  formatTimeRange,
  groupByDay,
  isoToZoned,
  zonedToIso,
} from '../datetime';

const NY = 'America/New_York';

describe('datetime', () => {
  it('formats times in the competition timezone, not the device timezone', () => {
    expect(formatTimeRange('2027-02-20T16:00:00Z', '2027-02-20T16:20:00Z', NY)).toBe(
      '11:00 AM - 11:20 AM',
    );
    expect(formatTimeRange('2027-02-20T16:00:00Z', null, 'America/Los_Angeles')).toBe('8:00 AM');
  });

  it('assigns late-night items to the local day', () => {
    expect(dayKey('2027-02-21T03:30:00Z', NY)).toBe('2027-02-20');
  });

  it('round-trips wall-clock times, including across DST', () => {
    expect(zonedToIso('2027-02-20', '14:30', NY)).toBe('2027-02-20T19:30:00.000Z');
    expect(zonedToIso('2027-07-04', '09:05', NY)).toBe('2027-07-04T13:05:00.000Z');
    expect(zonedToIso('2027-03-14', '03:30', NY)).toBe('2027-03-14T07:30:00.000Z');
    expect(isoToZoned('2027-02-20T19:30:00.000Z', NY)).toEqual({
      date: '2027-02-20',
      time: '14:30',
    });
  });

  it('rejects malformed input with a readable message', () => {
    expect(() => zonedToIso('20/02/2027', '14:30', NY)).toThrow('YYYY-MM-DD');
    expect(() => zonedToIso('2027-02-20', '25:00', NY)).toThrow('does not exist');
  });

  it('groups sorted items by day', () => {
    const groups = groupByDay(
      [
        { id: 1, starts_at: '2027-02-20T14:00:00Z' },
        { id: 2, starts_at: '2027-02-21T03:00:00Z' },
        { id: 3, starts_at: '2027-02-21T23:00:00Z' },
      ],
      NY,
    );
    expect(groups.map((g) => [g.title, g.items.map((i) => i.id)])).toEqual([
      ['Saturday, Feb 20', [1, 2]],
      ['Sunday, Feb 21', [3]],
    ]);
  });

  it('formats competition date ranges', () => {
    expect(formatDateRange('2027-02-20', '2027-02-21')).toBe('Feb 20 - 21, 2027');
    expect(formatDateRange('2027-02-27', '2027-03-01')).toBe('Feb 27 - Mar 1, 2027');
    expect(formatDateRange('2027-02-20', null)).toBe('Feb 20, 2027');
    expect(formatDateRange(null, null)).toBeNull();
  });

  it('formats relative times', () => {
    const now = new Date('2027-02-20T12:00:00Z');
    expect(formatRelative('2027-02-20T11:59:30Z', NY, now)).toBe('just now');
    expect(formatRelative('2027-02-20T11:45:00Z', NY, now)).toBe('15 min ago');
    expect(formatRelative('2027-02-20T09:00:00Z', NY, now)).toBe('3 h ago');
  });
});
