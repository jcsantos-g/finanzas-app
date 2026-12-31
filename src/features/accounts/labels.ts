import type { IconName } from '@/components/ui';
import type { TipoCuenta } from '@/types/database';

export const ACCOUNT_TYPE_LABELS: Record<TipoCuenta, string> = {
  diaria: 'Uso diario',
  efectivo: 'Efectivo',
  ahorro: 'Ahorro',
  tarjeta: 'Tarjeta de crédito',
};

export const ACCOUNT_TYPE_ICONS: Record<TipoCuenta, IconName> = {
  diaria: 'bank',
  efectivo: 'cash',
  ahorro: 'piggy-bank',
  tarjeta: 'credit-card',
};

export const ACCOUNT_TYPE_OPTIONS = (Object.keys(ACCOUNT_TYPE_LABELS) as TipoCuenta[]).map((value) => ({
  value,
  label: ACCOUNT_TYPE_LABELS[value],
}));
