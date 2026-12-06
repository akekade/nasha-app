import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormError } from '@/components/FormError';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Loading } from '@/components/States';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { useMyProfile, useUpdateProfile } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function ProfileScreen() {
  const profile = useMyProfile();
  if (profile.isPending || !profile.data) return <Loading />;
  return <ProfileForm profile={profile.data} />;
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { session } = useAuth();
  const update = useUpdateProfile();
  const [name, setName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [discord, setDiscord] = useState(profile.discord_handle ?? '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!name.trim()) {
      setError('Your name is required.');
      return;
    }
    setError(null);
    update.mutate(
      {
        full_name: name.trim(),
        phone: phone.trim() || null,
        discord_handle: discord.trim() || null,
      },
      { onSuccess: () => setSaved(true) },
    );
  };
  const edit = (setter: (v: string) => void) => (v: string) => {
    setSaved(false);
    setter(v);
  };

  return (
    <Screen>
      <Text color="textMuted">Signed in as {session?.user.email}</Text>
      <Card>
        <TextField
          label="Full name"
          value={name}
          onChangeText={edit(setName)}
          autoComplete="name"
        />
        <TextField
          label="Phone (optional)"
          value={phone}
          onChangeText={edit(setPhone)}
          keyboardType="phone-pad"
          autoComplete="tel"
          hint="Visible to your board and teammates so they can reach you on the day."
        />
        <TextField
          label="Discord username (optional)"
          value={discord}
          onChangeText={edit(setDiscord)}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <FormError message={error ?? update.error?.message} />
        <Button
          title={saved ? 'Saved' : 'Save profile'}
          onPress={save}
          loading={update.isPending}
        />
      </Card>
      <Section title="Competitions">
        <Button
          title="Join another competition"
          variant="secondary"
          onPress={() => router.push('/join')}
        />
        <Button
          title="Create a competition"
          variant="secondary"
          onPress={() => router.push('/create-competition')}
        />
      </Section>
      <Button title="Sign out" variant="danger" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}
