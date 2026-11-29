# Plan de pruebas

Responsable: Integrante 4 (con apoyo de todos). Se llena durante el desarrollo, no al final.

## Pruebas automáticas

```bash
npm test          # pruebas unitarias (Jest)
npm run check     # tipos + linter + pruebas
```

Hoy cubren `src/lib/dates.ts` (fechas recurrentes, fin de mes, años bisiestos), `src/lib/validators.ts` y otros módulos.
Regla: toda función nueva de cálculo en `lib/` o en un servicio debe llevar su prueba en `__tests__/`.

### Reportes: pruebas unitarias

`src/features/reports/__tests__/service.test.ts` cubre estos diez casos de `getMonthlyReport()`:

1. Suma de ingresos con centavos.
2. Suma de gastos con centavos.
3. Balance de ingresos menos gastos con centavos.
4. Agrupación por categoría y tipo de movimiento.
5. Inclusión en totales y agrupación como “Sin categoría” cuando falta la categoría.
6. Separación de ingresos y gastos sin categoría.
7. Mes sin movimientos: totales en cero y lista de categorías vacía.
8. Uso del rango real de `monthRange` para febrero bisiesto.
9. Año o mes inválido produce `RangeError` sin invocar los servicios.
10. Propagación de errores de `listTransactions` y `listCategories`.

Resultados verificados el 2026-11-28:

- `npm test -- --runInBand src/features/reports/__tests__/service.test.ts`: 1 suite y 10 pruebas aprobadas.
- `npm run check`: 5 suites y 32 pruebas aprobadas; tipos y linter sin errores.

## Pruebas funcionales manuales

Ejecutar en un dispositivo real o emulador. Marcar con la fecha y el nombre de quien probó.

| ID | Caso | Pasos | Resultado esperado | Estado | Quién / cuándo |
|---|---|---|---|---|---|
| T-01 | Registro | Crear cuenta con correo y contraseña válidos | Se crea la cuenta y entra a la app | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-02 | Login incorrecto | Contraseña errónea | Mensaje de error, no entra | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-03 | Cerrar sesión | Perfil → Cerrar sesión | Vuelve al login | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-04 | Ruta protegida | Sin sesión intentar abrir la app | Solo se ven pantallas de autenticación | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-05 | Monto inválido | Intentar registrar ingresos y gastos con monto 0; comprobar que el teclado numérico no permite introducir negativos | Se bloquea el guardado de montos no positivos; el servicio también valida que el monto sea mayor que cero | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-06 | Crear gasto | Registrar gasto válido | Aparece en la lista y baja el dinero disponible | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-07 | Editar / eliminar | Modificar y borrar un movimiento | Los totales se actualizan | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-08 | Recurrente pendiente | Programar un gasto con fecha de hoy | Aparece pendiente y NO afecta el saldo | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-09 | Confirmar recurrente | Confirmar con otro monto | Se crea el movimiento real y avanza la fecha | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-10 | Omitir recurrente | Omitir una ocurrencia | No se crea movimiento; avanza la fecha | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-11 | Doble confirmación | Tocar "confirmar" dos veces seguidas | Solo existe una transacción | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-12 | Fin de mes | Recurrente mensual el día 31 | En meses cortos cae en el último día | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-13 | Presupuesto | Gastar sobre un presupuesto por categoría | Muestra usado, restante y excedido | 🟨 pasa en web; falta teléfono | Claude Code (web) / 2026-11-29 |
| T-14 | Reportes | Cambiar de mes | Totales, gráfico e historial corresponden al mes | 🟨 pasa en web; falta probar el historial en teléfono | Integrante 4 (Android, sin historial) / 2026-11-28; Claude Code (web) / 2026-11-29 |
| T-15 | **Aislamiento (RLS)** | Con la cuenta A crear datos; entrar con la cuenta B | B no ve nada de A | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-16 | Dinero disponible | Registrar un ingreso y un gasto; volver al Dashboard | Muestra ingresos menos gastos; los recurrentes pendientes no cuentan | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-17 | Ingreso recurrente | Programar y confirmar un ingreso recurrente vencido | Se crea un ingreso real y aumenta el dinero disponible | ✅ | «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-18 | Crear ingreso | Registrar ingreso válido | Aparece en la lista y aumenta el dinero disponible | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-19 | Fecha futura | Intentar registrar y editar un ingreso y un gasto con fecha posterior a hoy | No permite guardar y muestra un mensaje indicando que la fecha no puede ser futura | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-20 | Editar / eliminar recurrente confirmado | Confirmar una ocurrencia recurrente; editar y después eliminar el movimiento confirmado | Permite editar y eliminar el movimiento real; conserva la programación y no altera el tipo ni el vínculo recurrente al editar | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-21 | Recuperar contraseña | Pedir el correo, abrir el enlace en el teléfono y guardar una contraseña nueva; abrir el mismo enlace otra vez | La app abre la pantalla, permite entrar con la contraseña nueva y avisa que el enlace usado ya no sirve | 🟨 el cambio funciona en web; falta teléfono | Juan Carlos Santos (web) / 2026-11-29 |

### Reportes: comprobaciones visuales en navegador

El 2026-11-28, el Integrante 4 comprobó en navegador:

- Presentación de ingresos, gastos e importes.
- Actualización del reporte al cambiar de mes.
- Estado vacío en un mes sin movimientos.

La validación web fue satisfactoria, pero por sí sola no completaba T-14 según el procedimiento de pruebas funcionales.

### Reportes: validación en Android

El 2026-11-28, el Integrante 4 verificó en un dispositivo Android:

- Acceso a la pantalla de Reportes: satisfactorio.
- Visualización del balance mensual, ingresos y gastos: satisfactoria.
- Visualización de ingresos y gastos por categoría: satisfactoria.
- Cambio al mes anterior y al año anterior: los datos se actualizaron correctamente.
- Selección de un mes sin movimientos: los totales aparecieron en cero.

El cambio de mes y los resultados indicados se verificaron. En esa fecha todavía faltaba el historial de movimientos del período.

### Reportes: historial del período

El 2026-11-29 se agregó el historial, con una prueba unitaria más (`npm run check`: 33 pruebas). Claude Code lo probó en web, solo con lectura:

- Noviembre: 4 movimientos, del más reciente al más antiguo, que suman los totales (ingresos 1300, gastos 160).
- Octubre: totales en cero y sin historial. Al volver a noviembre se recuperaron los datos.
- Vista simulada de 375 px en tema claro y oscuro: se pudo desplazar hasta el final, sin desplazamiento horizontal y sin errores en la consola. En esa anchura la descripción larga se recorta a una línea.

**Falta probarlo en un teléfono o emulador.**

### Movimientos recurrentes

El 2026-11-25 se probó la **versión web** contra Supabase, con `0004_resolver_movimiento_recurrente.sql` aplicada:

- T-08, T-09 y T-11 con un gasto y con un ingreso. En T-11 se hizo doble clic en "Guardar" y el saldo cambió una sola vez.
- T-10 omitiendo un gasto y un ingreso.
- T-12 omitiendo un ingreso mensual del 31 oct, que pasó al 30 nov. El regreso posterior al día 31 solo lo cubren las pruebas unitarias de `addInterval`.
- Además: editar el monto, pausar, reanudar, eliminar sin confirmaciones y el bloqueo al eliminar con confirmaciones.

Un commit de `dlh-lpi` registra que «Usuario» repitió en web T-08 a T-12 y probó T-17 el 2026-11-26. Falta confirmar quién ejecutó esas pruebas.

El 2026-11-26 Claude Code repitió en web la **versión final** (`0722bc6`):

- T-08, T-09 y T-11 con un gasto (80) y un ingreso (650): el saldo pasó de 570 a 490 y a 1140. El ingreso estaba vencido desde el día anterior (T-17).
- T-10 con un gasto y un ingreso, sin cambios en el saldo. T-12: el ingreso mensual del 31 oct pasó al 30 nov.
- Con gasto y con ingreso: editar el monto, pausar, reanudar, eliminar sin confirmaciones y el bloqueo al eliminar con confirmaciones.
- La consola mostró un error `400` sin detalle de la petición; no se identificó su origen. Las acciones probadas dieron el resultado esperado.

El 2026-11-26 Juan Carlos Santos probó la versión final en un **teléfono Android**: T-08 a T-12 y T-17, además de editar, pausar, reanudar, eliminar, el bloqueo al eliminar con confirmaciones y la revisión de la pantalla. Todo funcionó como se esperaba.

La corrección `0006` cambia una de esas pruebas: ahora se podrá eliminar una programación con confirmaciones y sus movimientos se conservarán. El Integrante 1 aplicó `0006` en la base compartida el 2026-11-29. **Falta probar:** ese borrado, que los movimientos conservados se puedan editar y eliminar, y que confirmar y omitir sigan funcionando.

### Presupuestos

El 2026-11-29 Claude Code probó en la **versión web**, contra Supabase **sin la migración `0005` aplicada**:

- Presupuesto general de 500 con 160 gastados: restante 340. Por categoría con el límite igual a lo gastado: restante 0, no excedido. Con doble clic se creó uno solo.
- Con el general ya creado, la opción "General" queda deshabilitada.
- Editar categoría y límite: el cambio se conserva al volver a entrar. Al pasar de una tarjeta a otra, el campo muestra el monto correcto.
- Un gasto de 130 en la categoría: excedido 30 y el general sube a 290. Al eliminarlo, ambos se restauran.
- Cambiar de mes cierra el formulario; un mes sin presupuestos muestra el estado vacío.
- Eliminar: cancelar conserva el presupuesto y confirmar lo borra.

Después de que el Integrante 1 aplicara `0005` (2026-11-29), se volvió a probar en web: crear uno por categoría, cambiarle categoría y límite, crear el general y eliminar ambos. Todo funcionó. No se comprobó que la base rechace una categoría no permitida.

No se provocaron errores de Supabase ni el mensaje de presupuesto duplicado. **Falta probar en un teléfono o emulador.**

### Recuperación de contraseña

El 2026-11-29 Claude Code probó en web, con direcciones ficticias y **sin correos ni cambios de contraseña**: enlace vencido, pantalla sin enlace, enlace que no es de recuperación y tokens falsos de recuperación. Cada caso mostró su mensaje y la sesión abierta se conservó. Las pruebas unitarias cubren la lectura del enlace.

El 2026-11-29 Juan Carlos Santos probó en web con un correo real: llegó el enlace, definió la contraseña nueva y funcionó; con una contraseña equivocada no pudo entrar. En el primer intento apareció el aviso de enlace vencido y en el segundo funcionó; no se confirmó la causa. No consta que volviera a abrir el enlace ya usado. **Falta probar en un teléfono que el enlace abra la app.** En la web no se muestran las alertas de acceso; no se corrige porque el objetivo es la app móvil.

## Registro de errores

| # | Descripción | Módulo | Encontrado por | Estado |
|---|---|---|---|---|
| | | | | |
