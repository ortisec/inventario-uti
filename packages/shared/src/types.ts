import type { CondicionEquipo, EstadoEquipo } from './constants'

export interface Area {
  id: number
  nombre: string
  piso_ubicacion: string | null
  responsable: string | null
  activo: boolean
  created_at: string
  updated_at: string
}

export interface AreaResumen extends Area {
  total_equipos: number
  computadoras: number
  componentes: number
  operativos: number
  en_mantenimiento: number
  observados: number
  en_almacen: number
  bajas: number
  principales_sin_componentes: number
}

export interface TipoEquipo {
  id: number
  nombre: string
  es_componente: boolean
  es_computadora: boolean
  orden: number
  activo: boolean
  created_at: string
}

export interface Equipo {
  id: number
  codigo_patrimonial: string | null
  tipo_id: number
  marca: string | null
  modelo: string | null
  serie: string | null
  area_id: number | null
  equipo_padre_id: number | null
  estado: EstadoEquipo
  condicion: CondicionEquipo
  usuario_asignado: string | null
  fecha_adquisicion: string | null
  proveedor: string | null
  costo: number | null
  garantia_hasta: string | null
  observaciones: string | null
  foto_path: string | null
  activo: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

/** Fila de la vista `v_inventario`. */
export interface EquipoInventario extends Equipo {
  tipo_nombre: string
  es_componente: boolean
  es_computadora: boolean
  area_nombre: string | null
  padre_codigo: string | null
  search_texto: string | null
}

export interface EquipoDetalle extends EquipoInventario {
  componentes: EquipoInventario[]
}

export interface Configuracion {
  id: number
  entidad_nombre: string
  entidad_siglas: string | null
  prefijo_codigo: string
  logo_url: string | null
  updated_at: string
}

export interface ResultadoImportacion {
  creados: number
  actualizados: number
  omitidos: number
  errores: { fila: number; mensaje: string }[]
}

export interface ResumenGeneral {
  computadoras: number
  componentes: number
  total_equipos: number
  operativos: number
  en_mantenimiento: number
  observados: number
  en_almacen: number
  bajas: number
  sin_area: number
}

export interface ResumenTipo {
  tipo_id: number
  tipo_nombre: string
  es_componente: boolean
  total: number
}

export interface ResumenEstado {
  estado: EstadoEquipo
  total: number
}
