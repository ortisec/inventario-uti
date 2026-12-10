import { useState } from 'react'
import { Download, FileSpreadsheet, FileText, Table2 } from 'lucide-react'
import { toast } from 'sonner'
import { formatearNumero } from '@uti/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/feedback'
import { cn, mensajeError } from '@/lib/utils'
import { listarTodosLosEquipos, type FiltrosListaEquipos } from '@/features/equipos/api'

type Formato = 'xlsx' | 'csv' | 'pdf'

const FORMATOS: {
  valor: Formato
  titulo: string
  descripcion: string
  icono: typeof FileSpreadsheet
}[] = [
  {
    valor: 'xlsx',
    titulo: 'Excel (.xlsx)',
    descripcion: 'Con formato, totales y filtros listos para editar.',
    icono: FileSpreadsheet,
  },
  {
    valor: 'csv',
    titulo: 'CSV',
    descripcion: 'Texto plano compatible con cualquier sistema.',
    icono: Table2,
  },
  {
    valor: 'pdf',
    titulo: 'PDF',
    descripcion: 'Documento imprimible para archivo o presentación.',
    icono: FileText,
  },
]

interface ExportarDialogProps {
  abierto: boolean
  onCambiar: (abierto: boolean) => void
  filtros: Omit<FiltrosListaEquipos, 'page' | 'pageSize'>
  total: number
  resumen: string
  entidad: string
}

export function ExportarDialog({
  abierto,
  onCambiar,
  filtros,
  total,
  resumen,
  entidad,
}: ExportarDialogProps) {
  const [formato, setFormato] = useState<Formato>('xlsx')
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function exportar() {
    setGenerando(true)
    setError(null)
    try {
      const filas = await listarTodosLosEquipos(filtros)
      if (filas.length === 0) throw new Error('No hay equipos para exportar con estos filtros.')

      if (formato === 'xlsx') {
        const { exportarInventarioExcel } = await import('@/features/reportes/excel')
        await exportarInventarioExcel(filas, entidad, resumen)
      } else if (formato === 'csv') {
        const { exportarInventarioCsv } = await import('@/features/reportes/excel')
        exportarInventarioCsv(filas)
      } else {
        const { generarPdfInventario } = await import('@/features/reportes/pdf')
        await generarPdfInventario(filas, entidad, resumen)
      }

      toast.success(`${formatearNumero(filas.length)} equipos exportados`)
      onCambiar(false)
    } catch (exportError) {
      setError(mensajeError(exportError))
    } finally {
      setGenerando(false)
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={(valor) => !generando && onCambiar(valor)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Exportar inventario</DialogTitle>
          <DialogDescription>
            Se exportarán <strong>{formatearNumero(total)}</strong> equipos que coinciden con los
            filtros actuales.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {FORMATOS.map((opcion) => (
            <label
              key={opcion.valor}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                formato === opcion.valor ? 'border-primary bg-primary/5' : 'hover:bg-muted',
              )}
            >
              <input
                type="radio"
                name="formato-exportacion"
                value={opcion.valor}
                checked={formato === opcion.valor}
                onChange={() => setFormato(opcion.valor)}
                className="mt-1 accent-primary"
              />
              <opcion.icono className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <span>
                <span className="block text-sm font-medium">{opcion.titulo}</span>
                <span className="block text-xs text-muted-foreground">{opcion.descripcion}</span>
              </span>
            </label>
          ))}
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onCambiar(false)} disabled={generando}>
            Cancelar
          </Button>
          <Button onClick={() => void exportar()} disabled={generando}>
            {generando ? <Spinner /> : <Download />}
            Descargar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
