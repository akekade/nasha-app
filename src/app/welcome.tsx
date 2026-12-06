import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Loading } from '@/components/States';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { JoinForm } from '@/features/competition/JoinForm';
import { useMyProfile, useUpdateProfile } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';
import { spacing } from '@/theme';

/** First run: get the person's name, then join with a code (or start a competition). */
export default function WelcomeScreen() {
  const profile = useMyProfile();

  if (profile.isPending) return <Loading />;
  const needsName = !profile.data?.full_name.trim();

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Text variant="title">Welcome</Text>
        <Text color="textMuted">
          {needsName
            ? 'First, tell us your name so your team and the board know who you are.'
            : 'Enter the invite code from your captain, liaison or director.'}
        </Text>
      </View>
      {needsName ? <NameStep /> : <JoinStep />}
      <Button title="Sign out" variant="ghost" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}

function NameStep() {
  const [name, setName] = useState('');
  const update = useUpdateProfile();
  const save = () => {
    if (name.trim()) update.mutate({ full_name: name.trim() });
  };
  return (
    <View style={styles.form}>
      <TextField
        label="Full name"
        value={name}
        onChangeText={setName}
        placeholder="Ananya Rao"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={save}
        error={update.error?.message}
      />
      <Button title="Continue" onPress={save} loading={update.isPending} disabled={!name.trim()} />
    </View>
  );
}

function JoinStep() {
  return (
    <View style={styles.form}>
      <JoinForm />
      <Card>
        <Text variant="subheading">Running a competition?</Text>
        <Text color="textMuted">
          Create it here, then share invite codes with your board and teams.
        </Text>
        <Button
          title="Create a competition"
          variant="secondary"
          onPress={() => router.push('/create-competition')}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, marginTop: spacing.xxl },
  form: { gap: spacing.lg },
});
