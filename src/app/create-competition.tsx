import { router } from 'expo-router';

import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CompetitionForm } from '@/features/competition/CompetitionForm';

export default function CreateCompetitionScreen() {
  return (
    <Screen>
      <Text color="textMuted">
        You&apos;ll be the director. Next, add teams and share invite codes from the Team tab.
      </Text>
      <CompetitionForm onCreated={() => router.dismissTo('/')} />
    </Screen>
  );
}
