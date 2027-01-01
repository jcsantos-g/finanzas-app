# CLAUDE.md — Reglas del proyecto (léelo antes de generar código)

> Además de este archivo, lee `AGENTS.md` (reglas específicas de Expo: usar `npx expo install`, consultar docs versionadas, etc.).

App móvil de finanzas personales. React Native + Expo + TypeScript + Expo Router + Supabase (PostgreSQL, Auth, RLS).
Proyecto personal.

**El funcionamiento aprobado está en `docs/funcionamiento.md`, con reglas numeradas.** Si algo lo contradice, manda ese documento. Se construye por pasos (sección 12): los cinco ya están. No agregar nada de la sección 13 sin que el usuario lo pida.

El repositorio es público: no escribir datos financieros reales en código, pruebas ni documentos.

## Estructura de carpetas

```
src/app/                # Rutas de Expo Router (pantallas delgadas, sin lógica); grupos (auth) y (app), con las pestañas en (app)/(tabs)
src/
  components/ui/        # Componentes compartidos
  hooks/                # useTheme, useFocusLoad (carga al mostrar la pantalla)
  lib/                  # supabase.ts, formatters.ts, dates.ts, validators.ts, errors.ts
  types/                # Tipos de la base de datos
  features/
    accounts/           # Cuentas y traspasos
    plan/               # Ingresos fijos, pagos, dinero para vivir, ahorro y Mi plan (allocation.ts = reparto, cards.ts = tarjetas)
    alerts/             # Avisos programados en el teléfono (alerts.ts = cuáles y cuándo)
    settings/           # Moneda y cierre de periodos al abrir la app (AppDataProvider)
    transactions/       # Movimientos: lista única (movement-list.ts) y formulario del botón "+"
    home/               # Inicio: total en cuentas, primeros pasos, por confirmar, resumen del plan y pagos
    updates/            # Actualizaciones automáticas (docs/actualizaciones.md)
    categories/  auth/  reports/
docs/                   # Documentación
supabase/migrations/    # Esquema SQL
```

## Reglas obligatorias

1. **Reutiliza antes de crear.** Antes de escribir un botón, input, tarjeta, selector, modal o estado vacío, revisa `docs/components.md` y `src/components/ui/`. Nunca crees un duplicado dentro de una feature.
2. Si hace falta un componente genérico que no existe, créalo en `src/components/ui/` y agrégalo a `docs/components.md`.
3. Los cambios de base de datos van en una **migración nueva**; no edites una ya aplicada.
4. **Acceso a datos solo en `features/<x>/service.ts`** usando el cliente de `src/lib/supabase.ts`. Las pantallas y componentes nunca llaman a Supabase directamente.
5. **TypeScript estricto**: sin `any`, sin `@ts-ignore`. Usa los tipos de `src/types/`.
6. **Formato siempre vía utilidades**: montos con `formatCurrency`, fechas con `formatDate`, meses con `formatMonth`. No formatees a mano.
7. **Nunca** pongas claves o secretos en el código. Variables `EXPO_PUBLIC_*` solo para la URL y la anon key de Supabase. Las credenciales de IA van solo en Edge Functions.
8. No agregues dependencias nuevas sin consultarlo.
9. Textos de interfaz en español. La **base de datos y sus tipos** (`src/types/database.ts`) usan nombres en español (`movimientos`, `monto`, `tipo = 'gasto'`); funciones, hooks y componentes del código se nombran en inglés.
10. **Colores solo desde el tema**: `useTheme()` o `themeColor` en `ThemedText`. Nunca un color escrito en una pantalla: debe verse bien en claro y oscuro.
11. No dejes `console.log` ni código comentado en los PR.

## Modelo de datos (resumen)

Tablas (en español), todas con `usuario_id` y RLS: `categorias`, `cuentas`, `traspasos`, `movimientos`, `movimientos_recurrentes`, `para_vivir`, `cierres_vivir`, `ahorros`, `preferencias`. `presupuestos` ya no se usa. Detalle en `docs/database.md`.
- `movimientos_recurrentes` guarda los ingresos fijos (`tipo = 'ingreso'`) y los pagos (`tipo = 'gasto'`).
- `frecuencia = 'quincenal'` significa cada 14 días. Los días fijos (15 y 30) son `mensual` con `dias_mes`.
- Saldos, totales, lo que falta de una deuda y porcentajes **se calculan**, no se guardan.

## Reglas de negocio que el código debe respetar

- Todo monto > 0 (validar en formulario y con `CHECK` en la base).
- **Dinero disponible** = saldo de cuentas diarias y efectivo (función `dinero_disponible`). El ahorro y las tarjetas no cuentan.
- Un traspaso entre cuentas propias no es ingreso ni gasto. Pagar una tarjeta es un traspaso: el gasto se cuenta el día de la compra.
- Lo programado no afecta saldos ni reportes hasta registrarse en `movimientos`.
- Ningún ingreso fijo ni pago se registra sin que el usuario lo confirme (I-02, P-03). La app ya no usa `registrar_automaticos`.
- Registrar u omitir una fecha se hace solo con `resolver_programacion`: avanza la fecha y evita duplicados en una transacción.
- El reparto de Mi plan se calcula en `features/plan/allocation.ts` (en centavos) y no se guarda. Solo se guardan los ajustes del usuario.
- La siguiente fecha se calcula **solo en la base** (`siguiente_fecha`), desde la fecha programada y no desde hoy. Si el día no existe en el mes, usa el último.
- El aislamiento por usuario lo garantiza RLS, no solo los filtros del cliente.
- Nada extraído por IA se guarda sin confirmación del usuario. La foto de un ticket nunca se almacena.

## Actualizaciones

- Si un cambio toca algo nativo (librería nativa, SDK, permisos, `plugins`), sube `version` y `android.versionCode` en `app.json` y genera una APK. Lo demás se publica con `npm run publicar` (ver `docs/actualizaciones.md`).

## Git

- Ramas: `main` (estable) ← `develop` (integración) ← `feature/<modulo>`.
- Nadie hace commits directos a `main` ni `develop`. Todo por Pull Request.
- Commits en español o inglés, pero descriptivos y en un solo estilo: `feat(transactions): formulario de gasto`.
- PR pequeños y con la plantilla de `.github/pull_request_template.md`.

## Antes de dar por terminado un cambio

- [ ] `npm run check` sin errores (tipos + linter + pruebas)
- [ ] Probado en dispositivo o emulador
- [ ] Usa componentes de `components/ui`
