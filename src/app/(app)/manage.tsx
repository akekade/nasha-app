import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { FormError } from '@/components/FormError';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { EmptyState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { useUpdateCompetition } from '@/features/competition/api';
import { validateCompetition } from '@/features/competition/CompetitionForm';
import {
  useContacts,
  useCreateTeam,
  useDeleteTeam,
  useRemoveMember,
  useSetLiaison,
  useTeams,
  useUpdateMember,
  type Contact,
} from '@/features/teams/api';
import { confirmDestructive } from '@/lib/confirm';
import { ALL_ROLES, isStaffRole, ROLE_LABELS, type MemberRole, type Team } from '@/lib/types';
import { useUserId } from '@/providers/AuthProvider';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

export default function ManageScreen() {
  const { isDirector } = useActive();
  const teams = useTeams();
  const contacts = useContacts();

  if (!isDirector)
    return <EmptyState icon="settings" title="Only directors can manage the competition" />;
  if (teams.isPending || contacts.isPending) return <Loading />;

  return (
    <Screen>
      <DetailsSection />
      <TeamsSection teams={teams.data ?? []} contacts={contacts.data ?? []} />
      <MembersSection teams={teams.data ?? []} contacts={contacts.data ?? []} />
    </Screen>
  );
}

function DetailsSection() {
  const { competition } = useActive();
  const update = useUpdateCompetition(competition.id);
  const [form, setForm] = useState({
    name: competition.name,
    venueName: competition.venue_name ?? '',
    venueAddress: competition.venue_address ?? '',
    startsOn: competition.starts_on ?? '',
    endsOn: competition.ends_on ?? '',
    timezone: competition.timezone,
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = (key: keyof typeof form) => (v: string) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: v }));
  };

  const save = () => {
    const problem = validateCompetition(form);
    setError(problem);
    if (problem) return;
    update.mutate(
      {
        name: form.name.trim(),
        venue_name: form.venueName.trim() || null,
        venue_address: form.venueAddress.trim() || null,
        starts_on: form.startsOn.trim() || null,
        ends_on: form.endsOn.trim() || null,
        timezone: form.timezone.trim(),
      },
      { onSuccess: () => setSaved(true) },
    );
  };

  return (
    <Section title="Competition details">
      <Card>
        <TextField label="Name" value={form.name} onChangeText={set('name')} />
        <TextField label="Venue" value={form.venueName} onChangeText={set('venueName')} />
        <TextField
          label="Venue address"
          value={form.venueAddress}
          onChangeText={set('venueAddress')}
        />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField
              label="Start date"
              value={form.startsOn}
              onChangeText={set('startsOn')}
              placeholder="2027-02-20"
            />
          </View>
          <View style={styles.flex}>
            <TextField
              label="End date"
              value={form.endsOn}
              onChangeText={set('endsOn')}
              placeholder="2027-02-21"
            />
          </View>
        </View>
        <TextField
          label="Timezone"
          value={form.timezone}
          onChangeText={set('timezone')}
          autoCapitalize="none"
        />
        <FormError message={error ?? update.error?.message} />
        <Button
          title={saved ? 'Saved' : 'Save details'}
          variant="secondary"
          onPress={save}
          loading={update.isPending}
        />
      </Card>
    </Section>
  );
}

function TeamsSection({
  teams,
  contacts,
}: {
  teams: (Team & { team_liaisons: { user_id: string }[] })[];
  contacts: Contact[];
}) {
  const [name, setName] = useState('');
  const create = useCreateTeam();
  const remove = useDeleteTeam();
  const setLiaison = useSetLiaison();
  const liaisons = contacts.filter((c) => c.role === 'liaison');

  const add = () => {
    if (name.trim()) create.mutate(name, { onSuccess: () => setName('') });
  };

  return (
    <Section title="Teams">
      <Card>
        <TextField
          label="New team"
          value={name}
          onChangeText={setName}
          placeholder="Team Tarang"
          returnKeyType="done"
          onSubmitEditing={add}
          hint="Each team gets its own dancer and captain invite codes."
        />
        <FormError
          message={create.error?.message ?? remove.error?.message ?? setLiaison.error?.message}
        />
        <Button
          title="Add team"
          icon="add"
          variant="secondary"
          onPress={add}
          loading={create.isPending}
          disabled={!name.trim()}
        />
      </Card>
      {teams.map((team) => (
        <Card key={team.id}>
          <View style={styles.row}>
            <Text variant="subheading" style={styles.flex}>
              {team.name}
            </Text>
            <Button
              title="Delete"
              variant="ghost"
              compact
              accessibilityLabel={`Delete ${team.name}`}
              onPress={() =>
                confirmDestructive(
                  `Delete ${team.name}? Its members stay in the competition without a team.`,
                  'Delete',
                  () => remove.mutate(team.id),
                )
              }
            />
          </View>
          <Text variant="caption" color="textMuted">
            Liaison
          </Text>
          {liaisons.length === 0 ? (
            <Text variant="caption" color="textMuted">
              Give someone the Liaison role below to assign them.
            </Text>
          ) : (
            <View style={styles.chips}>
              {liaisons.map((l) => {
                const assigned = team.team_liaisons.some((x) => x.user_id === l.userId);
                return (
                  <Chip
                    key={l.userId}
                    label={l.name}
                    selected={assigned}
                    onPress={() =>
                      setLiaison.mutate({ teamId: team.id, userId: l.userId, assigned: !assigned })
                    }
                  />
                );
              })}
            </View>
          )}
        </Card>
      ))}
    </Section>
  );
}

function MembersSection({ teams, contacts }: { teams: Team[]; contacts: Contact[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const teamNames = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  return (
    <Section title={`Members · ${contacts.length}`}>
      {contacts.map((c) =>
        openId === c.userId ? (
          <MemberEditor key={c.userId} contact={c} teams={teams} onClose={() => setOpenId(null)} />
        ) : (
          <Card
            key={c.userId}
            onPress={() => setOpenId(c.userId)}
            accessibilityLabel={`Edit ${c.name}`}>
            <View style={styles.row}>
              <Text style={styles.flex}>{c.name}</Text>
              <Text variant="caption" color="textMuted">
                {ROLE_LABELS[c.role]}
                {c.teamId ? ` · ${teamNames[c.teamId] ?? ''}` : ''}
              </Text>
            </View>
          </Card>
        ),
      )}
    </Section>
  );
}

function MemberEditor({
  contact,
  teams,
  onClose,
}: {
  contact: Contact;
  teams: Team[];
  onClose: () => void;
}) {
  const me = useUserId();
  const update = useUpdateMember();
  const remove = useRemoveMember();
  const [role, setRole] = useState<MemberRole>(contact.role);
  const [teamId, setTeamId] = useState<string | null>(contact.teamId);
  const needsTeam = !isStaffRole(role);

  const save = () =>
    update.mutate(
      { userId: contact.userId, role, teamId: needsTeam ? teamId : null },
      { onSuccess: onClose },
    );

  return (
    <Card>
      <Text variant="subheading">{contact.name}</Text>
      <Text variant="caption" color="textMuted">
        Role
      </Text>
      <View style={styles.chips}>
        {ALL_ROLES.map((r) => (
          <Chip key={r} label={ROLE_LABELS[r]} selected={role === r} onPress={() => setRole(r)} />
        ))}
      </View>
      {needsTeam ? (
        <>
          <Text variant="caption" color="textMuted">
            Team
          </Text>
          <View style={styles.chips}>
            {teams.map((t) => (
              <Chip
                key={t.id}
                label={t.name}
                selected={teamId === t.id}
                onPress={() => setTeamId(t.id)}
              />
            ))}
          </View>
        </>
      ) : null}
      <FormError message={update.error?.message ?? remove.error?.message} />
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button
            title="Save"
            onPress={save}
            loading={update.isPending}
            disabled={needsTeam && !teamId}
          />
        </View>
        <View style={styles.flex}>
          <Button title="Cancel" variant="secondary" onPress={onClose} />
        </View>
      </View>
      {contact.userId !== me ? (
        <Button
          title="Remove from competition"
          variant="ghost"
          onPress={() =>
            confirmDestructive(`Remove ${contact.name} from the competition?`, 'Remove', () =>
              remove.mutate(contact.userId, { onSuccess: onClose }),
            )
          }
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
