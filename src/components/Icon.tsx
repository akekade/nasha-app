import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { useColors, type ColorName } from '@/theme';

/** SF Symbols on iOS, Material Symbols on Android and web. */
const ICONS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  schedule: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  alerts: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  info: { ios: 'book.fill', android: 'menu_book', web: 'menu_book' },
  team: { ios: 'person.2.fill', android: 'group', web: 'group' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  chat: { ios: 'bubble.left.fill', android: 'chat', web: 'chat' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  map: { ios: 'map.fill', android: 'map', web: 'map' },
  copy: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  person: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  mail: { ios: 'envelope.fill', android: 'mail', web: 'mail' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 20,
  color = 'text',
  tint,
}: {
  name: IconName;
  size?: number;
  color?: ColorName;
  /** Raw color override, e.g. from navigation tint props. */
  tint?: ColorValue;
}) {
  const colors = useColors();
  return <SymbolView name={ICONS[name]} size={size} tintColor={tint ?? colors[color]} />;
}
