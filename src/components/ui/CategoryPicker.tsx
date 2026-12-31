import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { Categoria } from '@/types/database';

import { Chip } from './Chip';
import { CategoryIcon } from './Icon';

type Props = {
  label?: string;
  /** Categorías ya filtradas por tipo (ver useCategories en features/categories). */
  categories: Pick<Categoria, 'id' | 'nombre' | 'icono'>[];
  value: string | null;
  onChange: (categoryId: string) => void;
  error?: string;
};

/** Selector de categoría en forma de etiquetas. Es presentacional: no consulta datos. */
export function CategoryPicker({ label = 'Categoría', categories, value, onChange, error }: Props) {
  return (
    <View style={styles.wrapper}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.chips}>
        {categories.map(({ id, nombre, icono }) => (
          <Chip
            key={id}
            label={nombre}
            selected={id === value}
            onPress={() => onChange(id)}
            icon={(color) => <CategoryIcon clave={icono} size={18} color={color} />}
          />
        ))}
      </View>
      {error ? (
        <ThemedText type="small" themeColor="danger">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
