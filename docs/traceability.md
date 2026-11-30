# Trazabilidad de requerimientos

Relaciona cada requerimiento del documento con el módulo que lo implementa y su estado.
**Actualizar esta tabla en cada PR que complete un requerimiento.**

Estados: ⬜ pendiente · 🟨 en progreso · ✅ terminado

| Requerimiento | Descripción | Responsable | Ubicación | Estado |
|---|---|---|---|---|
| RF-01 | Autenticación (registro, login, logout, recuperar contraseña) | Integrante 1 | `src/features/auth`, `src/app/(auth)`, `src/app/reset-password.tsx` | 🟨 pantalla de contraseña nueva implementada; el cambio con correo real funciona en web; la dirección de la app ya está permitida en Supabase; falta probar que el enlace abra la app (T-21) |
| RF-02 | Gestión de ingresos | Integrante 2 | `src/features/transactions` | ✅ terminado; pruebas funcionales verificadas en Android |
| RF-03 | Gestión de gastos | Integrante 2 | `src/features/transactions` | ✅ terminado; pruebas funcionales verificadas en Android |
| RF-04 | Dashboard (menú de tarjetas + dinero disponible; decisión del equipo) | Integrante 1 | `src/features/dashboard` | ✅ |
| — | Componentes compartidos y categorías (base para RF-02/03/05/07) | Integrante 1 | `src/components/ui`, `src/features/categories` | ✅ (ver `docs/components.md`) |
| RF-05 | Movimientos recurrentes | Integrante 3 (completado con apoyo del Integrante 1) | `src/features/recurring`, `0004` y `0006` | 🟨 T-08 a T-12 y T-17 probados en web y en Android antes de `0006` y de las últimas correcciones; falta repetirlos y probar T-22 |
| RF-06 | Dinero disponible | Integrante 1 | `src/features/balance`, `0003_dinero_disponible.sql` | ✅ probado por el Integrante 1 (T-16) |
| RF-07 | Presupuestos | Integrante 3 (base) y completado por el Integrante 1 | `src/features/budgets` | 🟨 implementado y probado en web; falta probar en teléfono |
| RF-08 | Reportes básicos | Integrante 4 (historial completado por el Integrante 1) | `src/features/reports` | 🟨 totales, categorías, gráfico e historial implementados y probados en web; falta probar la versión completa en teléfono |
| RF-09 | Escaneo de tickets con IA (adicional) | Equipo | por definir | ⬜ |

| Regla | Cómo se garantiza | Estado |
|---|---|---|
| RN-01 / RN-14 Aislamiento por usuario | RLS en `supabase/migrations/0001_init.sql` | 🟨 RLS implementado; probado con 2 cuentas en categorías; falta el resto (T-15) |
| RN-02 Monto > 0 | `validators.ts` + validación del servicio + check SQL | ✅ implementación y validación funcional verificadas en Android (T-05) |
| RN-03 Estructura única de movimientos | Tabla `movimientos` con `tipo` | ✅ |
| RN-05 / RN-11 Pendientes no afectan cálculos | Saldo, presupuestos y reportes calculan solo desde `movimientos` | 🟨 saldo probado (T-16); en presupuestos y reportes consta en el código, falta la prueba funcional (T-23) |
| RN-09 / RN-10 Siguiente fecha | `lib/dates.ts` + pruebas | ✅ |
| Anti-duplicados de recurrentes | Índice único SQL | ✅ |

## Criterios de finalización del MVP (sección 13 del documento)

- [x] Registrarse e iniciar sesión
- [x] Registrar, editar, consultar y eliminar ingresos y gastos
- [x] Dinero disponible correcto (con datos de prueba; repetir al terminar ingresos y gastos)
- [x] Programar, confirmar y omitir recurrentes
- [ ] Pendientes no afectan cálculos
- [ ] Presupuestos y su consumo
- [ ] Reportes por mes
- [ ] Datos aislados entre usuarios (probado en categorías; falta en movimientos, presupuestos y recurrentes)
- [ ] Funciona en un dispositivo móvil (versión final)
