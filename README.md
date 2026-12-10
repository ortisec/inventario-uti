# inventario-uti

Sistema de inventario de equipos tecnológicos de la Municipalidad Distrital de Pueblo Nuevo.

Monorepo con frontend React + TypeScript publicado en Vercel y backend Supabase
(PostgreSQL + Auth + Storage). Toda la seguridad de datos se aplica con Row Level Security.

## Funcionalidades

- Autenticación con Supabase Auth; registro público deshabilitado y sesión protegida por RLS.
- Inventario por áreas con indicadores agregados y alertas de equipos sin componentes.
- Equipos completos: componentes asociados, reasignables y con herencia automática del área.
- Importación desde Excel con validación por fila y carga transaccional.
- Exportación a Excel, CSV y PDF, más etiquetas QR imprimibles.
- Configuración de tipos de equipo y datos de la entidad.

## Estructura

```
apps/web          SPA React 19 + Vite + Tailwind CSS
packages/shared   Esquemas Zod, tipos y utilidades de dominio
packages/config   tsconfig base compartido
supabase          Migraciones SQL, semillas y configuración del proyecto
docs              Requerimientos, modelo de datos y manual de usuario
```

## Requisitos

- Node.js 22 o superior
- pnpm 10 (`npm i -g pnpm@10`)
- Proyecto Supabase (gratuito o Pro)

## Puesta en marcha

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # completar credenciales de Supabase
pnpm dev
```

Variables de entorno del frontend:

| Variable                 | Descripción                                           |
| ------------------------ | ----------------------------------------------------- |
| `VITE_SUPABASE_URL`      | URL del proyecto Supabase                             |
| `VITE_SUPABASE_ANON_KEY` | Clave anónima pública (la seguridad real está en RLS) |

## Base de datos

Las migraciones viven en `supabase/migrations` y se aplican con la CLI de Supabase:

```bash
supabase link --project-ref <ref>
supabase db push          # producción
supabase db reset         # local: recrea y ejecuta seed.sql
```

Después del primer despliegue:

1. Deshabilitar el registro público en Authentication > Providers > Email.
2. Crear el usuario administrador en Authentication > Users.
3. Verificar que las tablas respondan solo con sesión activa.

## Scripts

| Comando          | Descripción                                                      |
| ---------------- | ---------------------------------------------------------------- |
| `pnpm dev`       | Servidor de desarrollo                                           |
| `pnpm build`     | Build de producción                                              |
| `pnpm typecheck` | Verificación de tipos en todos los paquetes                      |
| `pnpm lint`      | ESLint                                                           |
| `pnpm format`    | Prettier                                                         |
| `pnpm test:e2e`  | Pruebas de humo con Playwright (requiere navegadores instalados) |

## Despliegue en Vercel

- Importa el repositorio **sin** configurar _Root Directory_: `vercel.json` define el build
  (`pnpm --filter @uti/web build`) y la carpeta de salida (`apps/web/dist`).
- Variables de entorno en Production y Preview:
  `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- Cada rama genera una previsualización; `dev` es la rama de integración.
- El detalle completo está en [docs/despliegue.md](docs/despliegue.md).

## Documentación

- [Requerimientos](docs/requerimientos.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Manual de usuario](docs/manual-usuario.md)
- [Despliegue y operación](docs/despliegue.md)
