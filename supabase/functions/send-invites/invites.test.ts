import { assertEquals } from 'jsr:@std/assert@1';

import { describeInvite, inviteEmailData, parseRequest } from './invites.ts';

Deno.test('parseRequest accepts a well formed body and defaults team_id to null', () => {
  assertEquals(parseRequest({ competition_id: 'c', emails: ['a@b.co'], role: 'board' }), {
    competition_id: 'c',
    emails: ['a@b.co'],
    role: 'board',
    team_id: null,
  });
});

Deno.test('parseRequest explains what is wrong', () => {
  assertEquals(parseRequest(null), 'Expected a JSON body');
  assertEquals(parseRequest({ emails: [], role: 'dancer' }), 'competition_id is required');
  assertEquals(
    parseRequest({ competition_id: 'c', emails: [], role: 'dancer' }),
    'Add at least one email address',
  );
  assertEquals(
    parseRequest({ competition_id: 'c', emails: [1], role: 'dancer' }),
    'emails must be a list of addresses',
  );
  assertEquals(
    parseRequest({ competition_id: 'c', emails: ['a@b.co'], role: 'owner' }),
    'role is not valid',
  );
});

Deno.test('describeInvite reads naturally after "as"', () => {
  assertEquals(describeInvite('dancer', 'Team Tarang'), 'a dancer on Team Tarang');
  assertEquals(describeInvite('captain', 'Team Laya'), 'captain of Team Laya');
  assertEquals(describeInvite('production', null), 'part of the production crew');
});

Deno.test('inviteEmailData falls back to the board when the inviter has no name', () => {
  assertEquals(
    inviteEmailData({
      competitionName: 'Nasha 2027',
      role: 'dancer',
      teamName: 'Team Tarang',
      inviterName: '  ',
    }),
    {
      competition_name: 'Nasha 2027',
      invite_as: 'a dancer on Team Tarang',
      invited_by: 'The Nasha 2027 board',
    },
  );
});
