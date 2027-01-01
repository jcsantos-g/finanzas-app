import { useState } from 'react';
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
  /** Cuántas mostrar antes de "Ver todas". Sin límite, se muestran todas. */
  limit?: number;
};

/** Selector de categoría en forma de etiquetas. Es presentacional: no consulta datos. */
export function CategoryPicker({ label = 'Categoría', categories, value, onChange, error, limit }: Props) {
  const [showAll, setShowAll] = useState(false);
  // Esconder una sola no ahorra espacio. La elegida siempre se ve.
  const collapsed = limit !== undefined && !showAll && categories.length > limit + 1;
  const visible = collapsed ? categories.filter(({ id }, i) => i < limit || id === value) : categories;
  return (
    <View style={styles.wrapper}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.chips}>
        {visible.map(({ id, nombre, icono }) => (
          <Chip
            key={id}
            label={nombre}
            selected={id === value}
            onPress={() => onChange(id)}
            icon={(color) => <CategoryIcon clave={icono} size={18} color={color} />}
          />
        ))}
        {collapsed ? <Chip label="Ver todas" selected={false} onPress={() => setShowAll(true)} /> : null}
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
