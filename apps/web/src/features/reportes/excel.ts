import {
  ESTADO_LABELS,
  CONDICION_LABELS,
  normalizarCondicionExcel,
  normalizarEstadoExcel,
  normalizarFechaExcel,
  normalizarNumeroExcel,
  normalizarTextoExcel,
  type Area,
  type EquipoInventario,
  type TipoEquipo,
} from '@uti/shared'
import { descargarBlob, descargarTexto, sufijoFecha } from '@/lib/descargas'
import type { FilaImportacion } from './tipos'

const COLUMNAS_EXPORTACION = [
  { clave: 'codigo_patrimonial', titulo: 'Código patrimonial', ancho: 18 },
  { clave: 'tipo_nombre', titulo: 'Tipo', ancho: 18 },
  { clave: 'marca', titulo: 'Marca', ancho: 14 },
  { clave: 'modelo', titulo: 'Modelo', ancho: 18 },
  { clave: 'serie', titulo: 'Serie', ancho: 18 },
  { clave: 'area_nombre', titulo: 'Área', ancho: 24 },
  { clave: 'estado', titulo: 'Estado', ancho: 16 },
  { clave: 'condicion', titulo: 'Condición', ancho: 12 },
  { clave: 'usuario_asignado', titulo: 'Usuario asignado', ancho: 22 },
  { clave: 'padre_codigo', titulo: 'Componente de', ancho: 16 },
  { clave: 'fecha_adquisicion', titulo: 'Fecha adquisición', ancho: 16 },
  { clave: 'proveedor', titulo: 'Proveedor', ancho: 20 },
  { clave: 'costo', titulo: 'Costo (S/)', ancho: 12 },
  { clave: 'garantia_hasta', titulo: 'Garantía hasta', ancho: 14 },
  { clave: 'observaciones', titulo: 'Observaciones', ancho: 32 },
] as const

function valorExportacion(equipo: EquipoInventario, clave: string): string | number | null {
  if (clave === 'estado') return ESTADO_LABELS[equipo.estado]
  if (clave === 'condicion') return CONDICION_LABELS[equipo.condicion]
  const valor = (equipo as unknown as Record<string, unknown>)[clave]
  return (valor as string | number | null) ?? null
}

export async function exportarInventarioExcel(
  filas: EquipoInventario[],
  entidad: string,
  resumenFiltros: string,
): Promise<void> {
  const ExcelJS = (await import('exceljs')).default
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Inventario UTI'
  libro.created = new Date()

  const hoja = libro.addWorksheet('Inventario', {
    views: [{ state: 'frozen', ySplit: 4 }],
  })

  hoja.mergeCells('A1:E1')
  hoja.getCell('A1').value = entidad
  hoja.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FF0F172A' } }
  hoja.mergeCells('A2:E2')
  hoja.getCell('A2').value = `Inventario de equipos tecnológicos · ${resumenFiltros}`
  hoja.getCell('A2').font = { size: 10, color: { argb: 'FF475569' } }

  hoja.columns = COLUMNAS_EXPORTACION.map((columna) => ({
    header: columna.titulo,
    key: columna.clave,
    width: columna.ancho,
  }))

  const filaEncabezado = hoja.getRow(4)
  filaEncabezado.values = COLUMNAS_EXPORTACION.map((columna) => columna.titulo)
  filaEncabezado.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
  filaEncabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } }
  filaEncabezado.alignment = { vertical: 'middle', wrapText: true }
  filaEncabezado.height = 28

  for (const equipo of filas) {
    const fila = hoja.addRow(
      COLUMNAS_EXPORTACION.map((columna) => valorExportacion(equipo, columna.clave)),
    )
    fila.alignment = { vertical: 'top', wrapText: false }
    if (typeof equipo.costo === 'number') {
      const celda = fila.getCell(COLUMNAS_EXPORTACION.findIndex((c) => c.clave === 'costo') + 1)
      celda.numFmt = '#,##0.00'
    }
  }

  hoja.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: COLUMNAS_EXPORTACION.length },
  }

  const buffer = await libro.xlsx.writeBuffer()
  descargarBlob(
    new Blob([buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `inventario-uti-${sufijoFecha()}.xlsx`,
  )
}

function escaparCsv(valor: string | number | null): string {
  if (valor === null || valor === undefined) return ''
  const texto = String(valor)
  if (/[";\n\r]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`
  return texto
}

export function exportarInventarioCsv(filas: EquipoInventario[]): void {
  const encabezados = COLUMNAS_EXPORTACION.map((columna) => columna.titulo)
  const lineas = [encabezados.join(';')]
  for (const equipo of filas) {
    lineas.push(
      COLUMNAS_EXPORTACION.map((columna) =>
        escaparCsv(valorExportacion(equipo, columna.clave)),
      ).join(';'),
    )
  }
  // BOM para que Excel reconozca UTF-8 y respete tildes y ñ.
  descargarTexto(
    `\uFEFF${lineas.join('\r\n')}`,
    `inventario-uti-${sufijoFecha()}.csv`,
    'text/csv;charset=utf-8',
  )
}

const COLUMNAS_PLANTILLA = [
  'Código patrimonial',
  'Tipo *',
  'Marca',
  'Modelo',
  'Serie',
  'Área',
  'Estado',
  'Condición',
  'Usuario asignado',
  'Fecha de adquisición',
  'Proveedor',
  'Costo (S/)',
  'Garantía hasta',
  'Observaciones',
]

export async function descargarPlantillaImportacion(
  tipos: TipoEquipo[],
  areas: Pick<Area, 'id' | 'nombre'>[],
): Promise<void> {
  const ExcelJS = (await import('exceljs')).default
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Inventario UTI'

  const hoja = libro.addWorksheet('Equipos', {
    views: [{ state: 'frozen', ySplit: 1 }],
  })
  hoja.columns = COLUMNAS_PLANTILLA.map((titulo, indice) => ({
    header: titulo,
    key: `columna-${indice}`,
    width: [18, 18, 14, 18, 18, 24, 16, 12, 22, 16, 20, 12, 14, 32][indice],
  }))

  const encabezado = hoja.getRow(1)
  encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
  encabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } }
  encabezado.height = 24
  encabezado.alignment = { vertical: 'middle', wrapText: true }

  const referencia = libro.addWorksheet('Referencia')
  referencia.getCell('A1').value = 'Tipos de equipo'
  referencia.getCell('B1').value = 'Áreas'
  referencia.getCell('C1').value = 'Estados'
  referencia.getCell('D1').value = 'Condiciones'
  referencia.getRow(1).font = { bold: true }

  tipos.forEach((tipo, indice) => {
    referencia.getCell(indice + 2, 1).value = tipo.nombre
  })
  areas.forEach((area, indice) => {
    referencia.getCell(indice + 2, 2).value = area.nombre
  })
  Object.values(ESTADO_LABELS).forEach((etiqueta, indice) => {
    referencia.getCell(indice + 2, 3).value = etiqueta
  })
  Object.values(CONDICION_LABELS).forEach((etiqueta, indice) => {
    referencia.getCell(indice + 2, 4).value = etiqueta
  })

  const totalFilas = 500
  for (let fila = 2; fila <= totalFilas; fila++) {
    hoja.getCell(`B${fila}`).dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [`Referencia!$A$2:$A$${tipos.length + 1}`],
      showErrorMessage: true,
      errorTitle: 'Tipo inválido',
      error: 'Selecciona un tipo de la lista.',
    }
    hoja.getCell(`F${fila}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`Referencia!$B$2:$B$${Math.max(areas.length + 1, 2)}`],
    }
    hoja.getCell(`G${fila}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['Referencia!$C$2:$C$6'],
    }
    hoja.getCell(`H${fila}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['Referencia!$D$2:$D$4'],
    }
  }

  const instrucciones = libro.addWorksheet('Instrucciones')
  instrucciones.getColumn(1).width = 110
  const textos = [
    'Cómo importar el inventario',
    '',
    '1. Completa una fila por equipo en la hoja "Equipos". No borres la fila de encabezados.',
    '2. Las columnas Tipo y Código patrimonial son las más importantes. El tipo debe existir en la hoja "Referencia".',
    '3. Si el código patrimonial ya existe en el sistema, el equipo se actualiza; si no existe, se crea.',
    '4. Las fechas deben tener formato AAAA-MM-DD (por ejemplo 2025-03-15).',
    '5. Los estados y condiciones aceptan los valores de la hoja "Referencia". Si se dejan vacíos se usa Operativo y Bueno.',
    '6. Al terminar, guarda el archivo y súbelo en la pantalla de importación.',
    '',
    'El sistema valida todas las filas antes de guardar y muestra los errores para corregirlos.',
  ]
  textos.forEach((texto, indice) => {
    const celda = instrucciones.getCell(indice + 1, 1)
    celda.value = texto
    if (indice === 0) celda.font = { bold: true, size: 13 }
  })

  const buffer = await libro.xlsx.writeBuffer()
  descargarBlob(
    new Blob([buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    'plantilla-inventario-uti.xlsx',
  )
}

function normalizarEncabezado(valor: string): string {
  return valor
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const ALIAS_COLUMNAS: Record<string, string[]> = {
  codigo: ['codigo patrimonial', 'codigo', 'codigo_patrimonial', 'patrimonio'],
  tipo: ['tipo', 'tipo de equipo', 'tipo equipo', 'tipo_equipo'],
  marca: ['marca'],
  modelo: ['modelo'],
  serie: ['serie', 'numero de serie', 'nro serie'],
  area: ['area', 'area municipal', 'area_organica'],
  estado: ['estado'],
  condicion: ['condicion', 'estado fisico'],
  usuario: ['usuario asignado', 'usuario', 'responsable', 'asignado a'],
  fecha: ['fecha de adquisicion', 'fecha adquisicion', 'fecha_adquisicion', 'fecha compra'],
  proveedor: ['proveedor'],
  costo: ['costo', 'costo s/', 'valor', 'monto'],
  garantia: ['garantia hasta', 'garantia', 'fin de garantia'],
  observaciones: ['observaciones', 'notas', 'comentarios'],
}

export async function leerEquiposDesdeExcel(
  archivo: File,
  tipos: TipoEquipo[],
  areas: Pick<Area, 'id' | 'nombre'>[],
  codigosExistentes: Set<string>,
): Promise<FilaImportacion[]> {
  const ExcelJS = (await import('exceljs')).default
  const libro = new ExcelJS.Workbook()
  await libro.xlsx.load(await archivo.arrayBuffer())

  const hoja = libro.getWorksheet('Equipos') ?? libro.worksheets[0]
  if (!hoja) {
    throw new Error('El archivo no contiene ninguna hoja de cálculo.')
  }

  const indices = new Map<string, number>()
  hoja.getRow(1).eachCell((celda, columna) => {
    indices.set(normalizarEncabezado(celda.text), columna)
  })

  function columna(campo: keyof typeof ALIAS_COLUMNAS): number | null {
    for (const alias of ALIAS_COLUMNAS[campo]) {
      const indice = indices.get(normalizarEncabezado(alias))
      if (indice) return indice
    }
    return null
  }

  const colTipo = columna('tipo')
  if (!colTipo) {
    throw new Error(
      'El archivo no tiene la columna "Tipo". Descarga la plantilla para usar los encabezados correctos.',
    )
  }

  const mapaTipos = new Map(tipos.map((tipo) => [normalizarEncabezado(tipo.nombre), tipo] as const))
  const mapaAreas = new Map(areas.map((area) => [normalizarEncabezado(area.nombre), area] as const))

  const colCodigo = columna('codigo')
  const colMarca = columna('marca')
  const colModelo = columna('modelo')
  const colSerie = columna('serie')
  const colArea = columna('area')
  const colEstado = columna('estado')
  const colCondicion = columna('condicion')
  const colUsuario = columna('usuario')
  const colFecha = columna('fecha')
  const colProveedor = columna('proveedor')
  const colCosto = columna('costo')
  const colGarantia = columna('garantia')
  const colObservaciones = columna('observaciones')

  const texto = (fila: number, columnaActual: number | null): string | null => {
    if (!columnaActual) return null
    return normalizarTextoExcel(hoja.getRow(fila).getCell(columnaActual).text)
  }

  const filas: FilaImportacion[] = []
  const codigosEnArchivo = new Map<string, number>()

  for (let numeroFila = 2; numeroFila <= hoja.rowCount; numeroFila++) {
    const tipoNombre = texto(numeroFila, colTipo)
    const codigo = texto(numeroFila, colCodigo)
    if (!tipoNombre && !codigo && !texto(numeroFila, colMarca)) continue

    const errores: string[] = []
    const tipo = tipoNombre ? mapaTipos.get(normalizarEncabezado(tipoNombre)) : undefined
    if (!tipo) {
      errores.push(`Tipo "${tipoNombre ?? '(vacío)'}" no registrado`)
    }

    const areaNombre = texto(numeroFila, colArea)
    const area = areaNombre ? mapaAreas.get(normalizarEncabezado(areaNombre)) : undefined
    if (areaNombre && !area) {
      errores.push(`Área "${areaNombre}" no registrada`)
    }

    const estadoCrudo = texto(numeroFila, colEstado)
    const estado = estadoCrudo ? normalizarEstadoExcel(estadoCrudo) : 'operativo'
    if (!estado) errores.push(`Estado "${estadoCrudo}" no válido`)

    const condicionCruda = texto(numeroFila, colCondicion)
    const condicion = condicionCruda ? normalizarCondicionExcel(condicionCruda) : 'bueno'
    if (!condicion) errores.push(`Condición "${condicionCruda}" no válida`)

    const fechaCruda = colFecha ? hoja.getRow(numeroFila).getCell(colFecha).value : null
    const fechaAdquisicion = normalizarFechaExcel(fechaCruda)
    if (fechaCruda !== null && fechaCruda !== undefined && fechaCruda !== '' && !fechaAdquisicion) {
      errores.push('Fecha de adquisición inválida (usa AAAA-MM-DD)')
    }

    const garantiaCruda = colGarantia ? hoja.getRow(numeroFila).getCell(colGarantia).value : null
    const garantiaHasta = normalizarFechaExcel(garantiaCruda)
    if (
      garantiaCruda !== null &&
      garantiaCruda !== undefined &&
      garantiaCruda !== '' &&
      !garantiaHasta
    ) {
      errores.push('Fecha de garantía inválida (usa AAAA-MM-DD)')
    }
    if (fechaAdquisicion && garantiaHasta && garantiaHasta < fechaAdquisicion) {
      errores.push('La garantía no puede vencer antes de la compra')
    }

    const costoCrudo = colCosto ? hoja.getRow(numeroFila).getCell(colCosto).value : null
    const costo = normalizarNumeroExcel(costoCrudo)
    if (costoCrudo !== null && costoCrudo !== undefined && costoCrudo !== '' && costo === null) {
      errores.push('Costo inválido')
    }

    const codigoNormalizado = codigo ? codigo.toUpperCase() : null
    if (codigoNormalizado) {
      const filaDuplicada = codigosEnArchivo.get(codigoNormalizado)
      if (filaDuplicada) {
        errores.push(`Código duplicado en el archivo (también en la fila ${filaDuplicada})`)
      } else {
        codigosEnArchivo.set(codigoNormalizado, numeroFila)
      }
    }

    filas.push({
      fila: numeroFila,
      codigo: codigoNormalizado,
      tipo: tipo?.nombre ?? tipoNombre ?? '',
      tipoId: tipo?.id ?? null,
      area: area?.nombre ?? areaNombre,
      areaId: area?.id ?? null,
      marca: texto(numeroFila, colMarca),
      modelo: texto(numeroFila, colModelo),
      serie: texto(numeroFila, colSerie),
      estado: estado ?? 'operativo',
      condicion: condicion ?? 'bueno',
      usuarioAsignado: texto(numeroFila, colUsuario),
      fechaAdquisicion,
      proveedor: texto(numeroFila, colProveedor),
      costo,
      garantiaHasta,
      observaciones: texto(numeroFila, colObservaciones),
      esActualizacion: Boolean(codigoNormalizado && codigosExistentes.has(codigoNormalizado)),
      errores,
    })
  }

  if (filas.length === 0) {
    throw new Error('El archivo no contiene filas de equipos para importar.')
  }

  return filas
}

export function exportarErroresImportacion(filas: FilaImportacion[]): void {
  const conErrores = filas.filter((fila) => fila.errores.length > 0)
  const lineas = ['Fila;Código;Tipo;Errores']
  for (const fila of conErrores) {
    lineas.push(
      [fila.fila, fila.codigo ?? '', fila.tipo, fila.errores.join(' | ')]
        .map((valor) => escaparCsv(valor))
        .join(';'),
    )
  }
  descargarTexto(
    `\uFEFF${lineas.join('\r\n')}`,
    `errores-importacion-${sufijoFecha()}.csv`,
    'text/csv;charset=utf-8',
  )
}
