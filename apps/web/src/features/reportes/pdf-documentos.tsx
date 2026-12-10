import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import {
  CONDICION_LABELS,
  ESTADO_LABELS,
  formatearMoneda,
  type EquipoInventario,
} from '@uti/shared'

const COLOR_PRIMARIO = '#0f766e'
const COLOR_TEXTO = '#0f172a'
const COLOR_SECUNDARIO = '#475569'
const COLOR_BORDE = '#e2e8f0'

const estilos = StyleSheet.create({
  pagina: {
    paddingTop: 28,
    paddingBottom: 34,
    paddingHorizontal: 28,
    fontSize: 8,
    fontFamily: 'Helvetica',
    color: COLOR_TEXTO,
  },
  encabezado: {
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: COLOR_PRIMARIO,
    paddingBottom: 6,
  },
  entidad: { fontSize: 12, fontFamily: 'Helvetica-Bold' },
  titulo: { fontSize: 15, fontFamily: 'Helvetica-Bold', marginTop: 2 },
  subtitulo: { fontSize: 8, color: COLOR_SECUNDARIO, marginTop: 2 },
  filaEncabezado: {
    flexDirection: 'row',
    backgroundColor: COLOR_PRIMARIO,
    paddingVertical: 4,
  },
  textoEncabezado: { color: '#ffffff', fontFamily: 'Helvetica-Bold', fontSize: 7 },
  fila: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR_BORDE,
    paddingVertical: 3,
  },
  filaAlterna: { backgroundColor: '#f8fafc' },
  celda: { paddingHorizontal: 3 },
  pie: {
    position: 'absolute',
    bottom: 14,
    left: 28,
    right: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7,
    color: COLOR_SECUNDARIO,
  },
})

const COLUMNAS: { titulo: string; ancho: string; clave: string }[] = [
  { titulo: 'Código', ancho: '15%', clave: 'codigo' },
  { titulo: 'Tipo', ancho: '13%', clave: 'tipo' },
  { titulo: 'Marca / modelo', ancho: '18%', clave: 'marca' },
  { titulo: 'Serie', ancho: '12%', clave: 'serie' },
  { titulo: 'Área', ancho: '17%', clave: 'area' },
  { titulo: 'Estado', ancho: '11%', clave: 'estado' },
  { titulo: 'Condición', ancho: '8%', clave: 'condicion' },
  { titulo: 'Costo', ancho: '6%', clave: 'costo' },
]

function valorColumna(equipo: EquipoInventario, clave: string): string {
  switch (clave) {
    case 'codigo':
      return equipo.codigo_patrimonial ?? '—'
    case 'tipo':
      return equipo.tipo_nombre
    case 'marca':
      return [equipo.marca, equipo.modelo].filter(Boolean).join(' ') || '—'
    case 'serie':
      return equipo.serie ?? '—'
    case 'area':
      return equipo.area_nombre ?? 'Sin área'
    case 'estado':
      return ESTADO_LABELS[equipo.estado]
    case 'condicion':
      return CONDICION_LABELS[equipo.condicion]
    case 'costo':
      return equipo.costo === null ? '—' : formatearMoneda(equipo.costo)
    default:
      return '—'
  }
}

export function DocumentoInventario({
  entidad,
  resumen,
  filas,
  generadoEn,
}: {
  entidad: string
  resumen: string
  filas: EquipoInventario[]
  generadoEn: string
}) {
  return (
    <Document
      title="Inventario de equipos tecnológicos"
      author={entidad}
      subject="Inventario UTI"
    >
      <Page size="A4" orientation="landscape" style={estilos.pagina}>
        <View style={estilos.encabezado}>
          <Text style={estilos.entidad}>{entidad}</Text>
          <Text style={estilos.titulo}>Inventario de equipos tecnológicos</Text>
          <Text style={estilos.subtitulo}>
            {resumen} · {filas.length} registros · Generado el {generadoEn}
          </Text>
        </View>

        <View style={estilos.filaEncabezado}>
          {COLUMNAS.map((columna) => (
            <View key={columna.clave} style={[estilos.celda, { width: columna.ancho }]}>
              <Text style={estilos.textoEncabezado}>{columna.titulo}</Text>
            </View>
          ))}
        </View>

        {filas.map((equipo, indice) => (
          <View
            key={equipo.id}
            style={[estilos.fila, indice % 2 === 1 ? estilos.filaAlterna : {}]}
            wrap={false}
          >
            {COLUMNAS.map((columna) => (
              <View key={columna.clave} style={[estilos.celda, { width: columna.ancho }]}>
                <Text>{valorColumna(equipo, columna.clave)}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={estilos.pie} fixed>
          <Text>Inventario UTI · Documento generado automáticamente</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}

const estilosEtiqueta = StyleSheet.create({
  pagina: {
    padding: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    fontFamily: 'Helvetica',
  },
  etiqueta: {
    width: '33.33%',
    height: 99,
    padding: 5,
    borderWidth: 0.5,
    borderColor: '#94a3b8',
    borderStyle: 'dashed',
    flexDirection: 'row',
    gap: 5,
  },
  qr: { width: 46, height: 46, marginTop: 2 },
  contenido: { flex: 1, justifyContent: 'flex-start' },
  codigo: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: COLOR_TEXTO },
  tipo: { fontSize: 7, marginTop: 1, color: COLOR_SECUNDARIO },
  detalle: { fontSize: 6, marginTop: 1, color: COLOR_SECUNDARIO },
  entidad: {
    fontSize: 5.5,
    marginTop: 'auto',
    color: '#64748b',
    textTransform: 'uppercase',
  },
})

export interface EtiquetaEquipo extends EquipoInventario {
  qrDataUrl: string
}

export function DocumentoEtiquetas({
  etiquetas,
  entidad,
}: {
  etiquetas: EtiquetaEquipo[]
  entidad: string
}) {
  return (
    <Document title="Etiquetas QR de equipos" author={entidad}>
      <Page size="A4" style={estilosEtiqueta.pagina}>
        {etiquetas.map((equipo) => (
          <View key={equipo.id} style={estilosEtiqueta.etiqueta} wrap={false}>
            <Image src={equipo.qrDataUrl} style={estilosEtiqueta.qr} />
            <View style={estilosEtiqueta.contenido}>
              <Text style={estilosEtiqueta.codigo}>
                {equipo.codigo_patrimonial ?? `Equipo #${equipo.id}`}
              </Text>
              <Text style={estilosEtiqueta.tipo}>{equipo.tipo_nombre}</Text>
              <Text style={estilosEtiqueta.detalle}>
                {[equipo.marca, equipo.modelo].filter(Boolean).join(' ') || 'Sin marca'}
              </Text>
              <Text style={estilosEtiqueta.detalle}>{equipo.area_nombre ?? 'Sin área'}</Text>
              <Text style={estilosEtiqueta.entidad}>{entidad}</Text>
            </View>
          </View>
        ))}
      </Page>
    </Document>
  )
}
