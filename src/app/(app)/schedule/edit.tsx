import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AudiencePicker } from '@/components/AudiencePicker';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormError } from '@/components/FormError';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { EmptyState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import {
  useCreateScheduleItem,
  useDeleteScheduleItem,
  useSchedule,
  useUpdateScheduleItem,
} from '@/features/schedule/api';
import { resolveTimes } from '@/features/schedule/form';
import { useTeams } from '@/features/teams/api';
import { audienceOf, EVERYONE, type Audience } from '@/lib/audience';
import { confirmDestructive } from '@/lib/confirm';
import { isoToZoned } from '@/lib/datetime';
import type { AlertSeverity, ScheduleItem } from '@/lib/types';
import { useActive } from '@/providers/CompetitionProvider';
import { spacing } from '@/theme';

type Notify = 'none' | AlertSeverity;

export default function EditScheduleItemScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const schedule = useSchedule();
  if (schedule.isPending) return <Loading />;
  const item = id ? schedule.data?.find((i) => i.id === id) : undefined;
  if (id && !item) return <EmptyState icon="schedule" title="This item no longer exists" />;
  return <ScheduleForm item={item} />;
}

function ScheduleForm({ item }: { item?: ScheduleItem }) {
  const { competition } = useActive();
  const tz = competition.timezone;
  const teams = useTeams();
  const create = useCreateScheduleItem();
  const update = useUpdateScheduleItem();
  const remove = useDeleteScheduleItem();

  const initial = useMemo(() => {
    const start = item ? isoToZoned(item.starts_at, tz) : null;
    return {
      title: item?.title ?? '',
      description: item?.description ?? '',
      location: item?.location ?? '',
      date: start?.date ?? competition.starts_on ?? '',
      startTime: start?.time ?? '',
      endTime: item?.ends_at ? isoToZoned(item.ends_at, tz).time : '',
      audience: item ? audienceOf(item) : EVERYONE,
    };
  }, [item, tz, competition.starts_on]);

  const [form, setForm] = useState(initial);
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState<Notify>('important');
  const [error, setError] = useState<string | null>(null);
  const set =
    (key: 'title' | 'description' | 'location' | 'date' | 'startTime' | 'endTime') => (v: string) =>
      setForm((f) => ({ ...f, [key]: v }));

  const timeChanged =
    !!item &&
    (form.date !== initial.date ||
      form.startTime !== initial.startTime ||
      form.endTime !== initial.endTime ||
      form.location.trim() !== initial.location);

  const save = () => {
    const times = resolveTimes(form, tz);
    if ('error' in times) {
      setError(times.error);
      return;
    }
    setError(null);
    const draft = {
      title: form.title,
      description: form.description,
      location: form.location,
      startsAt: times.startsAt,
      endsAt: times.endsAt,
      audience: form.audience,
    };
    const done = { onSuccess: () => router.back() };
    if (item) {
      update.mutate(
        {
          id: item.id,
          draft,
          timeChanged,
          reason,
          alertSeverity: notify === 'none' ? null : notify,
        },
        done,
      );
    } else {
      create.mutate(draft, done);
    }
  };

  const busy = create.isPending || update.isPending;

  return (
    <>
      <Stack.Screen options={{ title: item ? 'Edit schedule item' : 'New schedule item' }} />
      <Screen>
        <TextField
          label="Title"
          value={form.title}
          onChangeText={set('title')}
          placeholder="Tech rehearsal: Team Tarang"
        />
        <TextField
          label="Location"
          value={form.location}
          onChangeText={set('location')}
          placeholder="Main stage"
        />
        <TextField
          label="Date"
          value={form.date}
          onChangeText={set('date')}
          placeholder="2027-02-20"
          hint={`Times are in ${tz}.`}
        />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField
              label="Start (24h)"
              value={form.startTime}
              onChangeText={set('startTime')}
              placeholder="14:30"
            />
          </View>
          <View style={styles.flex}>
            <TextField
              label="End (optional)"
              value={form.endTime}
              onChangeText={set('endTime')}
              placeholder="15:00"
            />
          </View>
        </View>
        <TextField
          label="Details"
          value={form.description}
          onChangeText={set('description')}
          placeholder="What should people bring or know?"
          multiline
        />
        <Card>
          <AudiencePicker
            value={form.audience}
            onChange={(audience: Audience) => setForm((f) => ({ ...f, audience }))}
            teams={teams.data ?? []}
          />
        </Card>

        {timeChanged ? (
          <Card>
            <Text variant="subheading">Time or place changed</Text>
            <Text color="textMuted">
              The change is recorded in the item&apos;s history and shown to everyone who sees it.
            </Text>
            <TextField
              label="Reason"
              value={reason}
              onChangeText={setReason}
              placeholder="Previous team ran long"
            />
            <Text variant="caption" color="textMuted" style={styles.label}>
              Send an alert to this item&apos;s audience
            </Text>
            <SegmentedControl<Notify>
              options={[
                { value: 'none', label: 'No alert' },
                { value: 'info', label: 'Info' },
                { value: 'important', label: 'Important' },
                { value: 'urgent', label: 'Urgent' },
              ]}
              value={notify}
              onChange={setNotify}
            />
          </Card>
        ) : null}

        <FormError
          message={error ?? create.error?.message ?? update.error?.message ?? remove.error?.message}
        />
        <Button title={item ? 'Save changes' : 'Add to schedule'} onPress={save} loading={busy} />
        {item ? (
          <Button
            title="Delete item"
            variant="danger"
            icon="trash"
            loading={remove.isPending}
            onPress={() =>
              confirmDestructive(`Delete "${item.title}" from the schedule?`, 'Delete', () =>
                remove.mutate(item.id, { onSuccess: () => router.dismissTo('/schedule') }),
              )
            }
          />
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  label: { fontWeight: '600' },
});
