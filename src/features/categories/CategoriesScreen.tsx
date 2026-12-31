import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, ErrorState, iconNameForCategory, ListGroup, ListItem, LoadingState, ScreenContainer } from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import type { TipoMovimiento } from '@/types/database';

import { listCategories } from './service';

async function loadCategories() {
  const [gasto, ingreso] = await Promise.all([listCategories('gasto'), listCategories('ingreso')]);
  return { gasto, ingreso };
}

const SECTIONS: { type: TipoMovimiento; title: string; add: string }[] = [
  { type: 'gasto', title: 'Gastos', add: 'Agregar categoría de gasto' },
  { type: 'ingreso', title: 'Ingresos', add: 'Agregar categoría de ingreso' },
];

export function CategoriesScreen() {
  const router = useRouter();
  const { data, error, reload } = useFocusLoad(loadCategories, 'No se pudieron cargar las categorías.');
  const open = (type: TipoMovimiento, id?: string) =>
    router.push({ pathname: '/category-form', params: { type, ...(id ? { id } : {}) } });

  return (
    <ScreenContainer scroll>
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {!data && !error ? <LoadingState message="Cargando categorías..." /> : null}
      {data
        ? SECTIONS.flatMap(({ type, title, add }) => [
            <ThemedText key={title} type="heading">
              {title}
            </ThemedText>,
            <ListGroup key={type}>
              {data[type].map(({ id, nombre, icono }) => (
                <ListItem key={id} icon={iconNameForCategory(icono)} title={nombre} onPress={() => open(type, id)} />
              ))}
            </ListGroup>,
            <Button key={add} label={add} variant="secondary" onPress={() => open(type)} />,
          ])
        : null}
    </ScreenContainer>
  );
}
