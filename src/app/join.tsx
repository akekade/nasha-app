import { router } from 'expo-router';

import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { JoinForm } from '@/features/competition/JoinForm';

export default function JoinScreen() {
  return (
    <Screen>
      <Text color="textMuted">
        Joining another competition keeps your existing ones. Switch between them from the Home tab.
      </Text>
      <JoinForm onJoined={() => router.dismissTo('/')} />
    </Screen>
  );
}
