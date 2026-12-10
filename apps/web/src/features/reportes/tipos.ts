import type { CondicionEquipo, EstadoEquipo } from '@uti/shared'

export interface FilaImportacion {
  fila: number
  codigo: string | null
  tipo: string
  tipoId: number | null
  area: string | null
  areaId: number | null
  marca: string | null
  modelo: string | null
  serie: string | null
  estado: EstadoEquipo
  condicion: CondicionEquipo
  usuarioAsignado: string | null
  fechaAdquisicion: string | null
  proveedor: string | null
  costo: number | null
  garantiaHasta: string | null
  observaciones: string | null
  esActualizacion: boolean
  errores: string[]
}

