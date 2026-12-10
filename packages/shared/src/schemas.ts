import { z } from 'zod'
import {
  CONDICIONES_EQUIPO,
  ESTADOS_EQUIPO,
  MAX_FILE_SIZE_BYTES,
  PAGE_SIZES,
} from './constants'

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .transform((valor) => (valor ? valor : null))

const numeroOpcional = (max: number) =>
  z.preprocess(
    (valor) => (valor === '' || valor === null || valor === undefined ? null : valor),
    z.coerce
      .number({ error: 'Debe ser un número' })
      .min(0, 'No puede ser negativo')
      .max(max, `Valor máximo ${max}`)
      .nullable(),
  )

const enteroOpcional = z.preprocess(
  (valor) => (valor === '' || valor === null || valor === undefined ? null : valor),
  z.coerce.number().int().positive().nullable(),
)

const fechaIso = (mensaje: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, mensaje)
    .nullable()
    .optional()
    .transform((valor) => (valor ? valor : null))

export const areaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(120, 'Máximo 120 caracteres'),
  piso_ubicacion: textoOpcional(120),
  responsable: textoOpcional(120),
  activo: z.boolean().default(true),
})

export type AreaInput = z.input<typeof areaSchema>
export type AreaPayload = z.output<typeof areaSchema>

export const tipoEquipoSchema = z.object({
  nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(80, 'Máximo 80 caracteres'),
  es_componente: z.boolean().default(false),
  es_computadora: z.boolean().default(false),
  orden: z.coerce.number().int().min(0).max(999).default(0),
  activo: z.boolean().default(true),
})

export type TipoEquipoInput = z.input<typeof tipoEquipoSchema>
export type TipoEquipoPayload = z.output<typeof tipoEquipoSchema>

export const equipoSchema = z
  .object({
    codigo_patrimonial: textoOpcional(40),
    tipo_id: z.preprocess(
      (valor) => (valor === '' || valor === null || valor === undefined ? undefined : valor),
      z.coerce
        .number({ error: 'Selecciona un tipo de equipo' })
        .int()
        .positive('Selecciona un tipo de equipo'),
    ),
    marca: textoOpcional(80),
    modelo: textoOpcional(80),
    serie: textoOpcional(80),
    area_id: enteroOpcional,
    equipo_padre_id: enteroOpcional,
    estado: z.enum(ESTADOS_EQUIPO, { error: 'Selecciona un estado' }).default('operativo'),
    condicion: z.enum(CONDICIONES_EQUIPO, { error: 'Selecciona una condición' }).default('bueno'),
    usuario_asignado: textoOpcional(120),
    fecha_adquisicion: fechaIso('Usa el formato AAAA-MM-DD'),
    proveedor: textoOpcional(120),
    costo: numeroOpcional(99_999_999),
    garantia_hasta: fechaIso('Usa el formato AAAA-MM-DD'),
    observaciones: textoOpcional(1000),
    activo: z.boolean().default(true),
  })
  .superRefine((valores, ctx) => {
    if (valores.fecha_adquisicion && valores.garantia_hasta) {
      if (valores.garantia_hasta < valores.fecha_adquisicion) {
        ctx.addIssue({
          code: 'custom',
          path: ['garantia_hasta'],
          message: 'La garantía no puede vencer antes de la fecha de adquisición',
        })
      }
    }
    if (valores.equipo_padre_id && valores.estado === 'baja') {
      ctx.addIssue({
        code: 'custom',
        path: ['estado'],
        message: 'Un componente no puede registrarse como dado de baja',
      })
    }
  })

export type EquipoInput = z.input<typeof equipoSchema>
export type EquipoPayload = z.output<typeof equipoSchema>

export const configuracionSchema = z.object({
  entidad_nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(160, 'Máximo 160 caracteres'),
  entidad_siglas: textoOpcional(40),
  prefijo_codigo: z
    .string()
    .trim()
    .min(2, 'Mínimo 2 caracteres')
    .max(12, 'Máximo 12 caracteres')
    .regex(/^[A-Za-z0-9-]+$/, 'Solo letras, números y guiones'),
  logo_url: z.string().trim().url('Debe ser una URL válida').nullable().optional(),
})

export type ConfiguracionInput = z.input<typeof configuracionSchema>
export type ConfiguracionPayload = z.output<typeof configuracionSchema>

export const filtrosEquipoSchema = z.object({
  q: z.string().trim().max(80).optional().default(''),
  area_id: z.coerce.number().int().positive().nullable().optional(),
  tipo_id: z.coerce.number().int().positive().nullable().optional(),
  estado: z.enum(ESTADOS_EQUIPO).nullable().optional(),
  condicion: z.enum(CONDICIONES_EQUIPO).nullable().optional(),
  jerarquia: z.enum(['todos', 'principales', 'componentes', 'sueltos']).default('todos'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((valor) => (PAGE_SIZES as readonly number[]).includes(valor), 'Tamaño de página inválido')
    .default(25),
})

export type FiltrosEquipo = z.output<typeof filtrosEquipoSchema>

export const importacionSchema = z.object({
  archivo: z
    .instanceof(File, { message: 'Selecciona un archivo Excel' })
    .refine((file) => file.size <= MAX_FILE_SIZE_BYTES, 'El archivo supera los 5 MB')
    .refine(
      (file) => /\.(xlsx|xlsm)$/i.test(file.name),
      'El archivo debe tener extensión .xlsx o .xlsm',
    ),
})

/** Convierte fechas de Excel (serial o texto) a ISO `AAAA-MM-DD`. */
export function normalizarFechaExcel(valor: unknown): string | null {
  if (valor === null || valor === undefined || valor === '') return null
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10)
  }
  if (typeof valor === 'number') {
    const fecha = new Date(Date.UTC(1899, 11, 30) + valor * 86_400_000)
    return fecha.toISOString().slice(0, 10)
  }
  const texto = String(valor).trim()
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto)
  if (iso) return texto
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(texto)
  if (local) {
    const [, dia, mes, anio] = local
    return `${anio}-${mes!.padStart(2, '0')}-${dia!.padStart(2, '0')}`
  }
  return null
}

export function normalizarNumeroExcel(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  const limpio = String(valor)
    .replace(/[^\d.,-]/g, '')
    .replace(/,(?=\d{3}\b)/g, '')
    .replace(',', '.')
  const numero = Number(limpio)
  return Number.isFinite(numero) ? numero : null
}

export function normalizarTextoExcel(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null
  const texto = String(valor).trim()
  return texto === '' ? null : texto
}

export function normalizarEstadoExcel(valor: unknown): (typeof ESTADOS_EQUIPO)[number] | null {
  const texto = String(valor ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
  const alias: Record<string, (typeof ESTADOS_EQUIPO)[number]> = {
    operativo: 'operativo',
    'en mantenimiento': 'mantenimiento',
    mantenimiento: 'mantenimiento',
    observado: 'observado',
    almacen: 'almacen',
    'en almacen': 'almacen',
    'en almacén': 'almacen',
    baja: 'baja',
    'dado de baja': 'baja',
  }
  return alias[texto] ?? null
}

export function normalizarCondicionExcel(
  valor: unknown,
): (typeof CONDICIONES_EQUIPO)[number] | null {
  const texto = String(valor ?? '')
    .trim()
    .toLowerCase()
  const alias: Record<string, (typeof CONDICIONES_EQUIPO)[number]> = {
    bueno: 'bueno',
    'buen estado': 'bueno',
    regular: 'regular',
    malo: 'malo',
    'mal estado': 'malo',
  }
  return alias[texto] ?? null
}
