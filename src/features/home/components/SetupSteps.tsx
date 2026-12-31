import { useRouter, type Href } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Card, ListItem } from '@/components/ui';

type Props = { setup: { incomes: boolean; payments: boolean; living: boolean } };

/** Configuración inicial. Desaparece cuando hay ingresos, pagos y dinero para vivir. */
export function SetupSteps({ setup }: Props) {
  const router = useRouter();
  if (setup.incomes && setup.payments && setup.living) return null;

  const steps: { title: string; subtitle: string; href: Href; done?: boolean }[] = [
    { title: '1. Elige tu moneda', subtitle: 'En Perfil', href: '/profile' },
    { title: '2. Pon el saldo de tus cuentas', subtitle: 'Lo que tienes hoy', href: '/accounts' },
    { title: '3. Agrega tus ingresos fijos', subtitle: 'Cuánto y en qué fechas', href: '/fixed-incomes', done: setup.incomes },
    { title: '4. Agrega tus pagos', subtitle: 'Servicios, alquiler, deudas', href: '/payments', done: setup.payments },
    { title: '5. Define tu dinero para vivir', subtitle: 'Comida, transporte, gustos', href: '/living-form', done: setup.living },
  ];
  return (
    <Card>
      <ThemedText type="heading">Primeros pasos</ThemedText>
      {steps.map(({ title, subtitle, href, done }) => (
        <ListItem
          key={title}
          title={title}
          subtitle={subtitle}
          rightText={done ? 'Listo' : undefined}
          rightColor="success"
          onPress={() => router.push(href)}
        />
      ))}
    </Card>
  );
}
