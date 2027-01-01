# Arquitectura

## Visión general

```mermaid
flowchart LR
  subgraph Movil["App móvil (Expo + React Native)"]
    R["src/app<br/>Pantallas (rutas)"] --> F["src/features/*<br/>Lógica del módulo"]
    F --> S["service.ts<br/>Acceso a datos"]
    F --> U["src/components/ui<br/>Componentes compartidos"]
    S --> L["src/lib/supabase.ts<br/>Cliente único"]
  end
  L -->|HTTPS + JWT| SB[("Supabase<br/>Auth + PostgreSQL + RLS")]
```

**Idea clave:** las pantallas no conocen a Supabase. Solo llaman a funciones de un `service.ts`.
Si mañana cambia la base de datos, solo se modifican los servicios.

## Capas y responsabilidades

| Capa | Carpeta | Qué contiene | Qué NO debe contener |
|---|---|---|---|
| Rutas | `src/app/` | Una pantalla = un archivo. Delgadas. | Lógica de negocio, consultas |
| Módulos | `src/features/<x>/` | Pantallas, hooks y servicio del módulo | Componentes genéricos |
| UI compartida | `src/components/ui/` | Botones, campos, tarjetas (catálogo en `docs/components.md`) | Conocimiento de finanzas ni llamadas a Supabase |
| Utilidades | `src/lib/` | Formatos, fechas, validaciones, cliente Supabase | Pantallas |
| Tipos | `src/types/` | Tipos de la base de datos | Lógica |

## Navegación y protección de rutas

`src/app/_layout.tsx` consulta la sesión (`AuthProvider`) y usa `Stack.Protected`:

- **Sin sesión** → está disponible el grupo `(auth)`: login, registro, recuperar contraseña.
- **Con sesión** → está disponible el grupo `(app)`: pestañas (Inicio, Mi plan, Movimientos, Cuentas y el botón "+") y formularios.
- `reset-password` está disponible con o sin sesión, porque el enlace de recuperación abre una sesión temporal.

Los paréntesis `(auth)` y `(app)` son *grupos de rutas*: organizan archivos sin aparecer en la URL.

## Flujo de un dato (ejemplo: listar gastos)

1. `src/app/(app)/(tabs)/transactions.tsx` renderiza la pantalla del módulo.
2. La pantalla llama a `listTransactions({ tipo: 'gasto' })` de `features/transactions/service.ts`.
3. El servicio usa el cliente de `src/lib/supabase.ts` y consulta la tabla `movimientos`.
4. Supabase aplica **RLS**: solo devuelve filas del usuario autenticado.
5. La pantalla muestra montos con `formatCurrency` y fechas con `formatDate`.

## Reglas de negocio con código compartido

| Regla | Dónde vive |
|---|---|
| RN-02 monto > 0 | `lib/validators.ts` (formulario) + `check` en SQL |
| R-01 a R-09 y sección 8: reparto automático | `src/features/plan/allocation.ts` |
| R-11: resumen del mes | `src/features/plan/month.ts` |
| T-01 a T-08: tarjetas | `src/features/plan/cards.ts` |
| A-01 a A-04: avisos | `src/features/alerts/alerts.ts` |
| V-02 cierre de un periodo | función SQL `cerrar_vivir` (0008) |
| RN-09 / RN-10 siguiente fecha recurrente | función SQL `siguiente_fecha` (0007) |
| Anti-duplicados al confirmar | Índice único en SQL |
| Registrar u omitir en una sola operación | Función `resolver_programacion` (`0007`) |
| Dinero disponible | Función `dinero_disponible` (`0007`) |
| RN-14 aislamiento entre usuarios | RLS en SQL |

## Pruebas

- `npm test` ejecuta las pruebas unitarias (Jest) de las carpetas `__tests__`: utilidades, cálculos y servicios.
- `npm run check` ejecuta tipos + linter + pruebas, igual que la integración continua.
- Las pantallas se prueban a mano en el teléfono antes de dar un cambio por terminado.

## Decisiones técnicas

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Expo Router | React Navigation manual | Rutas por archivos, menos configuración, protección de rutas integrada |
| Avisos locales (`expo-notifications`) | Notificaciones enviadas por un servidor | Los datos no salen del teléfono y no hace falta otro servicio |
| Supabase | Backend propio | Auth + base + RLS listos; el proyecto se centra en la app |
| Servicios por módulo | Consultas dentro de pantallas | Un solo lugar para cambiar datos |
| Fechas como texto `YYYY-MM-DD` | Objetos `Date` | Evita errores de zona horaria en fechas sin hora |
| `numeric` en SQL | `float` | Sin errores de redondeo con dinero |
