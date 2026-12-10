import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, MonitorSmartphone, Package, Pencil } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { formatearNumero } from '@uti/shared'
import { CondicionBadge, EstadoBadge } from '@/components/estado-badge'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PantallaCarga } from '@/components/ui/feedback'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mensajeError } from '@/lib/utils'
import { AreaFormDialog } from './area-form-dialog'
import { listarEquiposDeArea, obtenerArea } from './api'

export function AreaDetailPage() {
  const { id } = useParams()
  const areaId = Number(id)
  const [editarAbierto, setEditarAbierto] = useState(false)

  const {
    data: area,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['areas', areaId],
    queryFn: () => obtenerArea(areaId),
    enabled: Number.isInteger(areaId) && areaId > 0,
  })

  const { data: equipos, isLoading: cargandoEquipos } = useQuery({
    queryKey: ['areas', areaId, 'equipos'],
    queryFn: () => listarEquiposDeArea(areaId),
    enabled: Number.isInteger(areaId) && areaId > 0,
  })

  if (isLoading) return <PantallaCarga />

  if (isError) {
    return (
      <ErrorState
        mensaje={mensajeError(error)}
        onReintentar={() => void refetch()}
        titulo="No se pudo cargar el área"
      />
    )
  }

  if (!area) {
    return (
      <EmptyState
        titulo="Área no encontrada"
        descripcion="El área que buscas no existe o fue eliminada."
        accion={
          <Button asChild variant="outline">
            <Link to="/areas">Volver a áreas</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div>
      <Link
        to="/areas"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Volver a áreas
      </Link>

      <PageHeader
        titulo={area.nombre}
        descripcion={[area.piso_ubicacion, area.responsable].filter(Boolean).join(' · ') || undefined}
        acciones={
          <>
            <Badge variant={area.activo ? 'success' : 'secondary'}>
              {area.activo ? 'Área activa' : 'Área inactiva'}
            </Badge>
            <Button variant="outline" onClick={() => setEditarAbierto(true)}>
              <Pencil />
              Editar
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { etiqueta: 'Equipos activos', valor: area.total_equipos },
          { etiqueta: 'Computadoras', valor: area.computadoras },
          { etiqueta: 'Componentes', valor: area.componentes },
          { etiqueta: 'Sin componentes', valor: area.principales_sin_componentes },
        ].map((item) => (
          <div key={item.etiqueta} className="rounded-xl border bg-card px-4 py-3 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {item.etiqueta}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatearNumero(item.valor)}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <MonitorSmartphone className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Equipos del área</h2>
        </div>

        {cargandoEquipos ? (
          <div className="p-4 text-sm text-muted-foreground">Cargando equipos…</div>
        ) : !equipos || equipos.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icono={Package}
              titulo="Esta área todavía no tiene equipos"
              descripcion="Cuando registres equipos y los asignes a esta área aparecerán aquí."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Marca / modelo</TableHead>
                <TableHead>Serie</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Condición</TableHead>
                <TableHead>Componente de</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipos.map((equipo) => (
                <TableRow key={equipo.id}>
                  <TableCell className="font-medium">
                    {equipo.codigo_patrimonial ?? 'Sin código'}
                  </TableCell>
                  <TableCell>{equipo.tipo_nombre}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {[equipo.marca, equipo.modelo].filter(Boolean).join(' ') || '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{equipo.serie ?? '—'}</TableCell>
                  <TableCell>
                    <EstadoBadge estado={equipo.estado} />
                  </TableCell>
                  <TableCell>
                    <CondicionBadge condicion={equipo.condicion} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {equipo.padre_codigo ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <AreaFormDialog
        abierto={editarAbierto}
        onCambiar={setEditarAbierto}
        area={area}
      />
    </div>
  )
}
