# Plan de pruebas

Responsable: Integrante 4 (con apoyo de todos). Se llena durante el desarrollo, no al final.

## Resumen al 2026-11-29

| Verificación | Resultado |
|---|---|
| `npm run check` en `develop` | Tipos y linter sin errores; 10 suites y 59 pruebas aprobadas |
| Casos funcionales (T-01 a T-23) | 23 de 23 aprobados |
| APK de Android | Generado e instalado en un Redmi 10 con Android 13, según el [PR #31](https://github.com/jcsantos-g/finanzas-app/pull/31) |

El 2026-11-29 el Integrante 1 hizo en el teléfono la [ronda final](#ronda-final-en-teléfono) y reportó que todo funcionó.

## Pruebas automáticas

```bash
npm test          # pruebas unitarias (Jest)
npm run check     # tipos + linter + pruebas
```

Hoy cubren las fechas y validaciones de `src/lib`, la lectura de errores, el catálogo de íconos, los cálculos de presupuestos, la recuperación de contraseña y los mensajes de acceso, y los servicios de movimientos, recurrentes y reportes.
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
| T-08 | Recurrente pendiente | Programar un gasto con fecha de hoy | Aparece pendiente y NO afecta el saldo | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-09 | Confirmar recurrente | Confirmar con otro monto | Se crea el movimiento real y avanza la fecha | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-10 | Omitir recurrente | Omitir una ocurrencia | No se crea movimiento; avanza la fecha | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-11 | Doble confirmación | Tocar "confirmar" dos veces seguidas | Solo existe una transacción | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-12 | Fin de mes | Recurrente mensual el día 31 | En meses cortos cae en el último día | ✅ | Claude Code / 2026-11-25; «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-13 | Presupuesto | Gastar sobre un presupuesto por categoría | Muestra usado, restante y excedido | ✅ | Claude Code (web) / 2026-11-29; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-14 | Reportes | Cambiar de mes | Totales, gráfico e historial corresponden al mes | ✅ | Integrante 4 (Android, sin historial) / 2026-11-28; Claude Code (web) / 2026-11-29; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-15 | **Aislamiento (RLS)** | Con la cuenta A crear categorías, movimientos, recurrentes y presupuestos; entrar con la cuenta B | B no ve nada de A | ✅ | Juan Carlos Santos / 2026-11-25 (categorías); Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-16 | Dinero disponible | Registrar un ingreso y un gasto; volver al Dashboard | Muestra ingresos menos gastos; los recurrentes pendientes no cuentan | ✅ | Juan Carlos Santos / 2026-11-25 |
| T-17 | Ingreso recurrente | Programar y confirmar un ingreso recurrente vencido | Se crea un ingreso real y aumenta el dinero disponible | ✅ | «Usuario» (sin identificar) / 2026-11-26; Claude Code / 2026-11-26; Juan Carlos Santos (Android) / 2026-11-26 |
| T-18 | Crear ingreso | Registrar ingreso válido | Aparece en la lista y aumenta el dinero disponible | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-19 | Fecha futura | Intentar registrar y editar un ingreso y un gasto con fecha posterior a hoy | No permite guardar y muestra un mensaje indicando que la fecha no puede ser futura | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-20 | Editar / eliminar recurrente confirmado | Confirmar una ocurrencia recurrente; editar y después eliminar el movimiento confirmado | Permite editar y eliminar el movimiento real; conserva la programación y no altera el tipo ni el vínculo recurrente al editar | ✅ | Integrante 2 / 2026-11-28 (Android) |
| T-21 | Recuperar contraseña | Pedir el correo, abrir el enlace en el teléfono y guardar una contraseña nueva; abrir el mismo enlace otra vez | La app abre la pantalla, permite entrar con la contraseña nueva y avisa que el enlace usado ya no sirve | ✅ | Juan Carlos Santos (web) / 2026-11-29; Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-22 | Borrar programación confirmada | Confirmar una ocurrencia, eliminar la programación y luego editar y eliminar el movimiento conservado | La programación se borra; el movimiento se conserva y se puede editar y eliminar | ✅ | Juan Carlos Santos (teléfono) / 2026-11-29 |
| T-23 | Pendientes en presupuestos y reportes | Dejar un gasto recurrente pendiente y revisar presupuestos y reportes del mes | No cambia lo usado ni los totales hasta confirmarlo | ✅ | Juan Carlos Santos (teléfono) / 2026-11-29 |

### Ronda final en teléfono

El 2026-11-29 Juan Carlos Santos probó en su teléfono y reportó que todo funcionó. La ronda cubrió T-08 a T-15 y T-21 a T-23, además del mensaje en español al entrar con una contraseña incorrecta. T-17 no estaba como caso aparte; su última prueba en Android es del 2026-11-26.

Las notas con fecha de las secciones siguientes describen lo que faltaba en ese momento.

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

### APK de Android

Según el [PR #31](https://github.com/jcsantos-g/finanzas-app/pull/31), el Integrante 4 generó el APK con EAS, lo instaló en un Redmi 10 con Android 13 y las pruebas de ingresos, gastos, persistencia y reportes fueron satisfactorias. El PR no detalla qué casos de la tabla se ejecutaron, así que no cambia sus estados.

## Datos de ejemplo para validar reportes

Con una **cuenta nueva** (así los totales no se mezclan con otros datos), registrar a mano estos movimientos. «Mes actual» y «mes anterior» se entienden respecto del día de la prueba; en el mes actual no usar fechas posteriores a hoy.

| # | Tipo | Categoría | Monto | Mes |
|---|---|---|---|---|
| 1 | Ingreso | Salario | 1000.00 | actual |
| 2 | Ingreso | Regalos | 200.50 | actual |
| 3 | Gasto | Alimentación | 150.25 | actual |
| 4 | Gasto | Alimentación | 49.75 | actual |
| 5 | Gasto | Transporte | 80.10 | actual |
| 6 | Gasto | Vivienda | 300.00 | anterior |

Resultado esperado:

| Dónde | Ingresos | Gastos | Balance | Detalle |
|---|---|---|---|---|
| Reporte del mes actual | 1,200.50 | 280.10 | 920.40 | Alimentación 200.00, Transporte 80.10; 5 movimientos en el historial |
| Reporte del mes anterior | 0.00 | 300.00 | -300.00 | Vivienda 300.00; 1 movimiento en el historial |
| Dinero disponible | | | 620.40 | |

Para T-13: un presupuesto general de 500.00 en el mes actual debe mostrar 280.10 usado y 219.90 restante; uno de Alimentación de 180.00 debe mostrar 200.00 usado y 20.00 excedido.

## Comprobar en la base las categorías de presupuestos (`0005`)

En el SQL Editor de Supabase. La consulta intenta crear un presupuesto con una categoría de ingresos; `rollback` evita guardar nada.

```sql
begin;
insert into public.presupuestos (usuario_id, categoria_id, monto_limite, mes)
select usuario_id, id, 1, date '2000-01-01' from public.categorias where tipo = 'ingreso' limit 1;
rollback;
```

Resultado esperado: un error que nombra `presupuestos_categoria_de_gasto_fkey`. Si termina sin error, la regla no se está aplicando.

El 2026-11-29 Juan Carlos Santos la ejecutó y la base rechazó el registro con el error `23503`, que nombra `presupuestos_categoria_de_gasto_fkey`: la regla se está aplicando.

## Registro de errores

Errores anotados durante el desarrollo. «Corregido» no implica que ya se haya probado en teléfono: eso consta en los casos de arriba.

| # | Descripción | Módulo | Encontrado por | Estado |
|---|---|---|---|---|
| E-01 | La app mostraba "Unmatched Route" al arrancar | Base | Prueba en teléfono | Corregido |
| E-02 | El catálogo de componentes tenía botones sin respuesta y una carga permanente | Componentes | Prueba en teléfono | Corregido |
| E-03 | TypeScript rechazaba guardar datos porque los tipos de las filas se resolvían como `never` | Tipos | Integrante 2 | Corregido |
| E-04 | Recurrentes solo admitía gastos y ocultaba los errores de Supabase | Recurrentes | Revisión del Integrante 1 | Corregido |
| E-05 | No se podían editar ni eliminar movimientos recurrentes confirmados | Movimientos | Revisión del Integrante 1 | Corregido |
| E-06 | Se podían registrar movimientos reales con fecha futura | Movimientos | Revisión del Integrante 1 | Corregido |
| E-07 | Al editar un presupuesto no se guardaba el cambio de categoría | Presupuestos | Revisión del Integrante 1 | Corregido |
| E-08 | El nombre del mes salía como "Noviembre De 2026" | Reportes | Claude Code | Corregido |
| E-09 | La base aceptaba presupuestos con categorías de ingreso o ajenas | Base de datos | Auditoría | Corregido con `0005`; rechazo comprobado en la base |
| E-10 | No se podía borrar una programación con movimientos confirmados | Base de datos | Auditoría | Corregido con `0006`; probado en teléfono (T-22) |
| E-11 | La base permitía confirmar u omitir antes de la fecha y aceptaba fechas reales futuras | Base de datos | Auditoría | Corregido con `0006`; falta probar |
| E-12 | Los errores de acceso se mostraban en inglés | Acceso | Auditoría | Corregido; probado en teléfono |
| E-13 | La app podía quedarse cargando si fallaba la recuperación de la sesión | Acceso | Auditoría | Corregido; solo revisado en código |
| E-14 | El enlace de recuperación llevó a `localhost` al intentar probarlo con Expo Go | Acceso | Juan Carlos Santos | Resuelto; el enlace abre la app en el teléfono (T-21) |
