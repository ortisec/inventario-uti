# Modelo de datos — v1

Motor: PostgreSQL 15 (Supabase). Migración: `supabase/migrations/20261210120000_init.sql`.

## Diagrama

```
areas 1 ──── * equipos * ──── 1 tipos_equipo
                  │
                  └── equipo_padre_id (auto-referencia, máximo 1 nivel)

configuracion (fila única: datos de la entidad y prefijo de códigos)
```

## Tablas

### `areas`

| Columna                    | Tipo              | Reglas                                                            |
| -------------------------- | ----------------- | ----------------------------------------------------------------- |
| `id`                       | `bigint identity` | PK                                                                |
| `nombre`                   | `text`            | obligatorio, mínimo 2 caracteres, único sin distinguir mayúsculas |
| `piso_ubicacion`           | `text`            | opcional                                                          |
| `responsable`              | `text`            | opcional                                                          |
| `activo`                   | `boolean`         | por defecto `true`; desactivar en lugar de borrar                 |
| `created_at`, `updated_at` | `timestamptz`     | `updated_at` por trigger                                          |

### `tipos_equipo`

| Columna          | Tipo              | Reglas                                   |
| ---------------- | ----------------- | ---------------------------------------- |
| `id`             | `bigint identity` | PK                                       |
| `nombre`         | `text`            | único                                    |
| `es_componente`  | `boolean`         | puede asociarse a un equipo principal    |
| `es_computadora` | `boolean`         | cuenta como PC/laptop en los indicadores |
| `orden`          | `smallint`        | orden de presentación                    |
| `activo`         | `boolean`         | oculta el tipo en formularios            |

Restricción: un tipo no puede ser computadora y componente a la vez.

### `equipos`

| Grupo          | Columnas                                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Identificación | `id`, `codigo_patrimonial` (único, normalizado a mayúsculas), `tipo_id`, `marca`, `modelo`, `serie`                         |
| Ubicación      | `area_id`, `equipo_padre_id`, `usuario_asignado`                                                                            |
| Estado         | `estado` (`operativo`, `mantenimiento`, `observado`, `almacen`, `baja`), `condicion` (`bueno`, `regular`, `malo`), `activo` |
| Adquisición    | `fecha_adquisicion`, `proveedor`, `costo numeric(12,2)`, `garantia_hasta`                                                   |
| Extras         | `observaciones`, `foto_path`                                                                                                |
| Auditoría      | `created_by` (FK a `auth.users`), `created_at`, `updated_at`                                                                |

`search_texto` es una columna generada (código + marca + modelo + serie + usuario) que
alimenta un índice GIN con `pg_trgm` para búsquedas `ILIKE '%texto%'`.

## Reglas de negocio implementadas en la base

| Regla                                                                         | Implementación                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Código patrimonial único y normalizado                                        | Trigger `a_trg_equipos_normalizar` + `unique (codigo_patrimonial)` |
| Nombres de área únicos sin distinguir mayúsculas                              | Índice único `areas_nombre_lower_key`                              |
| Un equipo no puede ser su propio padre                                        | `equipos_no_autopadre`                                             |
| Jerarquía de un solo nivel                                                    | Trigger `validar_equipo_padre`                                     |
| Un equipo con componentes no puede ser componente                             | Trigger `validar_equipo_padre`                                     |
| Un componente hereda el área del padre                                        | Trigger `validar_equipo_padre`                                     |
| Al mover el equipo principal, sus componentes lo siguen                       | Trigger `propagar_area_componentes`                                |
| Al dar de baja el principal, los componentes pasan a almacén y quedan sueltos | Trigger `liberar_componentes_al_baja`                              |
| Garantía no anterior a la compra                                              | `equipos_garantia_coherente`                                       |
| Costo no negativo                                                             | `equipos_costo_positivo`                                           |

## Vistas

Ambas usan `security_invoker = true` para que las políticas RLS del usuario se apliquen
también al consultarlas (sin esto, la vista se ejecutaría con permisos del dueño).

- `v_areas_resumen`: una fila por área con `total_equipos`, `computadoras`, `componentes`,
  conteos por estado y `principales_sin_componentes`.
- `v_inventario`: equipos aplanados con `tipo_nombre`, `es_componente`, `area_nombre` y
  `padre_codigo`; es la fuente de listados, filtros y exportaciones.

## Índices

| Índice                                                                                                | Motivo                                                                      |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `equipos_tipo_id_idx`, `equipos_area_id_idx`, `equipos_equipo_padre_id_idx`, `equipos_created_by_idx` | Postgres no indexa claves foráneas: necesario para JOIN, filtros y borrados |
| `equipos_codigo_patrimonial_key` (único)                                                              | Evita duplicados en importaciones                                           |
| `equipos_activos_estado_idx` (parcial `where activo`)                                                 | El inventario siempre consulta activos                                      |
| `equipos_search_texto_trgm_idx` (GIN)                                                                 | Búsqueda por texto sin escaneo secuencial                                   |
| `equipos_serie_idx` (parcial)                                                                         | Búsqueda por serie cuando existe                                            |
| `areas_nombre_lower_key` (único)                                                                      | Unicidad insensible a mayúsculas                                            |

## Seguridad (RLS)

- RLS activo en `areas`, `tipos_equipo`, `equipos` y `configuracion`.
- Política única `for all to authenticated` con `(select auth.uid()) is not null`:
  la subconsulta se evalúa una vez por consulta, no por fila.
- `anon` no tiene privilegios sobre tablas, secuencias ni vistas.
- `authenticated` recibe `select/insert/update/delete` y `select` en las vistas.
- El registro público de usuarios está deshabilitado; las cuentas se crean desde Supabase.

## Verificación

Las migraciones y las reglas se probaron sobre un PostgreSQL 15 limpio con stubs de
`auth.users` y los roles `anon`/`authenticated`. Casos cubiertos: herencia y propagación de
área, bloqueo de jerarquías de dos niveles, baja con liberación de componentes, acceso
anónimo denegado y RLS aplicado a las vistas.

## Tipos TypeScript

Los tipos de `packages/shared/src/types.ts` replican estas tablas y vistas. Al cambiar el
esquema hay que regenerarlos:

```bash
supabase gen types typescript --project-id <ref> --schema public > apps/web/src/lib/database.types.ts
```
