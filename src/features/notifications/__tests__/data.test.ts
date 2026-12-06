import { alertDataFrom } from '../data';

describe('alertDataFrom', () => {
  it('reads alert routing data from a notification payload', () => {
    expect(alertDataFrom({ alertId: 'a', competitionId: 'c', extra: 1 })).toEqual({
      alertId: 'a',
      competitionId: 'c',
    });
  });

  it('ignores unrelated or malformed payloads', () => {
    expect(alertDataFrom(null)).toBeNull();
    expect(alertDataFrom({ alertId: 'a' })).toBeNull();
    expect(alertDataFrom({ alertId: 1, competitionId: 'c' })).toBeNull();
  });
});
