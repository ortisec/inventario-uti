const formatoMoneda = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
})

const formatoNumero = new Intl.NumberFormat('es-PE')

export function formatearMoneda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—'
  return formatoMoneda.format(valor)
}

export function formatearNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '0'
  return formatoNumero.format(valor)
}

/** Formatea `AAAA-MM-DD` sin desfase de zona horaria. */
export function formatearFecha(valor: string | null | undefined): string {
  if (!valor) return '—'
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor)
  if (!partes) return valor
  const [, anio, mes, dia] = partes
  return `${dia}/${mes}/${anio}`
}

export function formatearFechaHora(valor: string | null | undefined): string {
  if (!valor) return '—'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return valor
  return fecha.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
}
