import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const MENSAJES_CONOCIDOS: Record<string, string> = {
  equipos_codigo_patrimonial_key: 'Ya existe un equipo con ese código patrimonial.',
  areas_nombre_lower_key: 'Ya existe un área con ese nombre.',
  tipos_equipo_nombre_key: 'Ya existe un tipo de equipo con ese nombre.',
  '23505': 'El registro ya existe. Revisa los datos duplicados.',
  '23503': 'El registro está relacionado con otros datos y no se puede modificar.',
  '42501': 'No tienes permisos para realizar esta operación.',
}

/** Traduce errores de Supabase/Postgres a mensajes claros en español. */
export function mensajeError(error: unknown): string {
  if (error && typeof error === 'object') {
    const registro = error as { message?: unknown; code?: unknown; details?: unknown }
    const mensaje = String(registro.message ?? '')
    const codigo = String(registro.code ?? '')

    for (const [clave, traduccion] of Object.entries(MENSAJES_CONOCIDOS)) {
      if (mensaje.includes(clave) || codigo === clave) return traduccion
    }
    if (mensaje) return mensaje
  }

  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado. Inténtalo nuevamente.'
}
