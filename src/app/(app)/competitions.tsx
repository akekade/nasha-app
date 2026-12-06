import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { formatDateRange } from '@/lib/datetime';
import { ROLE_LABELS } from '@/lib/types';
import { useCompetitions } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

export default function CompetitionsScreen() {
  const { memberships, active, setActiveId } = useCompetitions();
  return (
    <Screen>
      {memberships.map((m) => {
        const selected = m.competition.id === active?.competition.id;
        return (
          <Card
            key={m.competition.id}
            accessibilityLabel={`Switch to ${m.competition.name}`}
            onPress={() => {
              setActiveId(m.competition.id);
              router.dismissTo('/');
            }}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="subheading">{m.competition.name}</Text>
                <Text variant="caption" color="textMuted">
                  {formatDateRange(m.competition.starts_on, m.competition.ends_on) ??
                    'Dates to be announced'}
                </Text>
                <Badge
                  label={
                    m.teamName ? `${ROLE_LABELS[m.role]} · ${m.teamName}` : ROLE_LABELS[m.role]
                  }
                  color="primary"
                  background="surfaceMuted"
                />
              </View>
              {selected ? <Icon name="check" color="primary" /> : null}
            </View>
          </Card>
        );
      })}
      <Button title="Join with a code" variant="secondary" onPress={() => router.push('/join')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: spacing.xs },
});
