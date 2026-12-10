-- =============================================================================
-- Inventario UTI — Esquema inicial (v1)
-- Municipalidad Distrital de Pueblo Nuevo
--
-- Convenciones:
--   * Identificadores en snake_case y sin comillas (minúsculas).
--   * PK secuenciales con GENERATED ALWAYS AS IDENTITY.
--   * Timestamps con zona horaria (timestamptz).
--   * Índices explícitos en todas las claves foráneas.
--   * RLS activo con acceso exclusivo para el rol authenticated.
-- =============================================================================

-- Búsqueda por texto (código, marca, modelo, serie) sin escaneos secuenciales.
create extension if not exists pg_trgm with schema extensions;

-- -----------------------------------------------------------------------------
-- Tipos enumerados
-- -----------------------------------------------------------------------------
create type public.equipo_estado as enum (
  'operativo',
  'mantenimiento',
  'observado',
  'almacen',
  'baja'
);

create type public.equipo_condicion as enum ('bueno', 'regular', 'malo');

-- -----------------------------------------------------------------------------
-- Funciones de apoyo
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Actualiza updated_at en cada escritura. Se usa en todas las tablas editables.';

-- -----------------------------------------------------------------------------
-- Áreas municipales
-- -----------------------------------------------------------------------------
create table public.areas (
  id bigint generated always as identity primary key,
  nombre text not null,
  piso_ubicacion text,
  responsable text,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint areas_nombre_no_vacio check (length(btrim(nombre)) >= 2)
);

-- Unicidad insensible a mayúsculas sin duplicar la columna.
create unique index areas_nombre_lower_key on public.areas (lower(btrim(nombre)));

comment on table public.areas is 'Áreas organizacionales de la municipalidad.';

create trigger trg_areas_updated_at
before update on public.areas
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Catálogo de tipos de equipo
-- -----------------------------------------------------------------------------
create table public.tipos_equipo (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  es_componente boolean not null default false,
  es_computadora boolean not null default false,
  orden smallint not null default 0,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  constraint tipos_equipo_nombre_no_vacio check (length(btrim(nombre)) >= 2),
  constraint tipos_equipo_computadora_no_componente check (not (es_computadora and es_componente))
);

comment on table public.tipos_equipo is
  'Catálogo editable de tipos. es_componente indica que puede asociarse a un equipo principal.';

-- -----------------------------------------------------------------------------
-- Equipos
-- -----------------------------------------------------------------------------
create table public.equipos (
  id bigint generated always as identity primary key,
  codigo_patrimonial text,
  tipo_id bigint not null references public.tipos_equipo (id) on delete restrict,
  marca text,
  modelo text,
  serie text,
  area_id bigint references public.areas (id) on delete set null,
  equipo_padre_id bigint references public.equipos (id) on delete set null,
  estado public.equipo_estado not null default 'operativo',
  condicion public.equipo_condicion not null default 'bueno',
  usuario_asignado text,
  fecha_adquisicion date,
  proveedor text,
  costo numeric(12, 2),
  garantia_hasta date,
  observaciones text,
  foto_path text,
  activo boolean not null default true,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- El código se normaliza a mayúsculas en un trigger; los vacíos pasan a NULL
  -- para que los componentes sin código no compitan por la restricción única.
  constraint equipos_codigo_patrimonial_key unique (codigo_patrimonial),
  constraint equipos_no_autopadre check (equipo_padre_id is null or equipo_padre_id <> id),
  constraint equipos_costo_positivo check (costo is null or costo >= 0),
  constraint equipos_garantia_coherente check (
    garantia_hasta is null
    or fecha_adquisicion is null
    or garantia_hasta >= fecha_adquisicion
  ),

  -- Texto normalizado para búsqueda con índice GIN (pg_trgm).
  search_texto text generated always as (
    lower(
      coalesce(codigo_patrimonial, '') || ' ' ||
      coalesce(marca, '') || ' ' ||
      coalesce(modelo, '') || ' ' ||
      coalesce(serie, '') || ' ' ||
      coalesce(usuario_asignado, '')
    )
  ) stored
);

comment on table public.equipos is
  'Inventario de equipos. equipo_padre_id arma equipos completos con un solo nivel de componentes.';
comment on column public.equipos.activo is 'Baja lógica del registro; el estado "baja" es la baja operativa.';

-- Todas las claves foráneas indexadas.
create index equipos_tipo_id_idx on public.equipos (tipo_id);
create index equipos_area_id_idx on public.equipos (area_id);
create index equipos_equipo_padre_id_idx on public.equipos (equipo_padre_id);
create index equipos_created_by_idx on public.equipos (created_by);

-- Índice parcial: el inventario siempre filtra registros activos.
create index equipos_activos_estado_idx on public.equipos (estado) where activo;

-- Búsqueda por texto libre (ILIKE '%...%') apoyada en trigramas.
create index equipos_search_texto_trgm_idx
  on public.equipos using gin (search_texto extensions.gin_trgm_ops);

create index equipos_serie_idx on public.equipos (lower(serie)) where serie is not null;

-- -----------------------------------------------------------------------------
-- Normalización y reglas de negocio
-- -----------------------------------------------------------------------------
create or replace function public.normalizar_equipo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.codigo_patrimonial := nullif(upper(btrim(new.codigo_patrimonial)), '');
  new.marca := nullif(btrim(new.marca), '');
  new.modelo := nullif(btrim(new.modelo), '');
  new.serie := nullif(upper(btrim(new.serie)), '');
  new.proveedor := nullif(btrim(new.proveedor), '');
  new.usuario_asignado := nullif(btrim(new.usuario_asignado), '');
  new.observaciones := nullif(btrim(new.observaciones), '');
  return new;
end;
$$;

create or replace function public.validar_equipo_padre()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_padre public.equipos%rowtype;
begin
  if new.equipo_padre_id is null then
    return new;
  end if;

  select * into v_padre from public.equipos where id = new.equipo_padre_id;

  if not found then
    raise exception 'El equipo principal % no existe', new.equipo_padre_id
      using errcode = '23503';
  end if;

  -- Un solo nivel de jerarquía: el padre no puede ser a su vez componente.
  if v_padre.equipo_padre_id is not null then
    raise exception 'Un componente no puede contener otros componentes'
      using errcode = '23514';
  end if;

  if v_padre.estado = 'baja' or not v_padre.activo then
    raise exception 'No se puede asociar un componente a un equipo dado de baja'
      using errcode = '23514';
  end if;

  -- Un equipo que ya tiene componentes no puede convertirse en componente.
  if exists (
    select 1 from public.equipos hijo
    where hijo.equipo_padre_id = new.id and hijo.activo
  ) then
    raise exception 'Un equipo con componentes no puede convertirse en componente'
      using errcode = '23514';
  end if;

  -- El componente hereda el área del equipo principal.
  new.area_id := v_padre.area_id;
  return new;
end;
$$;

create or replace function public.propagar_area_componentes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.equipo_padre_id is null
     and old.equipo_padre_id is null
     and new.area_id is distinct from old.area_id then
    update public.equipos
       set area_id = new.area_id
     where equipo_padre_id = new.id;
  end if;
  return null;
end;
$$;

create or replace function public.liberar_componentes_al_baja()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.estado = 'baja'
     and old.estado is distinct from 'baja'
     and new.equipo_padre_id is null then
    update public.equipos
       set equipo_padre_id = null,
           estado = 'almacen'
     where equipo_padre_id = new.id
       and activo;
  end if;
  return null;
end;
$$;

-- El orden de los triggers BEFORE sigue el nombre: normalizar -> validar.
create trigger a_trg_equipos_normalizar
before insert or update on public.equipos
for each row execute function public.normalizar_equipo();

create trigger b_trg_equipos_validar_padre
before insert or update on public.equipos
for each row execute function public.validar_equipo_padre();

create trigger z_trg_equipos_updated_at
before update on public.equipos
for each row execute function public.set_updated_at();

create trigger trg_equipos_propagar_area
after update of area_id on public.equipos
for each row execute function public.propagar_area_componentes();

create trigger trg_equipos_liberar_componentes
after update of estado on public.equipos
for each row execute function public.liberar_componentes_al_baja();

-- -----------------------------------------------------------------------------
-- Configuración de la entidad (fila única)
-- -----------------------------------------------------------------------------
create table public.configuracion (
  id smallint primary key default 1,
  entidad_nombre text not null default 'Municipalidad Distrital de Pueblo Nuevo',
  entidad_siglas text,
  prefijo_codigo text not null default 'MD-PN',
  logo_url text,
  updated_at timestamptz not null default now(),
  constraint configuracion_fila_unica check (id = 1),
  constraint configuracion_prefijo_formato check (prefijo_codigo ~ '^[A-Za-z0-9-]{2,12}$')
);

insert into public.configuracion (id) values (1) on conflict (id) do nothing;

create trigger trg_configuracion_updated_at
before update on public.configuracion
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Vistas de consulta
-- security_invoker = true fuerza a que se apliquen las políticas RLS del
-- usuario que consulta (sin esto, la vista se ejecuta con permisos del dueño).
-- -----------------------------------------------------------------------------
create or replace view public.v_areas_resumen
with (security_invoker = true)
as
select
  a.id,
  a.nombre,
  a.piso_ubicacion,
  a.responsable,
  a.activo,
  a.created_at,
  a.updated_at,
  count(e.id) filter (where e.activo) as total_equipos,
  count(e.id) filter (where e.activo and t.es_computadora) as computadoras,
  count(e.id) filter (where e.activo and t.es_componente) as componentes,
  count(e.id) filter (where e.activo and e.estado = 'operativo') as operativos,
  count(e.id) filter (where e.activo and e.estado = 'mantenimiento') as en_mantenimiento,
  count(e.id) filter (where e.activo and e.estado = 'observado') as observados,
  count(e.id) filter (where e.activo and e.estado = 'almacen') as en_almacen,
  count(e.id) filter (where e.activo and e.estado = 'baja') as bajas,
  count(e.id) filter (
    where e.activo
      and not t.es_componente
      and not exists (
        select 1 from public.equipos hijo
        where hijo.equipo_padre_id = e.id and hijo.activo
      )
  ) as principales_sin_componentes
from public.areas a
left join public.equipos e on e.area_id = a.id
left join public.tipos_equipo t on t.id = e.tipo_id
group by a.id;

comment on view public.v_areas_resumen is
  'Indicadores por área para el panel y para la lista de áreas.';

create or replace view public.v_inventario
with (security_invoker = true)
as
select
  e.id,
  e.codigo_patrimonial,
  e.tipo_id,
  t.nombre as tipo_nombre,
  t.es_componente,
  t.es_computadora,
  e.marca,
  e.modelo,
  e.serie,
  e.area_id,
  a.nombre as area_nombre,
  e.equipo_padre_id,
  padre.codigo_patrimonial as padre_codigo,
  e.estado,
  e.condicion,
  e.usuario_asignado,
  e.fecha_adquisicion,
  e.proveedor,
  e.costo,
  e.garantia_hasta,
  e.observaciones,
  e.foto_path,
  e.activo,
  e.created_by,
  e.created_at,
  e.updated_at,
  e.search_texto
from public.equipos e
join public.tipos_equipo t on t.id = e.tipo_id
left join public.areas a on a.id = e.area_id
left join public.equipos padre on padre.id = e.equipo_padre_id;

comment on view public.v_inventario is
  'Inventario aplanado con nombres de área, tipo y padre para listados y reportes.';

-- -----------------------------------------------------------------------------
-- Seguridad: RLS y privilegios mínimos
-- -----------------------------------------------------------------------------
alter table public.areas enable row level security;
alter table public.tipos_equipo enable row level security;
alter table public.equipos enable row level security;
alter table public.configuracion enable row level security;

-- Un solo rol administrador: cualquier usuario autenticado gestiona el catálogo.
-- La subconsulta evita evaluar auth.uid() por fila.
create policy areas_admin_all on public.areas
  for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

create policy tipos_equipo_admin_all on public.tipos_equipo
  for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

create policy equipos_admin_all on public.equipos
  for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

create policy configuracion_admin_all on public.configuracion
  for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- Sin acceso anónimo a ninguna tabla ni vista.
revoke all on public.areas, public.tipos_equipo, public.equipos, public.configuracion
  from anon;
revoke all on public.v_areas_resumen, public.v_inventario from anon;

grant select, insert, update, delete
  on public.areas, public.tipos_equipo, public.equipos, public.configuracion
  to authenticated;

grant select on public.v_areas_resumen, public.v_inventario to authenticated;

grant usage, select on all sequences in schema public to authenticated;
