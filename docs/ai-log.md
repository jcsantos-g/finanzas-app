# Registro de uso de IA

Objetivo del curso: evaluar la implementación de IA en el desarrollo. Cada integrante agrega una fila por cada uso relevante (no hace falta registrar consultas triviales).

**Calificación de utilidad**: 1 = inútil, 3 = útil con correcciones importantes, 5 = útil sin cambios.

* **Estimación retrospectiva** hecha con Claude Code el 2026-11-29, a pedido del Integrante 1, a partir de las tareas y correcciones anotadas. No son tiempos medidos ni la calificación individual de cada integrante. El tiempo ahorrado compara de forma aproximada con hacer la tarea sin IA. Las notas de pruebas pendientes en cada fila describen ese momento; el estado actual está en `testing.md`.

| Fecha | Integrante | Herramienta | Tarea | Qué se pidió (resumen del prompt) | Utilidad (1-5) | Qué hubo que corregir | Tiempo estimado ahorrado |
|---|---|---|---|---|---|---|---|
| 2026-11-24 | 1 | Claude Code | Estructura inicial | Crear proyecto Expo + Supabase, limpiar plantilla, esquema SQL con RLS, CI, pruebas y docs | 4 | Ajustar tipos de TS 6 (`types: ["jest"]`) y probar el SQL en Supabase real | ~1 día |
| 2026-11-25 | 1 | Claude Code | Componentes compartidos | MoneyInput, DatePickerField, CategoryPicker, ConfirmModal, ListItem, ProgressBar, estados, hook de categorías, playground y guía de incorporación | 3* | El catálogo necesitó rehacerse (ver "Correcciones") | ~4 h* |
| 2026-11-25 | 1 | Claude Code | Base de datos en español | Reescribir el SQL con nombres en español, comentarios explicativos y COMMENT ON; adaptar tipos, servicios, pruebas y docs | 4* | El SQL no pudo probarse durante la generación; lo ejecutó después el Integrante 1 | ~3 h* |
| 2026-11-25 | 1 | Claude Code | Íconos de categorías | Reemplazar emojis por claves + @expo/vector-icons: componentes Icon/CategoryIcon, catálogo, migración 0002 y docs | 4* | Sin correcciones registradas | ~1.5 h* |
| 2026-11-25 | 1 | Claude Code | Correcciones tras primera prueba | Corregir "Unmatched Route" y hacer intuitivo el catálogo de componentes (secciones, explicaciones, ejemplos interactivos) | 4* | El catálogo inicial tenía botones sin respuesta y una carga permanente sin explicación | ~1 h* |
| 2026-11-25 | 1 | Claude Code | Preparación del equipo y dinero disponible | Crear ramas e Issues; función SQL `dinero_disponible` y tarjeta en el Dashboard | 4* | La fusión a `main` la frenó el control de permisos de la herramienta y requirió autorización | ~2 h* |
| 2026-11-25 | 1 | Claude Code | Cierre de la base | Actualizar documentación, publicar la versión base en `main` y verificar un clon limpio | 4* | Sin correcciones registradas | ~1 h* |
| 2026-11-25 | 3 | Copilot | Módulo de gastos recurrentes | Implementar programación, administración y resolución atómica de ocurrencias de gastos recurrentes | 3* | La RPC requiere aplicarse y probarse en Supabase | ~4 h* |
| 2026-11-26 | 3 | Copilot | Ingresos recurrentes | Ampliar el módulo y la RPC atómica para manejar ingresos y gastos recurrentes | 3* | La RPC genérica `0004` está aplicada en Supabase; falta repetir las pruebas en teléfono o emulador | ~2 h* |
| 2026-11-25 | 2 | ChatGPT | Corrección de tipos de Supabase | Analizar errores de TypeScript en .insert() y .update() y proponer el cambio de cuatro declaraciones interface a type | 4* | Se corrigió un error inicial de sintaxis al convertir las declaraciones; posteriormente npm run typecheck finalizó sin errores | ~30 min* |
| 2026-11-25 | 1 | Claude Code | Revisión del PR de tipos de Supabase | Revisar el PR #20, reproducir el error y agregar el comentario que explica por qué las filas son `type` | 4* | Faltaba el comentario explicativo en `database.ts` | ~30 min* |
| 2026-11-25 | 1 | Claude Code | Completar movimientos recurrentes (PR #22) | Revisar el PR, agregar ingresos, generalizar la función SQL, mostrar los errores reales, recargar tras un fallo y separar la pantalla en componentes | 4* | La entrega inicial solo cubría gastos y ocultaba los errores de Supabase. Con `0004` aplicada, T-08 a T-12 pasaron en web (ejecutadas por la IA en el navegador); después el Integrante 1 las probó en un teléfono Android | ~4 h* |
| 2026-11-26 | 3 | Copilot | Resolver conflictos de movimientos recurrentes | Integrar las dos versiones del módulo y alinear código, migración y documentación para preparar la rama | 4* | Se conservaron los filtros de tipo y la implementación modular; `npm run check` pasó (22 pruebas) | ~1 h* |
| 2026-11-26 | 1 | Claude Code | Ajustes finales del PR #22 | Quitar la migración `0005` (repetía `0004`), recuperar comentarios y corregir la documentación | 4* | La rama traía dos migraciones que definían la misma función | ~30 min* |
| 2026-11-28 | 2 | ChatGPT | Módulo de ingresos y gastos | Implementar consulta, registro, edición y eliminación de movimientos manuales; integrar formularios, validaciones, categorías y protección de movimientos automáticos | 3* | Se revisó y corrigió la implementación; npm run check pasó y se probaron las operaciones principales manualmente en Android | ~5 h* |
| 2026-11-28 | 2 | ChatGPT | Correcciones del PR #25 | Trasladar la pantalla del formulario a la funcionalidad, corregir errores de Supabase, permitir editar y eliminar movimientos recurrentes confirmados, proteger sus relaciones y bloquear fechas futuras | 4* | npm run check pasó (22 pruebas); T-05, T-19 y T-20 verificadas manualmente en Android; pendiente revisión final del PR | ~2 h* |
| 2026-11-28 | 4 | GitHub Copilot | Desarrollo y validación de Reports | Implementar el servicio y hook de reportes mensuales, pantalla, gráfico de barras por categoría y pruebas unitarias | 5 | Se revisó el código generado; se ajustó el manejo de categorías no disponibles y se validaron tipos, lint, pruebas y visualización web | 6 horas |
| 2026-11-29 | 1 | Claude Code | Integrar el PR #26 (reportes) | Resolver los conflictos con `develop`, quitar la nota de sesión y dejar RF-08 y T-14 en progreso | 4* | Falta el historial de movimientos del período | ~1 h* |
| 2026-11-29 | 1 | Claude Code | Historial de reportes (RF-08) | Mostrar los movimientos del período elegido, agregar su prueba, corregir el nombre del mes y probar en web | 4* | El nombre del mes salía como "Noviembre De 2026". Falta probar en teléfono | ~2 h* |
| 2026-11-28 | 3 | Copilot | Módulo de presupuestos | Implementar presupuestos generales y por categoría por mes, cálculos de gastos reales, navegación mensual y operaciones de crear, editar y eliminar | 3* | Pendiente de pruebas automáticas y funcionales en dispositivo | ~4 h* |
| 2026-11-29 | 1 | Claude Code | Completar presupuestos (RF-07) | Revisar la base entregada, corregir fallos, dividir la pantalla, preparar la migración 0005 y probar en web | 4* | No se guardaba el cambio de categoría; se ocultaban errores de Supabase; riesgo de datos de otro mes, de "excedido $0.00" por decimales y de guardar un monto distinto al visible. Falta probar en teléfono | ~3 h* |
| 2026-11-29 | 1 | Claude Code | Recuperación de contraseña (RF-01) | Crear la pantalla para definir la contraseña nueva desde el enlace del correo, con aviso de enlace vencido | 4* | El Integrante 1 probó en web el cambio con un correo real; falta probar en teléfono | ~3 h* |
| 2026-11-29 | 1 | Claude Code | Auditoría y correcciones de base de datos | Actualizar la auditoría y corregir el borrado de programaciones, las fechas al confirmar, los tipos y los pasos de instalación | 4* | El Integrante 1 aplicó la migración 0006; falta probarla desde la app | ~3 h* |
| 2026-11-29 | 1 | Claude Code | Correcciones de código de la auditoría | Mensajes de acceso en español, manejo de sesión, pantallas fuera de las rutas, selector compartido, colores y pruebas de servicios | 4* | Falta probar en teléfono | ~3 h* |
| 2026-11-29 | 1 | Claude Code | Documentación de cierre | Actualizar trazabilidad, plan de pruebas, registro de errores, datos de ejemplo y guías | 4* | Sin correcciones registradas | ~2 h* |
| 2026-11-29 | 1 | Claude Code | Revisión de cierre | Revisar el estado del proyecto y el PR #31, corregir la contradicción sobre T-15 y resumir los resultados de las pruebas | 4* | La trazabilidad daba por probado el aislamiento entre usuarios cuando solo se había probado con categorías | ~1 h* |

## Lecciones aprendidas

Agrega aquí patrones que funcionaron o fallaron (prompts efectivos, errores recurrentes de la IA, cosas que no conviene delegarle).

- **Compilar no es lo mismo que funcionar.** Tipos, linter y pruebas pasaban, pero la app mostraba "Unmatched Route" al arrancar. Se encontró al probarla en el teléfono.
- **La IA conoce versiones anteriores de las herramientas.** TypeScript 6 dejó de cargar solo los tipos de Jest y hubo que declararlos. `AGENTS.md` pide consultar la documentación de la versión instalada.
- **Las decisiones de diseño son del equipo.** Los emojis como íconos y los nombres en inglés en la base se cambiaron tras revisarlos.
- **Una demostración sin explicación parece un error.** El primer catálogo tenía una carga permanente y botones sin respuesta.
- **La documentación también se revisa.** La trazabilidad daba por probado más de lo que decía el plan de pruebas.
- **Reglas escritas ayudan a la IA.** `CLAUDE.md` y `docs/components.md` dan el contexto para reutilizar componentes en lugar de duplicarlos.

## Reglas de uso de IA en el equipo

1. Toda sesión de IA parte de `CLAUDE.md` y `docs/components.md`.
2. Código generado por IA se **revisa y se prueba** antes del PR; quien hace el PR responde por él.
3. No pegar claves, tokens ni datos reales de usuarios en prompts.
4. Indicar en el PR si hubo uso significativo de IA.
