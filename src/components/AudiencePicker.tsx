import { StyleSheet, View } from 'react-native';

import { describeAudience, toAudience, type Audience } from '@/lib/audience';
import { ROLE_LABELS_PLURAL, TEAM_ROLES, type MemberRole } from '@/lib/types';
import { spacing } from '@/theme';

import { Chip } from './Chip';
import { Text } from './Text';

/**
 * Choose who sees something. Nothing selected on an axis means everyone, so
 * the default is the whole competition.
 */
export function AudiencePicker({
  value,
  onChange,
  teams,
}: {
  value: Audience;
  onChange: (value: Audience) => void;
  teams: { id: string; name: string }[];
}) {
  const roles = value.roles ?? [];
  const teamIds = value.teamIds ?? [];
  const teamNames = Object.fromEntries(teams.map((t) => [t.id, t.name]));

  const toggleRole = (role: MemberRole) =>
    onChange(
      toAudience(
        roles.includes(role) ? roles.filter((r) => r !== role) : [...roles, role],
        teamIds,
      ),
    );
  const toggleTeam = (id: string) =>
    onChange(
      toAudience(roles, teamIds.includes(id) ? teamIds.filter((t) => t !== id) : [...teamIds, id]),
    );

  return (
    <View style={styles.container}>
      <Text variant="caption" color="textMuted" style={styles.label}>
        Who should see this?
      </Text>
      <Text variant="body">
        <Text style={styles.bold}>{describeAudience(value, teamNames)}</Text>
      </Text>
      <Text variant="caption" color="textMuted">
        Roles (none selected = captains and dancers)
      </Text>
      <View style={styles.chips}>
        {TEAM_ROLES.map((role) => (
          <Chip
            key={role}
            label={ROLE_LABELS_PLURAL[role]}
            selected={roles.includes(role)}
            onPress={() => toggleRole(role)}
          />
        ))}
      </View>
      {teams.length > 0 ? (
        <>
          <Text variant="caption" color="textMuted">
            Teams (none selected = all teams)
          </Text>
          <View style={styles.chips}>
            {teams.map((team) => (
              <Chip
                key={team.id}
                label={team.name}
                selected={teamIds.includes(team.id)}
                onPress={() => toggleTeam(team.id)}
              />
            ))}
          </View>
        </>
      ) : null}
      <Text variant="caption" color="textMuted">
        Board members always see everything.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { fontWeight: '600' },
  bold: { fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
