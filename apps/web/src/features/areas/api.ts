import type { Area, AreaPayload, AreaResumen, EquipoInventario } from '@uti/shared'
import { supabase } from '@/lib/supabase'

export async function listarAreas(): Promise<AreaResumen[]> {
  const { data, error } = await supabase
    .from('v_areas_resumen')
    .select('*')
    .order('nombre', { ascending: true })

  if (error) throw error
  return (data ?? []) as AreaResumen[]
}

export async function obtenerArea(id: number): Promise<AreaResumen | null> {
  const { data, error } = await supabase
    .from('v_areas_resumen')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return (data as AreaResumen | null) ?? null
}

export async function listarEquiposDeArea(id: number): Promise<EquipoInventario[]> {
  const { data, error } = await supabase
    .from('v_inventario')
    .select('*')
    .eq('area_id', id)
    .eq('activo', true)
    .order('tipo_nombre', { ascending: true })
    .order('codigo_patrimonial', { ascending: true, nullsFirst: false })
    .limit(500)

  if (error) throw error
  return (data ?? []) as EquipoInventario[]
}

export async function crearArea(payload: AreaPayload): Promise<Area> {
  const { data, error } = await supabase.from('areas').insert(payload).select().single()
  if (error) throw error
  return data as Area
}

export async function actualizarArea(
  id: number,
  payload: Partial<AreaPayload>,
): Promise<Area> {
  const { data, error } = await supabase
    .from('areas')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Area
}
