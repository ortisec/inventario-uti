import type {
  Area,
  CondicionEquipo,
  Equipo,
  EquipoInventario,
  EquipoPayload,
  EstadoEquipo,
  ResultadoImportacion,
  TipoEquipo,
} from '@uti/shared'
import { siguienteCodigo } from '@uti/shared'
import { supabase } from '@/lib/supabase'

export type JerarquiaFiltro = 'todos' | 'principales' | 'componentes' | 'sueltos'

export interface FiltrosListaEquipos {
  q: string
  areaId: number | null
  tipoId: number | null
  estado: EstadoEquipo | null
  condicion: CondicionEquipo | null
  jerarquia: JerarquiaFiltro
  page: number
  pageSize: number
}

export interface EquipoPadreOpcion {
  id: number
  codigo_patrimonial: string | null
  tipo_nombre: string
  marca: string | null
  modelo: string | null
  area_id: number | null
  area_nombre: string | null
}

const COLUMNAS_PADRE =
  'id, codigo_patrimonial, tipo_nombre, marca, modelo, area_id, area_nombre, es_componente, equipo_padre_id, estado'

export async function listarEquipos(
  filtros: FiltrosListaEquipos,
): Promise<{ filas: EquipoInventario[]; total: number }> {
  const desde = (filtros.page - 1) * filtros.pageSize

  let consulta = supabase
    .from('v_inventario')
    .select('*', { count: 'exact' })
    .eq('activo', true)

  if (filtros.q) {
    consulta = consulta.ilike('search_texto', `%${filtros.q.toLowerCase()}%`)
  }
  if (filtros.areaId) {
    consulta = consulta.eq('area_id', filtros.areaId)
  }
  if (filtros.tipoId) {
    consulta = consulta.eq('tipo_id', filtros.tipoId)
  }
  if (filtros.estado) {
    consulta = consulta.eq('estado', filtros.estado)
  }
  if (filtros.condicion) {
    consulta = consulta.eq('condicion', filtros.condicion)
  }
  if (filtros.jerarquia === 'principales') {
    consulta = consulta.is('equipo_padre_id', null).eq('es_componente', false)
  }
  if (filtros.jerarquia === 'componentes') {
    consulta = consulta.eq('es_componente', true)
  }
  if (filtros.jerarquia === 'sueltos') {
    consulta = consulta.eq('es_componente', true).is('equipo_padre_id', null)
  }

  const { data, error, count } = await consulta
    .order('codigo_patrimonial', { ascending: true, nullsFirst: false })
    .order('id', { ascending: true })
    .range(desde, desde + filtros.pageSize - 1)

  if (error) throw error
  return { filas: (data ?? []) as EquipoInventario[], total: count ?? 0 }
}

export async function obtenerEquipo(id: number): Promise<EquipoInventario | null> {
  const { data, error } = await supabase
    .from('v_inventario')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return (data as EquipoInventario | null) ?? null
}

export async function listarComponentes(padreId: number): Promise<EquipoInventario[]> {
  const { data, error } = await supabase
    .from('v_inventario')
    .select('*')
    .eq('equipo_padre_id', padreId)
    .eq('activo', true)
    .order('tipo_nombre', { ascending: true })

  if (error) throw error
  return (data ?? []) as EquipoInventario[]
}

export async function listarTiposEquipo(): Promise<TipoEquipo[]> {
  const { data, error } = await supabase
    .from('tipos_equipo')
    .select('*')
    .eq('activo', true)
    .order('orden', { ascending: true })
    .order('nombre', { ascending: true })

  if (error) throw error
  return (data ?? []) as TipoEquipo[]
}

export async function listarAreasActivas(): Promise<Pick<Area, 'id' | 'nombre'>[]> {
  const { data, error } = await supabase
    .from('areas')
    .select('id, nombre')
    .eq('activo', true)
    .order('nombre', { ascending: true })

  if (error) throw error
  return (data ?? []) as Pick<Area, 'id' | 'nombre'>[]
}

/** Equipos que pueden recibir componentes (principales y activos). */
export async function listarEquiposPadre(
  excluirId?: number | null,
): Promise<EquipoPadreOpcion[]> {
  let consulta = supabase
    .from('v_inventario')
    .select(COLUMNAS_PADRE)
    .eq('activo', true)
    .eq('es_componente', false)
    .is('equipo_padre_id', null)
    .neq('estado', 'baja')

  if (excluirId) {
    consulta = consulta.neq('id', excluirId)
  }

  const { data, error } = await consulta
    .order('codigo_patrimonial', { ascending: true, nullsFirst: false })
    .limit(500)

  if (error) throw error
  return (data ?? []) as EquipoPadreOpcion[]
}

export async function listarComponentesSueltos(q: string): Promise<EquipoInventario[]> {
  let consulta = supabase
    .from('v_inventario')
    .select('*')
    .eq('activo', true)
    .eq('es_componente', true)
    .is('equipo_padre_id', null)

  if (q) {
    consulta = consulta.ilike('search_texto', `%${q.toLowerCase()}%`)
  }

  const { data, error } = await consulta
    .order('codigo_patrimonial', { ascending: true, nullsFirst: false })
    .limit(50)

  if (error) throw error
  return (data ?? []) as EquipoInventario[]
}

export async function crearEquipo(payload: EquipoPayload): Promise<Equipo> {
  const { data, error } = await supabase.from('equipos').insert(payload).select().single()
  if (error) throw error
  return data as Equipo
}

export async function actualizarEquipo(
  id: number,
  payload: Partial<EquipoPayload>,
): Promise<Equipo> {
  const { data, error } = await supabase
    .from('equipos')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Equipo
}

/** Siguiente código correlativo según el prefijo configurado (orden lexicográfico). */
export async function siguienteCodigoPatrimonial(prefijo: string): Promise<string> {
  const { data, error } = await supabase
    .from('equipos')
    .select('codigo_patrimonial')
    .ilike('codigo_patrimonial', `${prefijo}-%`)
    .order('codigo_patrimonial', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return siguienteCodigo(prefijo, [data?.codigo_patrimonial ?? null])
}

/** Obtiene todos los registros que coinciden con los filtros, sin paginar en pantalla. */
export async function listarTodosLosEquipos(
  filtros: Omit<FiltrosListaEquipos, 'page' | 'pageSize'>,
  maximo = 10_000,
): Promise<EquipoInventario[]> {
  const tamano = 1000
  const filas: EquipoInventario[] = []

  for (let pagina = 1; pagina <= 20 && filas.length < maximo; pagina++) {
    let consulta = supabase.from('v_inventario').select('*').eq('activo', true)

    if (filtros.q) consulta = consulta.ilike('search_texto', `%${filtros.q.toLowerCase()}%`)
    if (filtros.areaId) consulta = consulta.eq('area_id', filtros.areaId)
    if (filtros.tipoId) consulta = consulta.eq('tipo_id', filtros.tipoId)
    if (filtros.estado) consulta = consulta.eq('estado', filtros.estado)
    if (filtros.condicion) consulta = consulta.eq('condicion', filtros.condicion)
    if (filtros.jerarquia === 'principales') {
      consulta = consulta.is('equipo_padre_id', null).eq('es_componente', false)
    }
    if (filtros.jerarquia === 'componentes') consulta = consulta.eq('es_componente', true)
    if (filtros.jerarquia === 'sueltos') {
      consulta = consulta.eq('es_componente', true).is('equipo_padre_id', null)
    }

    const { data, error } = await consulta
      .order('codigo_patrimonial', { ascending: true, nullsFirst: false })
      .order('id', { ascending: true })
      .range((pagina - 1) * tamano, pagina * tamano - 1)

    if (error) throw error
    const lote = (data ?? []) as EquipoInventario[]
    filas.push(...lote)
    if (lote.length < tamano) break
  }

  return filas.slice(0, maximo)
}

/** Códigos patrimoniales que ya existen, para marcar filas como actualización. */
export async function buscarCodigosExistentes(codigos: string[]): Promise<Set<string>> {
  const existentes = new Set<string>()
  const limpios = [...new Set(codigos.filter(Boolean))]

  for (let indice = 0; indice < limpios.length; indice += 200) {
    const lote = limpios.slice(indice, indice + 200)
    const { data, error } = await supabase
      .from('equipos')
      .select('codigo_patrimonial')
      .in('codigo_patrimonial', lote)

    if (error) throw error
    for (const fila of (data ?? []) as { codigo_patrimonial: string | null }[]) {
      if (fila.codigo_patrimonial) existentes.add(fila.codigo_patrimonial)
    }
  }

  return existentes
}

export async function importarEquipos(lote: unknown[]): Promise<ResultadoImportacion> {
  const { data, error } = await supabase.rpc('importar_equipos', { p_lote: lote })
  if (error) throw error
  return data as ResultadoImportacion
}
