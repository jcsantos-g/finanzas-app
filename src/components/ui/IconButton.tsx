import { Pressable, StyleSheet } from 'react-native';

import { Icon } from './Icon';
import type { IconName } from './iconCatalog';

type Props = {
  icon: IconName;
  /** Lo lee el lector de pantalla, porque el botón no tiene texto. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

/** Botón que solo muestra un ícono (flechas, accesos del encabezado). */
export function IconButton({ icon, label, onPress, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={26} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
