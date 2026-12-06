import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { supabase } from '@/lib/supabase';
import { spacing } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInScreen() {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithOtp({ email: trimmed });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setEmail(trimmed);
    setStep('code');
  }

  async function verify() {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({
      email,
      token: code.trim(),
      type: 'email',
    });
    setBusy(false);
    // On success the auth listener swaps the navigator to the signed-in routes.
    if (err) setError(err.message);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Text variant="label" color="primary">
          Nasha
        </Text>
        <Text variant="title">Your competition, in one place</Text>
        <Text color="textMuted">
          Schedules, live alerts and everything you need on competition day. Sign in with your email
          to get started.
        </Text>
      </View>

      {step === 'email' ? (
        <View style={styles.form}>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
            returnKeyType="send"
            onSubmitEditing={sendCode}
            error={error}
          />
          <Button title="Email me a code" onPress={sendCode} loading={busy} />
        </View>
      ) : (
        <View style={styles.form}>
          <Text color="textMuted">
            We sent a 6-digit code to <Text style={styles.bold}>{email}</Text>.
          </Text>
          <TextField
            label="Code"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            keyboardType="number-pad"
            inputMode="numeric"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
            returnKeyType="done"
            onSubmitEditing={verify}
            error={error}
          />
          <Button title="Sign in" onPress={verify} loading={busy} disabled={code.length !== 6} />
          <Button
            title="Use a different email"
            variant="ghost"
            onPress={() => {
              setStep('email');
              setCode('');
              setError(null);
            }}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, marginTop: spacing.xxl },
  form: { gap: spacing.md },
  bold: { fontWeight: '700' },
});
