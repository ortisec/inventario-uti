import type { Configuracion } from '@uti/shared'
import { supabase } from '@/lib/supabase'

export async function obtenerConfiguracion(): Promise<Configuracion | null> {
  const { data, error } = await supabase.from('configuracion').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  return (data as Configuracion | null) ?? null
}
