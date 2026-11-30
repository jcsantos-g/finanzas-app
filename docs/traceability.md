# Trazabilidad de requerimientos

Relaciona cada requerimiento del documento con el módulo que lo implementa y su estado.
**Actualizar esta tabla en cada PR que complete un requerimiento.**

Estados: ⬜ pendiente · 🟨 en progreso · ✅ terminado

| Requerimiento | Descripción | Responsable | Ubicación | Estado |
|---|---|---|---|---|
| RF-01 | Autenticación (registro, login, logout, recuperar contraseña) | Integrante 1 | `src/features/auth`, `src/app/(auth)`, `src/app/reset-password.tsx` | ✅ registro, acceso y cierre de sesión probados (T-01 a T-04); recuperación de contraseña probada en teléfono (T-21) |
| RF-02 | Gestión de ingresos | Integrante 2 | `src/features/transactions` | ✅ terminado; pruebas funcionales verificadas en Android |
| RF-03 | Gestión de gastos | Integrante 2 | `src/features/transactions` | ✅ terminado; pruebas funcionales verificadas en Android |
| RF-04 | Dashboard (menú de tarjetas + dinero disponible; decisión del equipo) | Integrante 1 | `src/features/dashboard` | ✅ |
| — | Componentes compartidos y categorías (base para RF-02/03/05/07) | Integrante 1 | `src/components/ui`, `src/features/categories` | ✅ (ver `docs/components.md`) |
| RF-05 | Movimientos recurrentes | Integrante 3 (completado con apoyo del Integrante 1) | `src/features/recurring`, `0004` y `0006` | ✅ probado en teléfono con `0006` (T-08 a T-12 y T-22) |
| RF-06 | Dinero disponible | Integrante 1 | `src/features/balance`, `0003_dinero_disponible.sql` | ✅ probado por el Integrante 1 (T-16) |
| RF-07 | Presupuestos | Integrante 3 (base) y completado por el Integrante 1 | `src/features/budgets` | ✅ probado en web y en teléfono (T-13) |
| RF-08 | Reportes básicos | Integrante 4 (historial completado por el Integrante 1) | `src/features/reports` | ✅ totales, categorías, gráfico e historial probados en teléfono (T-14) |
| RF-09 | Escaneo de tickets con IA (adicional) | Equipo | por definir | ⬜ no incluido en esta entrega (adicional) |

| Regla | Cómo se garantiza | Estado |
|---|---|---|
| RN-01 / RN-14 Aislamiento por usuario | RLS en `supabase/migrations/0001_init.sql` | ✅ probado con 2 cuentas (T-15) |
| RN-02 Monto > 0 | `validators.ts` + validación del servicio + check SQL | ✅ implementación y validación funcional verificadas en Android (T-05) |
| RN-03 Estructura única de movimientos | Tabla `movimientos` con `tipo` | ✅ |
| RN-05 / RN-11 Pendientes no afectan cálculos | Saldo, presupuestos y reportes calculan solo desde `movimientos` | ✅ probado en saldo, presupuestos y reportes (T-16 y T-23) |
| RN-09 / RN-10 Siguiente fecha | `lib/dates.ts` + pruebas | ✅ |
| Anti-duplicados de recurrentes | Índice único SQL | ✅ |

## Criterios de finalización del MVP (sección 13 del documento)

- [x] Registrarse e iniciar sesión
- [x] Registrar, editar, consultar y eliminar ingresos y gastos
- [x] Dinero disponible correcto
- [x] Programar, confirmar y omitir recurrentes
- [x] Pendientes no afectan cálculos
- [x] Presupuestos y su consumo
- [x] Reportes por mes
- [x] Datos aislados entre usuarios
- [x] Funciona en un dispositivo móvil (versión final)
