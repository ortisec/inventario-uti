import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatearNumero } from '@uti/shared'

interface PaginationProps {
  pagina: number
  tamanoPagina: number
  total: number
  onCambiarPagina: (pagina: number) => void
}

export function Pagination({
  pagina,
  tamanoPagina,
  total,
  onCambiarPagina,
}: PaginationProps) {
  const totalPaginas = Math.max(1, Math.ceil(total / tamanoPagina))
  const desde = total === 0 ? 0 : (pagina - 1) * tamanoPagina + 1
  const hasta = Math.min(pagina * tamanoPagina, total)

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t px-1 py-3 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Mostrando <span className="font-medium text-foreground">{formatearNumero(desde)}</span>–
        <span className="font-medium text-foreground">{formatearNumero(hasta)}</span> de{' '}
        <span className="font-medium text-foreground">{formatearNumero(total)}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onCambiarPagina(pagina - 1)}
          disabled={pagina <= 1}
        >
          <ChevronLeft />
          Anterior
        </Button>
        <span className="text-sm text-muted-foreground">
          {pagina} / {totalPaginas}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onCambiarPagina(pagina + 1)}
          disabled={pagina >= totalPaginas}
        >
          Siguiente
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
