# Finanzas Personales

Aplicación móvil para administrar finanzas personales: registrar ingresos y gastos, programar movimientos recurrentes, planificar cuánto apartar de cada ingreso y consultar reportes.

**Stack:** React Native · Expo · TypeScript · Expo Router · Supabase (PostgreSQL, Auth, RLS)

## Inicio rápido

```bash
npm install
cp .env.example .env     # completar con la URL y la anon key de Supabase
npx expo start
```

Desde la terminal de Expo puedes abrir la app en un emulador de Android, un simulador de iOS o con [Expo Go](https://expo.dev/go) en tu teléfono.

Para crear una base nueva desde cero se ejecutan en el SQL Editor de Supabase, en orden, los archivos `0001`, `0003`, `0004`, `0005`, `0006`, `0007`, `0008` y `0009` de [`supabase/migrations/`](supabase/migrations/) (ver [docs/database.md](docs/database.md)).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Inicia el servidor de desarrollo |
| `npm run typecheck` | Verifica tipos de TypeScript |
| `npm run lint` | Revisa el estilo del código |
| `npm test` | Ejecuta las pruebas unitarias |
| `npm run check` | Ejecuta los tres anteriores (lo mismo que la CI) |

## Estructura

```
src/app/                 Rutas (Expo Router): (auth) sin sesión · (app) con sesión
src/components/ui/       Componentes compartidos
src/lib/                 Cliente Supabase, formatos, fechas, validaciones (+ pruebas)
src/types/               Tipos de la base de datos
src/features/<módulo>/   Lógica y pantallas de cada módulo
supabase/migrations/     Esquema SQL con RLS
docs/                    Documentación del proyecto
.github/                 Plantilla de PR y CI
```

## Documentación

| Documento | Contenido |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Reglas del proyecto y de negocio (también leídas por las herramientas de IA) |
| [AGENTS.md](AGENTS.md) | Reglas específicas de Expo para herramientas de IA |
| [docs/architecture.md](docs/architecture.md) | Capas, flujo de datos y decisiones técnicas |
| [docs/database.md](docs/database.md) | Modelo de datos, RLS y decisiones de diseño |
| [docs/funcionamiento.md](docs/funcionamiento.md) | Qué hace la app y con qué reglas |
| [docs/actualizaciones.md](docs/actualizaciones.md) | Publicar actualizaciones y generar la APK |
| [docs/components.md](docs/components.md) | Catálogo de componentes compartidos |
