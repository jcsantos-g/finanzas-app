# Base de datos

El esquema base está en [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) y las migraciones siguientes lo completan. Todo está en **español** (tablas, columnas y valores) y el propio script explica cada elemento con comentarios, además de dejar una descripción guardada en la base (`COMMENT ON`) que se ve en el panel de Supabase.
Este documento resume **qué hace y por qué**.

## Migraciones

| Archivo | Qué hace |
|---|---|
| `0001_init.sql` | Crea todo el esquema. Ejecutar una sola vez en un proyecto vacío |
| `0002_iconos_a_claves.sql` | **Solo si ya ejecutaste un `0001` antiguo** con emojis: los convierte en claves. Es seguro ejecutarlo de todos modos |
| `0003_dinero_disponible.sql` | Crea la función `dinero_disponible()`. Ejecutar después de `0001` |
| `0004_resolver_movimiento_recurrente.sql` | Crea la función transaccional para confirmar u omitir ingresos y gastos recurrentes. Ejecutar después de `0001` |
| `0005_presupuestos_categoria_de_gasto.sql` | Exige que la categoría de un presupuesto sea de gasto y del mismo usuario. Ejecutar después de `0001`. Aplicada el 2026-11-29 |
| `0006_recurrentes_borrado_y_fechas.sql` | Permite borrar una programación conservando sus movimientos y valida las fechas al confirmar u omitir. Ejecutar después de `0004`. Aplicada el 2026-11-29 |
| `0007_cuentas_ingresos_pagos.sql` | Crea cuentas, traspasos y moneda; amplía `movimientos_recurrentes` para ingresos fijos y pagos. Conserva los datos y la versión entregada sigue funcionando. Ejecutar una sola vez, después de `0006`. Aplicada en Supabase el 2026-12-31 |
| `0008_plan.sql` | Crea dinero para vivir y ahorro, y agrega los ajustes del reparto. No cambia datos. Ejecutar una sola vez, después de `0007`. Aplicada en Supabase el 2026-12-31 |
| `0009_tarjetas.sql` | Agrega a `cuentas` los datos de las tarjetas. No cambia datos. Ejecutar una sola vez, después de `0008`. Aplicada en Supabase el 2026-12-31 |

## Tarjetas (0009)

- `dia_corte`, `dia_pago` y `cuenta_pago_id`: cuándo y con qué cuenta se paga. Solo en cuentas de tipo `tarjeta`.
- `anota_compras`: si es `false`, la tarjeta no recibe movimientos y su total se registra como un pago.
- Pagar una tarjeta es un traspaso hacia ella. Lo que se debe se calcula en la app (`cards.ts`).

## Mi plan (0008)

- `para_vivir`: monto mensual por categoría. `cierres_vivir` impide cerrar dos veces el mismo periodo.
- `ahorros`: monto mensual y cuenta de destino. Un traspaso con `ahorro_id` confirma lo ahorrado.
- `fechas_programadas(p_hasta)`: fechas pendientes de ingresos fijos y pagos activos.
- `cerrar_vivir`: al terminar un periodo registra lo no anotado como gasto, una sola vez.
- El reparto **no se guarda**: la app lo calcula con estos datos cada vez.

## Cuentas, ingresos fijos y pagos (0007)

- **Saldo de una cuenta** (`saldos_cuentas`): saldo inicial + ingresos − gastos + traspasos recibidos − enviados. Corregir un saldo cambia el inicial.
- **Cuenta principal:** se crea sola para cada usuario. Un movimiento sin cuenta usa la primera cuenta diaria.
- **`siguiente_fecha`:** único lugar donde se calcula la próxima fecha.
- **`resolver_programacion`:** registra u omite una fecha y avanza, todo o nada. `registrar_automaticos` sigue en la base, pero la app ya no la usa: el usuario confirma cada fecha.
- **`deudas_restantes`:** deuda original menos lo pagado. Al llegar a cero, el pago se desactiva.

## Cómo aplicarlo

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Abre **SQL Editor** → *New query* y ejecuta (*Run*) cada archivo por separado, en este orden: `0001`, `0003`, `0004`, `0005`, `0006`, `0007`, `0008` y `0009`. `0002` no hace falta en una base nueva.
3. Copia la URL y la *anon key* (Project Settings → API) a tu archivo `.env`.
4. Verifica en **Table Editor** que existen las tablas y que cada una muestra su descripción.
5. Si `0001` falla a la mitad, usa el bloque **REINICIO** del final del archivo y vuelve a ejecutarlo.

Cuando cambie el esquema, se pueden regenerar los tipos de TypeScript:

```bash
npx supabase gen types typescript --project-id <ID_DEL_PROYECTO> > src/types/database.ts
```

> Para desarrollar sin esperar confirmaciones por correo: Authentication → Providers → Email → desactivar *Confirm email*.

## Recuperación de contraseña: direcciones permitidas

El enlace del correo solo puede volver a la app si su dirección está en **Authentication → URL Configuration → Redirect URLs**:

| Dónde se ejecuta | Dirección |
|---|---|
| App instalada (compilación) | `finanzasapp://reset-password` |
| Expo Go | `exp://<IP de la computadora>:8081/--/reset-password` (la IP que muestra `npx expo start`) |
| Web local | `http://localhost:8081/reset-password` |

Conviene agregar direcciones exactas y evitar comodines amplios como `exp://**`: el enlace lleva la sesión de la cuenta. Quitar las de desarrollo antes de publicar. La dirección de Expo Go cambia si cambia la red.

## Tablas

| Tabla | Qué guarda |
|---|---|
| `categorias` | Categorías para clasificar (Alimentación, Salario…). Cada usuario tiene las suyas |
| `movimientos` | Ingresos y gastos que **realmente ocurrieron** |
| `movimientos_recurrentes` | Ingresos fijos y pagos programados |
| `cuentas`, `traspasos` | Dónde está el dinero y cómo pasa de un lugar a otro |
| `para_vivir`, `cierres_vivir`, `ahorros` | Lo que el usuario define en Mi plan |
| `preferencias` | Moneda y orden de recorte |
| `presupuestos` | Sin uso: la reemplazó Mi plan |

Las columnas y sus valores están descritos en `src/types/database.ts` y en la propia base (`COMMENT ON`).

## Diagrama de relaciones

```mermaid
erDiagram
  USUARIO ||--o{ categorias : "tiene"
  USUARIO ||--o{ movimientos : "registra"
  USUARIO ||--o{ movimientos_recurrentes : "programa"
  USUARIO ||--o{ cuentas : "tiene"
  USUARIO ||--o{ para_vivir : "define"
  USUARIO ||--o{ ahorros : "define"
  categorias ||--o{ movimientos : "clasifica"
  categorias ||--o{ movimientos_recurrentes : "clasifica"
  cuentas ||--o{ movimientos : "mueve"
  cuentas ||--o{ traspasos : "origen y destino"
  ahorros ||--o{ traspasos : "se confirma con"
  movimientos_recurrentes ||--o{ movimientos : "genera al confirmar"
```

`USUARIO` es la tabla `auth.users` que administra Supabase Auth.

## Elementos que crea el script

| Elemento | Qué es | Para qué sirve |
|---|---|---|
| `actualizar_actualizado_en()` | Función | Escribe la fecha y hora en `actualizado_en` cada vez que se edita una fila |
| 4 tablas | Estructuras de datos | Ver arriba |
| Índice `movimientos_una_vez_por_ocurrencia` | Índice único | Impide confirmar dos veces la misma ocurrencia de un recurrente |
| Índices `movimientos_usuario_*` | Índices de velocidad | Aceleran los listados y reportes |
| Índices `presupuestos_*_por_mes` | Índices únicos | Un presupuesto general y uno por categoría por mes |
| 4 políticas RLS | Seguridad | Cada usuario solo ve y modifica sus filas |
| `crear_categorias_iniciales()` + disparador `al_crear_usuario` | Función + disparador | Da 12 categorías a cada usuario que se registra |
| `COMMENT ON` | Descripciones | Documentan cada tabla y columna dentro de la base |

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| `icono` guarda una clave, no un emoji | Los emojis se ven distinto en cada dispositivo y no se pueden tematizar. La app traduce la clave a un ícono vectorial (`iconCatalog.ts`); cambiar de librería no toca los datos |
| Nombres en español | La base se entiende sin traducir. Los nombres de funciones y componentes del código siguen en inglés |
| `usuario_id` con `default auth.uid()` | El cliente no necesita enviar su propio id, así no puede "falsificarlo" |
| **RLS** con una política por tabla | Aunque alguien conozca la API, solo ve sus filas (RN-01, RN-14). El aislamiento no depende del código de la app |
| `check (monto > 0)` | RN-02 también se exige en la base, no solo en el formulario |
| Llave foránea compuesta `(categoria_id, usuario_id, tipo)` | Impide usar la categoría de otro usuario o poner un gasto en una categoría de ingresos |
| Índice único `(movimiento_recurrente_id, fecha_programada)` | Evita duplicar la misma ocurrencia aunque el usuario toque "confirmar" dos veces |
| `check (origen <> 'recurrente' or fecha_programada is not null)` (`0006`) | Un movimiento recurrente conserva su fecha programada. El vínculo queda vacío si se borra la programación |
| Presupuesto: `mes` siempre día 1 + dos índices únicos | Un presupuesto general y uno por categoría por mes; `NULL` no se compara bien en `unique`, por eso son dos índices parciales |
| `numeric(12,2)` y no `float` | Los `float` acumulan errores de redondeo con dinero |
| Movimientos sin `on delete cascade` hacia categorías | No se puede borrar una categoría que ya tiene movimientos. Al borrar un usuario se elimina todo en cascada |
| Totales y saldo **no se guardan** | Se calculan desde `movimientos`, así nunca quedan desactualizados |
