import { resolveTimes } from '../form';

const NY = 'America/New_York';
const base = { title: 'Tech', date: '2027-02-20', startTime: '11:00', endTime: '11:20' };

describe('resolveTimes', () => {
  it('converts venue-local times to UTC', () => {
    expect(resolveTimes(base, NY)).toEqual({
      startsAt: '2027-02-20T16:00:00.000Z',
      endsAt: '2027-02-20T16:20:00.000Z',
    });
  });

  it('allows an open-ended item', () => {
    expect(resolveTimes({ ...base, endTime: '' }, NY)).toEqual({
      startsAt: '2027-02-20T16:00:00.000Z',
      endsAt: null,
    });
  });

  it('rolls an earlier end time over to the next day', () => {
    expect(resolveTimes({ ...base, startTime: '22:30', endTime: '01:00' }, NY)).toEqual({
      startsAt: '2027-02-21T03:30:00.000Z',
      endsAt: '2027-02-21T06:00:00.000Z',
    });
  });

  it('reports missing titles and bad times', () => {
    expect(resolveTimes({ ...base, title: ' ' }, NY)).toEqual({ error: 'Add a title.' });
    expect(resolveTimes({ ...base, startTime: '9am' }, NY)).toHaveProperty('error');
  });
});
