import { Badge, type BadgeProps } from '@/components/ui/badge'
import {
  CONDICION_LABELS,
  ESTADO_LABELS,
  type CondicionEquipo,
  type EstadoEquipo,
} from '@uti/shared'

const VARIANTE_ESTADO: Record<EstadoEquipo, BadgeProps['variant']> = {
  operativo: 'success',
  mantenimiento: 'warning',
  observado: 'danger',
  almacen: 'secondary',
  baja: 'outline',
}

const VARIANTE_CONDICION: Record<CondicionEquipo, BadgeProps['variant']> = {
  bueno: 'success',
  regular: 'warning',
  malo: 'danger',
}

export function EstadoBadge({ estado }: { estado: EstadoEquipo }) {
  return <Badge variant={VARIANTE_ESTADO[estado]}>{ESTADO_LABELS[estado]}</Badge>
}

export function CondicionBadge({ condicion }: { condicion: CondicionEquipo }) {
  return <Badge variant={VARIANTE_CONDICION[condicion]}>{CONDICION_LABELS[condicion]}</Badge>
}
