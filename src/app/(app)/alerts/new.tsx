import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AudiencePicker } from '@/components/AudiencePicker';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormError } from '@/components/FormError';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { useCreateAlert } from '@/features/alerts/api';
import { useTeams } from '@/features/teams/api';
import { EVERYONE, type Audience } from '@/lib/audience';
import type { AlertSeverity } from '@/lib/types';
import { spacing, useColors } from '@/theme';

const SEVERITY_HELP: Record<AlertSeverity, string> = {
  info: 'General announcements. No action needed.',
  important: 'Something people should read soon.',
  urgent: 'Needs attention now. People are asked to acknowledge it.',
};

export default function NewAlertScreen() {
  const colors = useColors();
  const teams = useTeams();
  const create = useCreateAlert();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [severity, setSeverity] = useState<AlertSeverity>('important');
  const [audience, setAudience] = useState<Audience>(EVERYONE);
  const [sendPush, setSendPush] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const send = () => {
    if (!title.trim()) {
      setError('Add a headline.');
      return;
    }
    setError(null);
    create.mutate(
      { title, body, severity, audience, sendPush },
      { onSuccess: () => router.back() },
    );
  };

  return (
    <Screen>
      <TextField
        label="Headline"
        value={title}
        onChangeText={setTitle}
        placeholder="Show starting 15 minutes late"
        maxLength={160}
      />
      <TextField
        label="Details"
        value={body}
        onChangeText={setBody}
        placeholder="Doors now open at 5:15 PM. Teams stay in green rooms until called."
        multiline
        maxLength={4000}
      />
      <View style={styles.group}>
        <Text variant="caption" color="textMuted" style={styles.label}>
          Priority
        </Text>
        <SegmentedControl<AlertSeverity>
          options={[
            { value: 'info', label: 'Info' },
            { value: 'important', label: 'Important' },
            { value: 'urgent', label: 'Urgent' },
          ]}
          value={severity}
          onChange={setSeverity}
        />
        <Text variant="caption" color="textMuted">
          {SEVERITY_HELP[severity]}
        </Text>
      </View>
      <Card>
        <AudiencePicker value={audience} onChange={setAudience} teams={teams.data ?? []} />
      </Card>
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.label}>Send push notification</Text>
            <Text variant="caption" color="textMuted">
              Notifies everyone in the audience who has notifications on.
            </Text>
          </View>
          <Switch
            value={sendPush}
            onValueChange={setSendPush}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityLabel="Send push notification"
          />
        </View>
      </Card>
      <FormError message={error ?? create.error?.message} />
      <Button title="Send alert" icon="alerts" onPress={send} loading={create.isPending} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  label: { fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
});
