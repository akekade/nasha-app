import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { spacing } from '@/theme';

import { useJoinWithCode } from './api';

export function JoinForm({ onJoined }: { onJoined?: () => void }) {
  const [code, setCode] = useState('');
  const join = useJoinWithCode();

  const submit = () => {
    if (code.trim().length < 6) return;
    join.mutate(code, { onSuccess: () => onJoined?.() });
  };

  return (
    <View style={styles.form}>
      <TextField
        label="Invite code"
        value={code}
        onChangeText={(v) =>
          setCode(
            v
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '')
              .slice(0, 12),
          )
        }
        placeholder="e.g. TARANG"
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={submit}
        hint="Your captain, liaison or director can give you this code."
        error={join.error?.message}
      />
      <Button
        title="Join"
        onPress={submit}
        loading={join.isPending}
        disabled={code.trim().length < 6}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.md } });
