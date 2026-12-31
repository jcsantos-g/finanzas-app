import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  AmountRow,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  ScreenContainer,
} from '@/components/ui';
import { useFocusLoad } from '@/hooks/use-focus-load';
import { addMonths, monthOf, monthsBetween, todayIso, type Month } from '@/lib/dates';
import { formatCurrency, formatMonth } from '@/lib/formatters';

import { CategorySection } from './components/CategorySection';
import { MonthlyChart } from './components/MonthlyChart';
import { buildReport, CHART_MONTHS, comparisonFor, loadReportData, type ReportData } from './service';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function ReportsScreen() {
  const current = monthOf(todayIso());
  const [selected, setSelected] = useState<Month>(current);
  // El gráfico termina en el mes actual; al ir más atrás, termina en el mes elegido.
  const { year, month } = monthsBetween(selected, current) < CHART_MONTHS ? current : selected;
  const load = useCallback(() => loadReportData({ year, month }), [year, month]);
  const { data, loading, error, reload } = useFocusLoad(load, 'No se pudo cargar el reporte.');

  return (
    <ScreenContainer scroll>
      <View style={styles.monthSelector}>
        <IconButton icon="chevron-left" label="Mes anterior" onPress={() => setSelected(addMonths(selected, -1))} />
        <ThemedText type="heading">{capitalize(formatMonth(selected))}</ThemedText>
        <IconButton
          icon="chevron-right"
          label="Mes siguiente"
          disabled={monthsBetween(selected, current) <= 0}
          onPress={() => setSelected(addMonths(selected, 1))}
        />
      </View>

      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {loading && !data ? <LoadingState message="Cargando reporte..." /> : null}
      {data ? <MonthReport data={data} selected={selected} onSelect={setSelected} /> : null}
    </ScreenContainer>
  );
}

type MonthReportProps = { data: ReportData; selected: Month; onSelect: (month: Month) => void };

function MonthReport({ data, selected, onSelect }: MonthReportProps) {
  const { months, categorias } = data;
  const index = months.findIndex((item) => monthsBetween(item, selected) === 0);
  // Mientras llegan los meses más antiguos no hay nada que mostrar del mes elegido.
  if (index < 1) return <LoadingState message="Cargando reporte..." />;

  const report = buildReport(months[index].movimientos, categorias);
  const comparison = comparisonFor(selected, months[index - 1], todayIso());
  const previous = comparison ? buildReport(comparison.movimientos, categorias) : null;
  const previousName = formatMonth(addMonths(selected, -1));
  const previousLabel = comparison?.untilDay ? `el 1 y el ${comparison.untilDay} de ${previousName}` : previousName;
  const change = previous ? Math.round((report.totalGastos - previous.totalGastos) * 100) / 100 : 0;
  const chart = months.slice(1).map((item) => ({
    year: item.year,
    month: item.month,
    total: buildReport(item.movimientos, categorias).totalGastos,
  }));

  return (
    <>
      <Card hero>
        <ThemedText type="small" themeColor="onHeroMuted">
          Gastaste
        </ThemedText>
        <ThemedText type="amount" themeColor="onHero" numberOfLines={1} adjustsFontSizeToFit>
          {formatCurrency(report.totalGastos)}
        </ThemedText>
        {previous ? (
          <ThemedText type="small" themeColor="onHeroMuted">
            {change === 0
              ? `Lo mismo que ${comparison?.untilDay ? 'entre ' : 'en '}${previousLabel}`
              : `${formatCurrency(Math.abs(change))} ${change > 0 ? 'más' : 'menos'} que ${comparison?.untilDay ? 'entre ' : 'en '}${previousLabel}`}
          </ThemedText>
        ) : null}
      </Card>

      <Card>
        <AmountRow label="Ingresos" value={formatCurrency(report.totalIngresos)} />
        <AmountRow
          strong
          label={report.balance < 0 ? 'Gastaste más de lo que recibiste' : 'Diferencia'}
          value={formatCurrency(Math.abs(report.balance))}
          color={report.balance < 0 ? 'danger' : 'text'}
        />
      </Card>

      {chart.some(({ total }) => total > 0) ? (
        <Card>
          <ThemedText type="heading">Gastos por mes</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Toca un mes para verlo.
          </ThemedText>
          <MonthlyChart months={chart} selected={selected} onSelect={onSelect} />
        </Card>
      ) : null}

      {report.porCategoria.length === 0 ? <EmptyState message="No hay movimientos en este mes." /> : null}
      {(['gasto', 'ingreso'] as const).map((tipo) => (
        <CategorySection
          key={`${tipo}:${selected.year}-${selected.month}`}
          title={tipo === 'gasto' ? 'En qué gastaste' : 'De dónde vino tu dinero'}
          items={report.porCategoria.filter((item) => item.tipo === tipo)}
          total={tipo === 'gasto' ? report.totalGastos : report.totalIngresos}
          previous={previous?.porCategoria.filter((item) => item.tipo === tipo) ?? null}
        />
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Pasar dinero entre tus cuentas o pagar una tarjeta no cuenta como gasto.
      </ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  monthSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
