import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ErrorStateProps {
  mensaje: string
  onReintentar?: () => void
  titulo?: string
}

export function ErrorState({
  mensaje,
  onReintentar,
  titulo = 'No se pudieron cargar los datos',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-destructive">{titulo}</p>
          <p className="text-sm text-muted-foreground">{mensaje}</p>
        </div>
      </div>
      {onReintentar ? (
        <Button variant="outline" size="sm" onClick={onReintentar}>
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}
