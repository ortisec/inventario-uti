export const ESTADOS_EQUIPO = [
  'operativo',
  'mantenimiento',
  'observado',
  'almacen',
  'baja',
] as const

export type EstadoEquipo = (typeof ESTADOS_EQUIPO)[number]

export const ESTADO_LABELS: Record<EstadoEquipo, string> = {
  operativo: 'Operativo',
  mantenimiento: 'En mantenimiento',
  observado: 'Observado',
  almacen: 'En almacén',
  baja: 'Dado de baja',
}

export const CONDICIONES_EQUIPO = ['bueno', 'regular', 'malo'] as const

export type CondicionEquipo = (typeof CONDICIONES_EQUIPO)[number]

export const CONDICION_LABELS: Record<CondicionEquipo, string> = {
  bueno: 'Bueno',
  regular: 'Regular',
  malo: 'Malo',
}

export const PAGE_SIZES = [25, 50, 100] as const

export type PageSize = (typeof PAGE_SIZES)[number]

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

/** Columnas de la plantilla de importación, en el orden en que se generan. */
export const PLANTILLA_COLUMNAS = [
  'codigo_patrimonial',
  'tipo',
  'marca',
  'modelo',
  'serie',
  'area',
  'estado',
  'condicion',
  'usuario_asignado',
  'fecha_adquisicion',
  'proveedor',
  'costo',
  'garantia_hasta',
  'observaciones',
] as const

export const ENTIDAD_POR_DEFECTO = {
  nombre: 'Municipalidad Distrital de Pueblo Nuevo',
  siglas: 'MD Pueblo Nuevo',
  prefijoCodigo: 'MD-PN',
} as const
