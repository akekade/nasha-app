import { describeAudience, EVERYONE, targetsViewer, toAudience } from '../audience';

const dancerA = { role: 'dancer' as const, teamId: 'a' };
const captainA = { role: 'captain' as const, teamId: 'a' };
const director = { role: 'director' as const, teamId: null };

describe('targetsViewer', () => {
  it('matches everyone when no filter is set', () => {
    expect(targetsViewer(EVERYONE, dancerA)).toBe(true);
    expect(targetsViewer(EVERYONE, director)).toBe(true);
  });

  it('requires both the role and the team filter to match', () => {
    const captainsOfA = { roles: ['captain' as const], teamIds: ['a'] };
    expect(targetsViewer(captainsOfA, captainA)).toBe(true);
    expect(targetsViewer(captainsOfA, dancerA)).toBe(false);
    expect(targetsViewer(captainsOfA, { role: 'captain', teamId: 'b' })).toBe(false);
  });

  it('never matches a team filter for people without a team', () => {
    expect(targetsViewer({ roles: null, teamIds: ['a'] }, director)).toBe(false);
  });
});

describe('toAudience', () => {
  it('treats empty selections as everyone', () => {
    expect(toAudience([], [])).toEqual(EVERYONE);
    expect(toAudience(['captain'], [])).toEqual({ roles: ['captain'], teamIds: null });
  });
});

describe('describeAudience', () => {
  const names = { a: 'Team Tarang', b: 'Team Laya' };

  it('summarizes roles and teams', () => {
    expect(describeAudience(EVERYONE, names)).toBe('Everyone');
    expect(describeAudience({ roles: ['captain'], teamIds: ['a', 'b'] }, names)).toBe(
      'Captains · Team Tarang, Team Laya',
    );
    expect(describeAudience({ roles: null, teamIds: ['zzz'] }, names)).toBe('Unknown team');
  });
});
