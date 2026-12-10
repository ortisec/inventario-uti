import { pdf } from '@react-pdf/renderer'
import { formatearFecha, type EquipoInventario } from '@uti/shared'
import { descargarBlob, sufijoFecha } from '@/lib/descargas'
import {
  DocumentoEtiquetas,
  DocumentoInventario,
  type EtiquetaEquipo,
} from './pdf-documentos'

export async function generarPdfInventario(
  filas: EquipoInventario[],
  entidad: string,
  resumen: string,
): Promise<void> {
  const documento = (
    <DocumentoInventario
      entidad={entidad}
      resumen={resumen}
      filas={filas}
      generadoEn={formatearFecha(sufijoFecha())}
    />
  )
  const blob = await pdf(documento).toBlob()
  descargarBlob(blob, `inventario-uti-${sufijoFecha()}.pdf`)
}

export async function generarEtiquetasQr(
  equipos: EquipoInventario[],
  entidad: string,
): Promise<void> {
  const qrcode = (await import('qrcode')).default
  const base = window.location.origin
  const etiquetas: EtiquetaEquipo[] = await Promise.all(
    equipos.map(async (equipo) => ({
      ...equipo,
      qrDataUrl: await qrcode.toDataURL(`${base}/equipos/${equipo.id}`, {
        margin: 0,
        width: 220,
        errorCorrectionLevel: 'M',
      }),
    })),
  )

  const documento = <DocumentoEtiquetas etiquetas={etiquetas} entidad={entidad} />
  const blob = await pdf(documento).toBlob()
  descargarBlob(blob, `etiquetas-qr-${sufijoFecha()}.pdf`)
}
