import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { spacing } from '@/theme';

import { useCreateCompetition, type NewCompetition } from './api';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'America/New_York';
}

export function validateCompetition(c: NewCompetition): string | null {
  if (!c.name.trim()) return 'Give the competition a name.';
  for (const d of [c.startsOn, c.endsOn]) {
    if (d.trim() && !DATE_RE.test(d.trim())) return 'Dates must look like 2027-02-20.';
  }
  if (c.startsOn.trim() && c.endsOn.trim() && c.endsOn.trim() < c.startsOn.trim()) {
    return 'The end date must be on or after the start date.';
  }
  return null;
}

export function CompetitionForm({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState<NewCompetition>({
    name: '',
    venueName: '',
    venueAddress: '',
    startsOn: '',
    endsOn: '',
    timezone: deviceTimezone(),
  });
  const [error, setError] = useState<string | null>(null);
  const create = useCreateCompetition();
  const set = (key: keyof NewCompetition) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = () => {
    const problem = validateCompetition(form);
    setError(problem);
    if (!problem) create.mutate(form, { onSuccess: onCreated });
  };

  return (
    <View style={styles.form}>
      <TextField
        label="Competition name"
        value={form.name}
        onChangeText={set('name')}
        placeholder="Nasha 2027"
      />
      <TextField
        label="Venue"
        value={form.venueName}
        onChangeText={set('venueName')}
        placeholder="Riverside Arts Center"
      />
      <TextField
        label="Venue address"
        value={form.venueAddress}
        onChangeText={set('venueAddress')}
        placeholder="400 Riverside Dr, Philadelphia, PA"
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
        hint="All schedule times are shown in the venue's timezone."
      />
      <FormError message={error ?? create.error?.message} />
      <Button
        title="Create competition"
        onPress={submit}
        loading={create.isPending}
        accessibilityLabel="Create competition"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
