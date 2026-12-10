import type {
  EquipoInventario,
  ResumenEstado,
  ResumenGeneral,
  ResumenTipo,
} from '@uti/shared'
import { supabase } from '@/lib/supabase'

export async function obtenerResumenGeneral(): Promise<ResumenGeneral> {
  const { data, error } = await supabase.from('v_resumen_general').select('*').single()
  if (error) throw error
  return data as ResumenGeneral
}

export async function listarResumenTipos(): Promise<ResumenTipo[]> {
  const { data, error } = await supabase
    .from('v_resumen_tipos')
    .select('*')
    .gt('total', 0)
    .order('total', { ascending: false })

  if (error) throw error
  return (data ?? []) as ResumenTipo[]
}

export async function listarResumenEstados(): Promise<ResumenEstado[]> {
  const { data, error } = await supabase
    .from('v_resumen_estados')
    .select('*')
    .order('total', { ascending: false })

  if (error) throw error
  return (data ?? []) as ResumenEstado[]
}

export async function listarEquiposRecientes(limite = 6): Promise<EquipoInventario[]> {
  const { data, error } = await supabase
    .from('v_inventario')
    .select(
      'id, codigo_patrimonial, tipo_nombre, marca, modelo, area_nombre, estado, updated_at',
    )
    .eq('activo', true)
    .order('updated_at', { ascending: false })
    .limit(limite)

  if (error) throw error
  return (data ?? []) as EquipoInventario[]
}
