import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { FormError } from '@/components/FormError';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import {
  useInvitations,
  useSendInvites,
  useWithdrawInvitation,
  type InviteResult,
  type InviteStatus,
} from '@/features/invitations/api';
import { useTeamNames, useTeams } from '@/features/teams/api';
import { confirmDestructive } from '@/lib/confirm';
import { parseEmails } from '@/lib/emails';
import { ROLE_LABELS, STAFF_ROLES, type Invitation, type MemberRole } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing, type ColorName } from '@/theme';

type Group = 'team' | 'board';

const RESULT_LABELS: Record<InviteStatus, { label: string; color: ColorName }> = {
  emailed: { label: 'Invite sent', color: 'success' },
  has_account: { label: 'Already uses Nasha: added when they next open the app', color: 'info' },
  email_failed: { label: "Saved, but the email didn't send. Try again later.", color: 'urgent' },
  member: { label: 'Already in this competition', color: 'textMuted' },
  taken: { label: 'Already invited to another team', color: 'important' },
  invalid: { label: 'Not a valid email address', color: 'urgent' },
};

export default function InviteScreen() {
  const { role: myRole, teamId: myTeamId, teamName: myTeamName, isDirector } = useActive();
  const teams = useTeams();
  const isCaptain = myRole === 'captain';

  const [group, setGroup] = useState<Group>('team');
  const [role, setRole] = useState<MemberRole>('dancer');
  const [teamId, setTeamId] = useState<string | null>(isCaptain ? myTeamId : null);
  const [text, setText] = useState('');
  const [results, setResults] = useState<InviteResult[] | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const send = useSendInvites();

  const parsed = useMemo(() => parseEmails(text), [text]);
  const needsTeam = role === 'captain' || role === 'dancer';

  const chooseGroup = (next: Group) => {
    setGroup(next);
    setRole(next === 'board' ? 'board' : 'dancer');
  };

  const submit = () => {
    if (needsTeam && !teamId) {
      setFormError('Choose a team.');
      return;
    }
    if (parsed.valid.length === 0) {
      setFormError('Add at least one email address.');
      return;
    }
    setFormError(null);
    send.mutate(
      { emails: parsed.valid, role, teamId: needsTeam ? teamId : null },
      {
        onSuccess: (r) => {
          setResults(r);
          setText(parsed.invalid.join('\n'));
        },
      },
    );
  };

  const count = parsed.valid.length;
  const emailHint =
    count === 0
      ? 'Paste addresses one per line or separated by commas. Gmail, Outlook, school or any other address works.'
      : `${count} ${count === 1 ? 'address' : 'addresses'} ready to invite.`;

  return (
    <Screen>
      <Text color="textMuted">
        Everyone gets an email. When they sign in to Nasha with that address they join{' '}
        {isCaptain ? myTeamName : 'the right team'} automatically, no code needed.
      </Text>

      {isCaptain ? (
        <Card>
          <Text variant="caption" color="textMuted">
            Inviting
          </Text>
          <Text variant="subheading">Dancers · {myTeamName}</Text>
        </Card>
      ) : (
        <Card>
          {isDirector ? (
            <SegmentedControl<Group>
              options={[
                { value: 'team', label: 'Team members' },
                { value: 'board', label: 'Board' },
              ]}
              value={group}
              onChange={chooseGroup}
            />
          ) : null}
          <View style={styles.group}>
            <Text variant="caption" color="textMuted" style={styles.label}>
              Invite as
            </Text>
            <View style={styles.chips}>
              {(group === 'board'
                ? STAFF_ROLES
                : (['dancer', 'captain'] as const satisfies readonly MemberRole[])
              ).map((r) => (
                <Chip
                  key={r}
                  label={ROLE_LABELS[r]}
                  selected={role === r}
                  onPress={() => setRole(r)}
                />
              ))}
            </View>
          </View>
          {needsTeam ? (
            <View style={styles.group}>
              <Text variant="caption" color="textMuted" style={styles.label}>
                Team
              </Text>
              {(teams.data?.length ?? 0) === 0 ? (
                <Text color="textMuted">Add a team in Manage first.</Text>
              ) : (
                <View style={styles.chips}>
                  {teams.data!.map((t) => (
                    <Chip
                      key={t.id}
                      label={t.name}
                      selected={teamId === t.id}
                      onPress={() => setTeamId(t.id)}
                    />
                  ))}
                </View>
              )}
            </View>
          ) : null}
        </Card>
      )}

      <TextField
        label="Email addresses"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setResults(null);
        }}
        placeholder={'ananya.rao@gmail.com\nrohan.patel@outlook.com'}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        hint={emailHint}
        error={parsed.invalid.length > 0 ? `Check these: ${parsed.invalid.join(', ')}` : undefined}
      />
      <FormError message={formError ?? send.error?.message} />
      <Button
        title={count > 1 ? `Send ${count} invites` : 'Send invite'}
        icon="mail"
        onPress={submit}
        loading={send.isPending}
      />

      {results ? <Results results={results} /> : null}
      <InvitationList />
    </Screen>
  );
}

function Results({ results }: { results: InviteResult[] }) {
  return (
    <Section title="Just now">
      <Card>
        {results.map((r) => (
          <View key={r.email} style={styles.row}>
            <Text style={styles.email} numberOfLines={1}>
              {r.email}
            </Text>
            <Text variant="caption" color={RESULT_LABELS[r.status].color}>
              {RESULT_LABELS[r.status].label}
            </Text>
          </View>
        ))}
      </Card>
    </Section>
  );
}

function InvitationList() {
  const invitations = useInvitations();
  const teamNames = useTeamNames();
  const withdraw = useWithdrawInvitation();
  const rows = invitations.data ?? [];
  if (rows.length === 0) return null;

  const joined = rows.filter((i) => i.accepted_at).length;
  const describe = (i: Invitation) =>
    i.team_id ? `${ROLE_LABELS[i.role]} · ${teamNames[i.team_id] ?? ''}` : ROLE_LABELS[i.role];

  return (
    <Section title={`Invitations · ${joined} of ${rows.length} joined`}>
      <Card>
        {rows.map((i) => (
          <View key={i.id} style={styles.invitation}>
            <View style={styles.flex}>
              <Text numberOfLines={1}>{i.email}</Text>
              <Text variant="caption" color="textMuted">
                {describe(i)}
              </Text>
            </View>
            {i.accepted_at ? (
              <Badge label="Joined" color="success" background="successBg" />
            ) : (
              <Button
                title="Withdraw"
                variant="secondary"
                compact
                onPress={() =>
                  confirmDestructive(`Withdraw the invitation for ${i.email}?`, 'Withdraw', () =>
                    withdraw.mutate(i.id),
                  )
                }
              />
            )}
          </View>
        ))}
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  label: { fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: { gap: 2 },
  email: { fontWeight: '600' },
  invitation: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  flex: { flex: 1, gap: 2 },
});
