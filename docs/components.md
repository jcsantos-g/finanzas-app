# Catálogo de componentes compartidos

Ubicación: `src/components/ui/` (se importan desde `@/components/ui`).
Este archivo se actualiza en el mismo PR que agrega o cambia un componente.
**Pégalo (o referéncialo) en tus prompts de IA** para que reutilice estos componentes en vez de inventar otros.

Para verlos funcionando: abre la app en modo desarrollo → Perfil → "Ver catálogo de componentes" (`src/app/(app)/dev-components.tsx`).

## Componentes

| Componente | Para qué sirve | Props principales |
|---|---|---|
| `ScreenContainer` | Contenedor de pantalla (área segura, fondo del tema, padding) | `scroll?` |
| `Button` | Botón de acción | `label`, `onPress`, `variant?: 'primary' \| 'secondary' \| 'danger'`, `small?` (dentro de tarjetas y filas), `icon?`, `loading?`, `disabled?` |
| `IconButton` | Botón que solo muestra un ícono; `label` lo lee el lector de pantalla | `icon`, `label`, `onPress`, `disabled?` |
| `Chip` | Etiqueta elegible; base de `OptionSelector`, `CategoryPicker` y `DatePickerField` | `label`, `selected`, `onPress`, `icon?` |
| `OptionSelector` | Elegir una entre pocas opciones, como etiquetas | `label`, `options: { value, label }[]`, `value`, `onChange(value)` |
| `TextField` | Campo de texto con etiqueta y error | `label`, `value`, `onChangeText`, `error?` + props de `TextInput` |
| `MoneyInput` | Campo de monto; entrega `number \| null` | `label?`, `value: number \| null`, `onChange`, `error?` |
| `DatePickerField` | Fecha con flechas ‹ ›, atajos Hoy / Ayer y un calendario al tocarla | `label?`, `value: 'YYYY-MM-DD'`, `onChange`, `minDate?` (quita los atajos) |
| `MonthDayPicker` | Uno o varios días del mes (15 y 30) | `label`, `value: number[]`, `onChange` |
| `DayGrid` | Días en filas de 7; base interna de los dos anteriores (no se exporta) | `cells` |
| `Collapsible` | Tarjeta plegada que deja un resumen a la vista | `title`, `summary?`, `summaryColor?`, `children` |
| `CategoryPicker` | Selección de categoría en etiquetas (presentacional) | `categories`, `value: string \| null`, `onChange(id)`, `label?`, `error?`, `limit?` (las demás tras "Ver todas") |
| `Icon` | Ícono vectorial genérico (menús, botones) | `name: IconName`, `size?`, `color?` |
| `CategoryIcon` | Ícono de una categoría a partir de la clave guardada en la base | `clave: string | null`, `size?`, `color?` |
| `Card` | Tarjeta base; si recibe `onPress` es pulsable. `hero` destaca el monto principal (una por pantalla) | `onPress?`, `hero?`, `children` |
| `AmountRow` | Concepto y monto en una línea, para resúmenes | `label`, `value`, `strong?`, `color?` |
| `ListGroup` | Tarjeta que agrupa filas `ListItem` y las separa con líneas | `children` |
| `ListItem` | Fila sin fondo: va dentro de `ListGroup` o `Card` | `title`, `subtitle?`, `note?`, `icon?`, `rightText?`, `rightColor?`, `onPress?`, `expanded?` (fila que se abre ahí mismo) |
| `ProgressBar` | Barra de consumo (verde → ámbar al 80 % → rojo al pasar el límite) | `value`, `max`, `color?` |
| `ConfirmModal` | Diálogo de confirmación | `visible`, `title`, `message?`, `confirmLabel?`, `destructive?`, `loading?`, `onConfirm`, `onCancel` |
| `UndoCard` | Avisa lo que se acaba de hacer y permite deshacerlo | `label`, `onUndo`, `disabled?` |
| `EmptyState` | Estado vacío con acción opcional | `message`, `actionLabel?`, `onAction?` |
| `LoadingState` | Indicador de carga | `message?` |
| `ErrorState` | Error con botón "Reintentar" | `message`, `onRetry?` |

### Ejemplo: formulario de gasto armado solo con componentes compartidos

```tsx
const { categories } = useCategories('gasto'); // features/categories

<MoneyInput value={amount} onChange={setAmount} error={error} />
<DatePickerField value={date} onChange={setDate} />
<CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} />
<Button label="Guardar" onPress={onSave} loading={saving} disabled={!isPositiveAmount(amount) || !categoryId} />
```

### Decisiones de diseño

- `DatePickerField` no usa un selector nativo a propósito: no agrega dependencias, funciona igual en Android e iOS y registrar "hoy" o "ayer" toma un toque. El calendario para otras fechas está hecho con `DayGrid`.
- `CategoryPicker` **no consulta datos**: recibe la lista por props. Los datos los entrega el hook `useCategories(type)`. Así el componente es reutilizable y las pantallas no llaman a Supabase directamente.
- **Íconos:** la base guarda una **clave** (`categorias.icono = 'alimentacion'`), nunca un emoji. `CategoryIcon` la traduce a un ícono vectorial de `MaterialCommunityIcons` (`@expo/vector-icons`) usando el catálogo `CATEGORY_ICONS` de `src/components/ui/iconCatalog.ts`. Si la clave es nula o desconocida se muestra un ícono genérico. Para agregar un ícono, se añade una línea a ese catálogo (y a la tabla de abajo). Explorar íconos disponibles: <https://pictogrammers.com/library/mdi/>.
- **Colores:** están en `Colors` (`src/constants/theme.ts`), con versión clara y oscura. `rightColor`, `color` y `themeColor` reciben el **nombre** (`'danger'`), no el código. Si se cambia uno, el texto debe conservar un contraste mínimo de 4.5 a 1 en ambos modos.
- **Textos:** `ThemedText` tiene los tamaños de la app: `title`, `subtitle`, `heading` (sección), `amount` (monto principal), `default`, `small`, `smallBold` y `link`.

## Claves de íconos de categorías

| Ingresos | Gastos |
|---|---|
| `salario`, `negocio`, `regalos`, `otros_ingresos`, `inversion` | `alimentacion`, `transporte`, `vivienda`, `servicios`, `salud`, `educacion`, `entretenimiento`, `compras`, `viajes`, `mascotas`, `ahorro`, `tarjeta`, `otros_gastos` |

Se pueden ver todas en el catálogo de la app (Perfil → "Ver catálogo de componentes").

## Utilidades compartidas (`src/lib/`)

| Función | Archivo | Descripción |
|---|---|---|
| `formatCurrency(amount)` | `formatters.ts` | Monto a texto con moneda |
| `formatDate(isoDate)` | `formatters.ts` | `"2026-03-15"` → `"15 mar"`, con el año solo si no es el actual |
| `formatDay(isoDate)` | `formatters.ts` | `"Hoy"`, `"Ayer"` o la fecha, para títulos de listas |
| `formatMonthDays(days)` | `formatters.ts` | `[15, 30]` → `"Días 15, 30"` |
| `formatMonth(month, 'short'?)` | `formatters.ts` | `"marzo de 2026"` o `"mar"` |
| `todayIso()` / `toIsoDate(date)` | `dates.ts` | Fecha de hoy / conversión a `YYYY-MM-DD` |
| `addDays(isoDate, n)` | `dates.ts` | Suma o resta días |
| `addMonths`, `monthOf`, `monthsBetween` | `dates.ts` | Operaciones con meses `{ year, month }` |
| `calendarDays(month)` | `dates.ts` | Días de un mes para un calendario que empieza en lunes |
| `toggleMonthDay(days, day)` | `dates.ts` | Agrega o quita un día del mes; solo uno puede pasar de 28 |
| `monthRange(year, month)` | `dates.ts` | Primer y último día de un mes |
| `firstMonthlyDate(fromIso, days)` | `dates.ts` | Primera fecha que cae en uno de los días del mes; las siguientes las calcula la base |
| `useFocusLoad(loader, errorMessage)` | `src/hooks/use-focus-load.ts` | Carga datos al mostrar la pantalla; devuelve `data`, `loading`, `error` y `reload` |
| `isPositiveAmount(n)` | `validators.ts` | Valida RN-02 (monto > 0) |
| `parseAmount(text)` | `validators.ts` | `"1,250.50"` → `1250.5` o `null` |
| `isValidEmail(text)` | `validators.ts` | Formato básico de correo |
| `getErrorMessage(error, fallback?)` | `errors.ts` | Mensaje de un error; los de Supabase no siempre son instancias de `Error` |

## Datos compartidos (`src/features/categories/`)

| Elemento | Descripción |
|---|---|
| `listCategories(tipo)` | Categorías del usuario por tipo (`ingreso` / `gasto`) |
| `useCategories(tipo)` | Hook: `{ categories, loading, error, reload }` |

## Agregar un componente

1. Confirma que no existe uno parecido en esta tabla.
2. Créalo en `components/ui/`, súmalo al catálogo de la app y actualiza este archivo.
