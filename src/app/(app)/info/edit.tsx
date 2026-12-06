import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AudiencePicker } from '@/components/AudiencePicker';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { FormError } from '@/components/FormError';
import { Markdown } from '@/components/Markdown';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { EmptyState, Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import {
  useDeleteInfoPage,
  useInfoPages,
  useSaveInfoPage,
  type InfoDraft,
} from '@/features/info/api';
import { useTeams } from '@/features/teams/api';
import { audienceOf, EVERYONE } from '@/lib/audience';
import { confirmDestructive } from '@/lib/confirm';
import { INFO_CATEGORY_LABELS, type InfoCategory, type InfoPage } from '@/lib/types';
import { spacing, useColors } from '@/theme';

const CATEGORIES = Object.keys(INFO_CATEGORY_LABELS) as InfoCategory[];

export default function EditInfoPageScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const pages = useInfoPages();
  if (pages.isPending) return <Loading />;
  const page = id ? pages.data?.find((p) => p.id === id) : undefined;
  if (id && !page) return <EmptyState icon="info" title="This page no longer exists" />;
  return <InfoForm page={page} />;
}

function InfoForm({ page }: { page?: InfoPage }) {
  const colors = useColors();
  const teams = useTeams();
  const save = useSaveInfoPage();
  const remove = useDeleteInfoPage();
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<InfoDraft>({
    category: page?.category ?? 'day_of_workflow',
    title: page?.title ?? '',
    body: page?.body ?? '',
    pinned: page?.pinned ?? false,
    audience: page ? audienceOf(page) : EVERYONE,
  });

  const submit = () => {
    if (!draft.title.trim()) {
      setError('Add a title.');
      return;
    }
    setError(null);
    save.mutate({ id: page?.id ?? null, draft }, { onSuccess: () => router.back() });
  };

  return (
    <>
      <Stack.Screen options={{ title: page ? 'Edit info page' : 'New info page' }} />
      <Screen>
        <View style={styles.group}>
          <Text variant="caption" color="textMuted" style={styles.label}>
            Category
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={INFO_CATEGORY_LABELS[c]}
                selected={draft.category === c}
                onPress={() => setDraft((d) => ({ ...d, category: c }))}
              />
            ))}
          </ScrollView>
        </View>
        <TextField
          label="Title"
          value={draft.title}
          onChangeText={(title) => setDraft((d) => ({ ...d, title }))}
          placeholder="After party rules"
        />
        <SegmentedControl
          options={[
            { value: 'write', label: 'Write' },
            { value: 'preview', label: 'Preview' },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'write' ? (
          <TextField
            label="Content"
            value={draft.body}
            onChangeText={(body) => setDraft((d) => ({ ...d, body }))}
            placeholder={'- One rule per line\n1. Numbered steps work too\n**Bold** for emphasis'}
            hint="Use - for bullets, 1. for steps, # for headings and **bold**."
            multiline
            style={styles.body}
          />
        ) : (
          <Card>
            {draft.body.trim() ? (
              <Markdown source={draft.body} />
            ) : (
              <Text color="textMuted">Nothing to preview yet.</Text>
            )}
          </Card>
        )}
        <Card>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.label}>Pin to Home</Text>
              <Text variant="caption" color="textMuted">
                Pinned pages appear under &quot;Need to know&quot; on everyone&apos;s Home tab.
              </Text>
            </View>
            <Switch
              value={draft.pinned}
              onValueChange={(pinned) => setDraft((d) => ({ ...d, pinned }))}
              trackColor={{ true: colors.primary, false: colors.border }}
              accessibilityLabel="Pin to Home"
            />
          </View>
        </Card>
        <Card>
          <AudiencePicker
            value={draft.audience}
            onChange={(audience) => setDraft((d) => ({ ...d, audience }))}
            teams={teams.data ?? []}
          />
        </Card>
        <FormError message={error ?? save.error?.message ?? remove.error?.message} />
        <Button
          title={page ? 'Save changes' : 'Publish'}
          onPress={submit}
          loading={save.isPending}
        />
        {page ? (
          <Button
            title="Delete page"
            variant="danger"
            icon="trash"
            loading={remove.isPending}
            onPress={() =>
              confirmDestructive(`Delete "${page.title}"?`, 'Delete', () =>
                remove.mutate(page.id, { onSuccess: () => router.dismissTo('/info') }),
              )
            }
          />
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  label: { fontWeight: '600' },
  chips: { gap: spacing.sm },
  body: { minHeight: 220 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
});
