import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/feedback'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ConfirmDialogProps {
  abierto: boolean
  onCambiar: (abierto: boolean) => void
  titulo: string
  descripcion: string
  textoConfirmar?: string
  textoCancelar?: string
  variante?: 'default' | 'destructive'
  onConfirmar: () => void
  cargando?: boolean
}

export function ConfirmDialog({
  abierto,
  onCambiar,
  titulo,
  descripcion,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  variante = 'default',
  onConfirmar,
  cargando = false,
}: ConfirmDialogProps) {
  return (
    <Dialog open={abierto} onOpenChange={(valor) => !cargando && onCambiar(valor)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onCambiar(false)} disabled={cargando}>
            {textoCancelar}
          </Button>
          <Button variant={variante} onClick={onConfirmar} disabled={cargando}>
            {cargando ? <Spinner /> : null}
            {textoConfirmar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
