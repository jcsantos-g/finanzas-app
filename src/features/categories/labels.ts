import type { CategoryIconKey } from '@/components/ui';
import type { TipoMovimiento } from '@/types/database';

/** Íconos que se ofrecen al crear una categoría, según su tipo. */
export const ICON_OPTIONS: Record<TipoMovimiento, { id: CategoryIconKey; nombre: string }[]> = {
  ingreso: [
    { id: 'salario', nombre: 'Trabajo' },
    { id: 'negocio', nombre: 'Negocio' },
    { id: 'inversion', nombre: 'Inversión' },
    { id: 'regalos', nombre: 'Regalo' },
    { id: 'otros_ingresos', nombre: 'Otro' },
  ],
  gasto: [
    { id: 'alimentacion', nombre: 'Comida' },
    { id: 'transporte', nombre: 'Transporte' },
    { id: 'vivienda', nombre: 'Casa' },
    { id: 'servicios', nombre: 'Servicios' },
    { id: 'salud', nombre: 'Salud' },
    { id: 'educacion', nombre: 'Estudio' },
    { id: 'entretenimiento', nombre: 'Diversión' },
    { id: 'compras', nombre: 'Compras' },
    { id: 'viajes', nombre: 'Viajes' },
    { id: 'mascotas', nombre: 'Mascotas' },
    { id: 'tarjeta', nombre: 'Tarjeta' },
    { id: 'otros_gastos', nombre: 'Otro' },
  ],
};
