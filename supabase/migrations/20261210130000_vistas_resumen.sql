-- =============================================================================
-- Vistas agregadas para el panel de indicadores
-- Se calculan en la base para evitar descargar todo el inventario al cliente.
-- =============================================================================

create or replace view public.v_resumen_general
with (security_invoker = true)
as
select
  count(*) filter (where e.activo and t.es_computadora) as computadoras,
  count(*) filter (where e.activo and t.es_componente) as componentes,
  count(*) filter (where e.activo) as total_equipos,
  count(*) filter (where e.activo and e.estado = 'operativo') as operativos,
  count(*) filter (where e.activo and e.estado = 'mantenimiento') as en_mantenimiento,
  count(*) filter (where e.activo and e.estado = 'observado') as observados,
  count(*) filter (where e.activo and e.estado = 'almacen') as en_almacen,
  count(*) filter (where e.activo and e.estado = 'baja') as bajas,
  count(*) filter (where e.activo and e.area_id is null) as sin_area
from public.equipos e
join public.tipos_equipo t on t.id = e.tipo_id;

comment on view public.v_resumen_general is
  'Totales del inventario activo en una sola fila para el panel.';

create or replace view public.v_resumen_tipos
with (security_invoker = true)
as
select
  t.id as tipo_id,
  t.nombre as tipo_nombre,
  t.es_componente,
  count(e.id) filter (where e.activo) as total
from public.tipos_equipo t
left join public.equipos e on e.tipo_id = t.id
group by t.id;

comment on view public.v_resumen_tipos is
  'Conteo de equipos activos por tipo; incluye tipos sin equipos en cero.';

create or replace view public.v_resumen_estados
with (security_invoker = true)
as
select
  e.estado,
  count(*) as total
from public.equipos e
where e.activo
group by e.estado;

comment on view public.v_resumen_estados is 'Distribución de equipos activos por estado.';

revoke all on public.v_resumen_general, public.v_resumen_tipos, public.v_resumen_estados
  from anon;

grant select on public.v_resumen_general, public.v_resumen_tipos, public.v_resumen_estados
  to authenticated;
