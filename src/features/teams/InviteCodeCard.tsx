import { Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { ROLE_LABELS_PLURAL, type InviteCode } from '@/lib/types';
import { spacing } from '@/theme';

export function inviteLabel(code: InviteCode, teamNames: Record<string, string>): string {
  if (!code.team_id) return 'Board members';
  return `${ROLE_LABELS_PLURAL[code.role]} · ${teamNames[code.team_id] ?? 'Team'}`;
}

export function InviteCodeCard({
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
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="caption" color="textMuted">
            {label}
          </Text>
          <Text variant="heading" selectable style={styles.code} testID={`invite-code-${label}`}>
            {code.code}
          </Text>
        </View>
        <Button
          title="Share"
          variant="secondary"
          compact
          accessibilityLabel={`Share code for ${label}`}
          onPress={share}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  code: { letterSpacing: 3, fontVariant: ['tabular-nums'] },
});
