import { Alert, Platform } from 'react-native';

/** Destructive-action confirmation. Alert.alert has no web implementation, so web uses the browser dialog. */
export function confirmDestructive(message: string, actionLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(message, undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
