import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

import { formatDate } from '@/lib/formatters';
import { toIsoDate } from '@/lib/dates';

/** Busca una versión nueva y la descarga. En desarrollo y en web no hace nada. */
export async function downloadUpdate(): Promise<void> {
  if (!Updates.isEnabled) return;
  const { isAvailable } = await Updates.checkForUpdateAsync();
  if (isAvailable) await Updates.fetchUpdateAsync();
}

/** Reinicia la app con la versión descargada. */
export const applyUpdate = () => Updates.reloadAsync();

/** Versión instalada y, si se actualizó sola, la fecha de esa actualización. */
export function describeVersion(): string {
  const version = `Versión ${Constants.expoConfig?.version ?? '—'}`;
  if (Updates.isEmbeddedLaunch || !Updates.createdAt) return version;
  return `${version} · actualizada el ${formatDate(toIsoDate(Updates.createdAt))}`;
}
