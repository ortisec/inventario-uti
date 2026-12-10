import type {
  Configuracion,
  ConfiguracionPayload,
  TipoEquipo,
  TipoEquipoPayload,
} from '@uti/shared'
import { supabase } from '@/lib/supabase'

export async function obtenerConfiguracion(): Promise<Configuracion | null> {
  const { data, error } = await supabase.from('configuracion').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  return (data as Configuracion | null) ?? null
}

export async function actualizarConfiguracion(
  payload: Partial<ConfiguracionPayload>,
): Promise<Configuracion> {
  const { data, error } = await supabase
    .from('configuracion')
    .update(payload)
    .eq('id', 1)
    .select()
    .single()

  if (error) throw error
  return data as Configuracion
}

export async function listarTodosLosTipos(): Promise<TipoEquipo[]> {
  const { data, error } = await supabase
    .from('tipos_equipo')
    .select('*')
    .order('orden', { ascending: true })
    .order('nombre', { ascending: true })

  if (error) throw error
  return (data ?? []) as TipoEquipo[]
}

export async function crearTipoEquipo(payload: TipoEquipoPayload): Promise<TipoEquipo> {
  const { data, error } = await supabase.from('tipos_equipo').insert(payload).select().single()
  if (error) throw error
  return data as TipoEquipo
}

export async function actualizarTipoEquipo(
  id: number,
  payload: Partial<TipoEquipoPayload>,
): Promise<TipoEquipo> {
  const { data, error } = await supabase
    .from('tipos_equipo')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as TipoEquipo
}
