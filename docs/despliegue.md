# Guía de despliegue y operación

Arquitectura: SPA React en Vercel + Supabase (PostgreSQL, Auth y RLS). El repositorio es un
monorepo pnpm con Turborepo.

## 1. Requisitos

- Node.js 22 o superior y pnpm 10.
- Cuenta de Supabase y cuenta de Vercel con acceso al repositorio.
- CLI de Supabase (`npm i -g supabase`) y Docker para pruebas locales (opcional).

## 2. Preparar Supabase

1. Crea un proyecto en <https://supabase.com/dashboard> (región `South America (São Paulo)`
   para menor latencia desde Perú).
2. Guarda la contraseña de la base de datos en un gestor de contraseñas.
3. Vincula el repositorio y aplica las migraciones:

   ```bash
   supabase link --project-ref <ref-del-proyecto>
   supabase db push
   ```

4. En **Authentication > Providers > Email** deshabilita **Enable sign up**.
5. En **Authentication > Users** crea el usuario administrador con correo y contraseña.
6. Copia la URL del proyecto y la clave `anon` desde **Project Settings > API**.

### Verificación de seguridad

Con la clave anónima, ninguna tabla debe devolver datos:

```bash
curl "<URL>/rest/v1/equipos?select=id" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>"
```

La respuesta debe ser `[]` o un error de permisos, nunca registros.

## 3. Desplegar en Vercel

1. Importa el repositorio en Vercel. No configures _Root Directory_: `vercel.json` ya define
   el build (`pnpm --filter @uti/web build`) y la salida (`apps/web/dist`).
2. Agrega las variables de entorno en **Production** y **Preview**:

   | Variable                 | Valor                     |
   | ------------------------ | ------------------------- |
   | `VITE_SUPABASE_URL`      | URL del proyecto Supabase |
   | `VITE_SUPABASE_ANON_KEY` | Clave anónima pública     |

3. Despliega. Cada rama genera una previsualización; `dev` es la rama de integración.
4. (Opcional) Configura el dominio institucional en **Settings > Domains**.
5. Agrega la URL de producción en Supabase **Authentication > URL Configuration**
   (Site URL y redirect URLs) para que funcione la recuperación de contraseña.

> La clave `anon` es pública por diseño. Nunca uses la `service_role` en el frontend.

## 4. Checklist después de desplegar

- [ ] Iniciar sesión con el usuario administrador.
- [ ] Crear un área y un equipo de prueba.
- [ ] Asociar un componente y comprobar el resumen del área.
- [ ] Exportar el inventario a Excel y PDF.
- [ ] Generar una etiqueta QR y abrirla desde el celular con sesión iniciada.
- [ ] Descargar la plantilla e importar un archivo de prueba.
- [ ] Verificar que la clave anónima no accede a datos (sección 2).
- [ ] Comprobar la recuperación de contraseña.

## 5. Respaldos

El plan gratuito de Supabase no incluye respaldos diarios. El repositorio incluye
`.github/workflows/respaldo.yml`, que ejecuta `pg_dump` cada lunes y conserva el archivo como
artefacto de GitHub durante 30 días.

Configura el secreto `SUPABASE_DB_URL` con la cadena de conexión del **Session pooler**
(Project Settings > Database > Connection string). También puedes ejecutar el workflow a mano
desde la pestaña **Actions**.

Para una copia local:

```bash
pg_dump "$SUPABASE_DB_URL" --no-owner --no-privileges -f respaldo.sql
```

## 6. Integración continua

`.github/workflows/ci.yml` ejecuta en cada push y pull request:

1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm build`
4. Pruebas end-to-end de humo con Playwright

Vercel solo despliega si el build pasa, pero el CI detecta problemas de tipos y lint antes.

## 7. Operación y límites

- **Proyecto pausado**: Supabase Free se pausa por inactividad. Para producción se recomienda
  el plan Pro o un monitoreo externo que haga una consulta periódica.
- **Límite de filas**: la API devuelve como máximo 1.000 filas por consulta; las exportaciones
  e importaciones ya paginan por lotes.
- **Bajas**: los equipos no se eliminan, pasan a estado `baja`; el inventario conserva la
  trazabilidad.
- **Usuarios**: se crean desde el panel de Supabase. Para agregar roles en el futuro se puede
  añadir una tabla `admins` y políticas por rol sin cambiar el esquema de inventario.

## 8. Rollback

1. Vercel permite volver a un despliegue anterior desde **Deployments > Promote**.
2. Las migraciones son aditivas; para revertir un cambio de esquema crea una nueva migración
   correctiva en lugar de editar las anteriores.
3. Restaura un respaldo solo si es imprescindible:

   ```bash
   psql "$SUPABASE_DB_URL" -f respaldo.sql
   ```

## 9. Costos estimados

| Servicio | Plan                    | Costo           |
| -------- | ----------------------- | --------------- |
| Vercel   | Hobby                   | US$ 0           |
| Supabase | Free (con limitaciones) | US$ 0           |
| Supabase | Pro (recomendado)       | ~US$ 25/mes     |
| Dominio  | Opcional                | según proveedor |

## 11. Pruebas locales con Supabase

Con Docker activo y el CLI instalado:

```bash
supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,realtime,storage-api
supabase db reset   # aplica migraciones y seed
```

Crea el usuario de prueba con la API de administración (las claves salen de `supabase status`):

```bash
curl -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: <SERVICE_ROLE_KEY>" \
  -H "Authorization: Bearer <SERVICE_ROLE_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@uti.local","password":"Inventario2026!","email_confirm":true}'
```

Luego ejecuta la suite completa (sin `E2E_REAL` las pruebas de integración se omiten):

```bash
# Windows PowerShell
$env:E2E_REAL="1"
$env:VITE_SUPABASE_URL="http://127.0.0.1:54321"
$env:VITE_SUPABASE_ANON_KEY="<ANON_KEY>"
pnpm test:e2e
```

La prueba cubre login, alta de área, alta de computadora con código automático, componente
asociado, panel de indicadores, búsqueda y una importación real de Excel.

## 12. Solución de problemas

| Síntoma             | Causa probable                            | Solución                                   |
| ------------------- | ----------------------------------------- | ------------------------------------------ |
| Pantalla en blanco  | Faltan variables `VITE_SUPABASE_*`        | Configúralas en Vercel y redeploy          |
| No aparecen datos   | RLS o sesión vencida                      | Inicia sesión nuevamente; revisa políticas |
| Error al importar   | Tipo o área inexistente, fechas inválidas | Corrige las filas indicadas                |
| PDF sin tildes      | Navegador desactualizado                  | Usa Chrome/Edge/Firefox actuales           |
| QR no abre la ficha | Sesión no iniciada en el celular          | Inicia sesión y vuelve a escanear          |
