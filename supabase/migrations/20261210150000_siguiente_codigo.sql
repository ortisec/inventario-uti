-- =============================================================================
-- Generación del siguiente código patrimonial
-- Antes se calculaba en el cliente ordenando códigos como texto, lo que fallaba
-- cuando existían códigos con sufijos no numéricos (por ejemplo importados).
-- =============================================================================

create or replace function public.siguiente_codigo_patrimonial(p_prefijo text)
returns text
language sql
security invoker
set search_path = ''
as $$
  with candidatos as (
    select substring(codigo_patrimonial from '([0-9]+)$')::bigint as numero
    from public.equipos
    where codigo_patrimonial ~ ('^' || p_prefijo || '-[0-9]+$')
  )
  select p_prefijo || '-' || lpad((coalesce(max(numero), 0) + 1)::text, 4, '0')
  from candidatos;
$$;

comment on function public.siguiente_codigo_patrimonial(text) is
  'Calcula el correlativo numérico más alto del prefijo y devuelve el siguiente código.';

revoke execute on function public.siguiente_codigo_patrimonial(text) from public, anon;
grant execute on function public.siguiente_codigo_patrimonial(text) to authenticated;
