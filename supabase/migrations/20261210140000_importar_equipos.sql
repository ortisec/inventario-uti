-- =============================================================================
-- Importación transaccional desde Excel
-- La validación de filas ocurre en el cliente; la función aplica todo el lote
-- en una sola transacción y reporta cuántos registros se crearon o actualizaron.
-- =============================================================================

create or replace function public.importar_equipos(p_lote jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_creados integer := 0;
  v_actualizados integer := 0;
  v_total integer := 0;
begin
  if p_lote is null or jsonb_typeof(p_lote) <> 'array' then
    raise exception 'El lote de importación debe ser un arreglo JSON'
      using errcode = '22023';
  end if;

  with datos as (
    select
      nullif(btrim(x.codigo_patrimonial), '') as codigo_patrimonial,
      x.tipo_id,
      nullif(btrim(x.marca), '') as marca,
      nullif(btrim(x.modelo), '') as modelo,
      nullif(btrim(x.serie), '') as serie,
      x.area_id,
      coalesce(nullif(btrim(x.estado), ''), 'operativo') as estado,
      coalesce(nullif(btrim(x.condicion), ''), 'bueno') as condicion,
      nullif(btrim(x.usuario_asignado), '') as usuario_asignado,
      nullif(btrim(x.fecha_adquisicion), '')::date as fecha_adquisicion,
      nullif(btrim(x.proveedor), '') as proveedor,
      x.costo,
      nullif(btrim(x.garantia_hasta), '')::date as garantia_hasta,
      nullif(btrim(x.observaciones), '') as observaciones
    from jsonb_to_recordset(p_lote) as x(
      codigo_patrimonial text,
      tipo_id bigint,
      marca text,
      modelo text,
      serie text,
      area_id bigint,
      estado text,
      condicion text,
      usuario_asignado text,
      fecha_adquisicion text,
      proveedor text,
      costo numeric,
      garantia_hasta text,
      observaciones text
    )
    where x.tipo_id is not null
  ),
  existentes as (
    select count(*) as total
    from public.equipos e
    join datos d on e.codigo_patrimonial = d.codigo_patrimonial
    where d.codigo_patrimonial is not null
  ),
  insertados as (
    insert into public.equipos (
      codigo_patrimonial,
      tipo_id,
      marca,
      modelo,
      serie,
      area_id,
      estado,
      condicion,
      usuario_asignado,
      fecha_adquisicion,
      proveedor,
      costo,
      garantia_hasta,
      observaciones
    )
    select
      d.codigo_patrimonial,
      d.tipo_id,
      d.marca,
      d.modelo,
      d.serie,
      d.area_id,
      d.estado::public.equipo_estado,
      d.condicion::public.equipo_condicion,
      d.usuario_asignado,
      d.fecha_adquisicion,
      d.proveedor,
      d.costo,
      d.garantia_hasta,
      d.observaciones
    from datos d
    on conflict (codigo_patrimonial) do update set
      tipo_id = excluded.tipo_id,
      marca = excluded.marca,
      modelo = excluded.modelo,
      serie = excluded.serie,
      area_id = excluded.area_id,
      estado = excluded.estado,
      condicion = excluded.condicion,
      usuario_asignado = excluded.usuario_asignado,
      fecha_adquisicion = excluded.fecha_adquisicion,
      proveedor = excluded.proveedor,
      costo = excluded.costo,
      garantia_hasta = excluded.garantia_hasta,
      observaciones = excluded.observaciones,
      updated_at = now()
    returning 1
  )
  select
    (select count(*) from datos),
    (select total from existentes),
    (select count(*) from insertados)
    into v_total, v_actualizados, v_creados;

  v_creados := greatest(v_total - v_actualizados, 0);

  return jsonb_build_object(
    'creados', v_creados,
    'actualizados', v_actualizados,
    'omitidos', greatest(v_total - v_creados - v_actualizados, 0),
    'total', v_total
  );
end;
$$;

comment on function public.importar_equipos(jsonb) is
  'Inserta o actualiza equipos por código patrimonial en una sola transacción.';

revoke execute on function public.importar_equipos(jsonb) from public, anon;
grant execute on function public.importar_equipos(jsonb) to authenticated;
