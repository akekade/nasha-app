import { Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { ROLE_LABELS_PLURAL, type InviteCode } from '@/lib/types';
import { spacing, useColors } from '@/theme';

export function inviteLabel(code: InviteCode, teamNames: Record<string, string>): string {
  if (!code.team_id) return 'Board members';
  return `${ROLE_LABELS_PLURAL[code.role]} · ${teamNames[code.team_id] ?? 'Team'}`;
}

function CodeRow({
  code,
  label,
  competitionName,
}: {
  code: InviteCode;
  label: string;
  competitionName: string;
}) {
  const share = () =>
    Share.share({
      message: `Join ${competitionName} on the Nasha app with invite code ${code.code} (${label}).`,
    });
  return (
    <View style={styles.row}>
      <Text variant="caption" color="textMuted" style={styles.role}>
        {code.team_id ? ROLE_LABELS_PLURAL[code.role] : 'Board'}
      </Text>
      <Text variant="subheading" selectable style={styles.code} testID={`invite-code-${label}`}>
        {code.code}
      </Text>
      <Button
        title="Share"
        variant="secondary"
        compact
        accessibilityLabel={`Share code for ${label}`}
        onPress={share}
      />
    </View>
  );
}

/** Invite codes grouped per team: one card for the board, one per team (dancers, then captains). */
export function InviteCodes({
  codes,
  teams,
  competitionName,
}: {
  codes: InviteCode[];
  teams: { id: string; name: string }[];
  competitionName: string;
}) {
  const colors = useColors();
  const teamNames = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  const groups = [
    { key: 'board', title: 'Board members', codes: codes.filter((c) => !c.team_id) },
    ...teams.map((t) => ({
      key: t.id,
      title: t.name,
      codes: codes
        .filter((c) => c.team_id === t.id)
        .sort((a, b) => (a.role === 'dancer' ? -1 : 1) - (b.role === 'dancer' ? -1 : 1)),
    })),
  ].filter((g) => g.codes.length > 0);

  return groups.map((group) => (
    <Card key={group.key}>
      <Text variant="subheading">{group.title}</Text>
      {group.codes.map((code, i) => (
        <View key={code.code} style={i > 0 && [styles.divider, { borderTopColor: colors.border }]}>
          <CodeRow
            code={code}
            label={inviteLabel(code, teamNames)}
            competitionName={competitionName}
          />
        </View>
      ))}
    </Card>
  ));
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  role: { width: 64 },
  code: { flex: 1, letterSpacing: 2, fontVariant: ['tabular-nums'] },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm },
});
