import { ThemedText } from '@/components/themed-text';

import { Button } from './Button';
import { Card } from './Card';

/** Avisa lo que se acaba de hacer y permite deshacerlo. */
export function UndoCard({ label, onUndo, disabled }: { label: string; onUndo: () => void; disabled?: boolean }) {
  return (
    <Card>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Button label="Deshacer" variant="secondary" disabled={disabled} onPress={onUndo} />
    </Card>
  );
}
