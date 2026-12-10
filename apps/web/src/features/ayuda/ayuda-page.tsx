import { BookOpen, FileSpreadsheet, QrCode, ShieldCheck } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const TEMAS = [
  {
    icono: BookOpen,
    titulo: 'Primeros pasos',
    detalle:
      'Crea las áreas de la municipalidad, luego registra los equipos y asígnalos a un área. Cada computadora puede tener sus componentes asociados.',
  },
  {
    icono: FileSpreadsheet,
    titulo: 'Carga masiva',
    detalle:
      'Descarga la plantilla de Excel, completa una fila por equipo y súbela. El sistema valida cada fila antes de guardar y te muestra los errores para corregirlos.',
  },
  {
    icono: QrCode,
    titulo: 'Etiquetas QR',
    detalle:
      'Genera etiquetas con el código patrimonial. Al escanear el QR se abre la ficha del equipo para consultar su estado y ubicación.',
  },
  {
    icono: ShieldCheck,
    titulo: 'Seguridad',
    detalle:
      'Solo las cuentas creadas por la UTI pueden acceder. La base de datos aplica reglas de seguridad por fila, así que ningún dato queda expuesto sin sesión.',
  },
]

export function AyudaPage() {
  return (
    <div>
      <PageHeader
        titulo="Ayuda"
        descripcion="Guía rápida para operar el inventario sin conocimientos técnicos."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {TEMAS.map((tema) => (
          <Card key={tema.titulo}>
            <CardHeader className="flex-row items-center gap-3">
              <span className="rounded-lg bg-primary/10 p-2 text-primary">
                <tema.icono className="size-5" aria-hidden="true" />
              </span>
              <CardTitle>{tema.titulo}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">{tema.detalle}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Buenas prácticas</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc space-y-2 text-sm text-muted-foreground">
            <li>
              Usa el código patrimonial impreso en el bien; si no existe, genera uno con la UTI.
            </li>
            <li>
              Antes de dar de baja una computadora, verifica que sus componentes sigan siendo
              útiles.
            </li>
            <li>
              Mantén actualizado el usuario asignado para saber quién es responsable del equipo.
            </li>
            <li>Exporta el inventario al cierre de cada mes como respaldo de gestión.</li>
          </ul>
        </CardContent>
      </Card>

      <p className="mt-6 text-sm text-muted-foreground">
        ¿Necesitas soporte? Contacta a la Unidad de Tecnologías de la Información de la
        Municipalidad Distrital de Pueblo Nuevo.
      </p>
    </div>
  )
}
