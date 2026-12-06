import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { ROLE_LABELS } from '@/lib/types';
import { spacing } from '@/theme';

import type { Contact } from './api';

export function ContactCard({ contact, subtitle }: { contact: Contact; subtitle?: string }) {
  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="subheading">{contact.name}</Text>
          <Text variant="caption" color="textMuted">
            {subtitle ?? ROLE_LABELS[contact.role]}
          </Text>
          {contact.discord ? (
            <View style={styles.meta}>
              <Icon name="chat" size={14} color="textMuted" />
              <Text variant="caption" color="textMuted" selectable>
                {contact.discord}
              </Text>
            </View>
          ) : null}
        </View>
        {contact.phone ? (
          <Button
            title="Call"
            icon="phone"
            variant="secondary"
            compact
            accessibilityLabel={`Call ${contact.name}`}
            onPress={() => Linking.openURL(`tel:${contact.phone!.replace(/[^\d+]/g, '')}`)}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
});
