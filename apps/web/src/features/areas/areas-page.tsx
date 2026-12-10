import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Pencil, Plus, Power, Search } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { formatearNumero, type AreaResumen } from '@uti/shared'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/feedback'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mensajeError } from '@/lib/utils'
import { actualizarArea, listarAreas } from './api'
import { AreaFormDialog } from './area-form-dialog'

export function AreasPage() {
  const queryClient = useQueryClient()
  const [busqueda, setBusqueda] = useState('')
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [areaEnEdicion, setAreaEnEdicion] = useState<AreaResumen | null>(null)
  const [areaACambiar, setAreaACambiar] = useState<AreaResumen | null>(null)

  const {
    data: areas,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['areas'],
    queryFn: listarAreas,
  })

  const cambiarEstado = useMutation({
    mutationFn: (area: AreaResumen) => actualizarArea(area.id, { activo: !area.activo }),
    onSuccess: (_data, area) => {
      toast.success(area.activo ? 'Área desactivada' : 'Área reactivada')
      void queryClient.invalidateQueries({ queryKey: ['areas'] })
      setAreaACambiar(null)
    },
    onError: (mutationError) => toast.error(mensajeError(mutationError)),
  })

  const filtradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase()
    if (!termino) return areas ?? []
    return (areas ?? []).filter(
      (area) =>
        area.nombre.toLowerCase().includes(termino) ||
        (area.responsable ?? '').toLowerCase().includes(termino) ||
        (area.piso_ubicacion ?? '').toLowerCase().includes(termino),
    )
  }, [areas, busqueda])

  const totales = useMemo(() => {
    const lista = areas ?? []
    return {
      areas: lista.length,
      activas: lista.filter((area) => area.activo).length,
      computadoras: lista.reduce((total, area) => total + Number(area.computadoras), 0),
      componentes: lista.reduce((total, area) => total + Number(area.componentes), 0),
    }
  }, [areas])

  function abrirNueva() {
    setAreaEnEdicion(null)
    setDialogoAbierto(true)
  }

  function abrirEdicion(area: AreaResumen) {
    setAreaEnEdicion(area)
    setDialogoAbierto(true)
  }

  return (
    <div>
      <PageHeader
        titulo="Áreas municipales"
        descripcion="Organiza el inventario por área y consulta cuántos equipos tiene cada una."
        acciones={
          <Button onClick={abrirNueva}>
            <Plus />
            Nueva área
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { etiqueta: 'Áreas registradas', valor: totales.areas },
          { etiqueta: 'Áreas activas', valor: totales.activas },
          { etiqueta: 'Computadoras', valor: totales.computadoras },
          { etiqueta: 'Componentes', valor: totales.componentes },
        ].map((item) => (
          <div key={item.etiqueta} className="rounded-xl border bg-card px-4 py-3 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {item.etiqueta}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {isLoading ? <Skeleton className="h-6 w-10" /> : formatearNumero(item.valor)}
            </p>
          </div>
        ))}
      </div>

      {isError ? (
        <ErrorState mensaje={mensajeError(error)} onReintentar={() => void refetch()} />
      ) : (
        <div className="rounded-xl border bg-card shadow-sm">
          <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar por área, piso o responsable"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                aria-label="Buscar áreas"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {formatearNumero(filtradas.length)} de {formatearNumero(areas?.length ?? 0)} áreas
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, indice) => (
                <Skeleton key={indice} className="h-12 w-full" />
              ))}
            </div>
          ) : filtradas.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icono={Building2}
                titulo={busqueda ? 'No se encontraron áreas' : 'Aún no hay áreas registradas'}
                descripcion={
                  busqueda
                    ? 'Prueba con otro nombre, piso o responsable.'
                    : 'Crea la primera área para empezar a registrar equipos.'
                }
                accion={
                  busqueda ? (
                    <Button variant="outline" onClick={() => setBusqueda('')}>
                      Limpiar búsqueda
                    </Button>
                  ) : (
                    <Button onClick={abrirNueva}>
                      <Plus />
                      Nueva área
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Área</TableHead>
                  <TableHead>Ubicación</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead className="text-right">Equipos</TableHead>
                  <TableHead className="text-right">PCs</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((area) => (
                  <TableRow key={area.id}>
                    <TableCell>
                      <Link
                        to={`/areas/${area.id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {area.nombre}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {area.piso_ubicacion ?? '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {area.responsable ?? '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatearNumero(area.total_equipos)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatearNumero(area.computadoras)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={area.activo ? 'success' : 'secondary'}>
                        {area.activo ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Editar área"
                          aria-label={`Editar ${area.nombre}`}
                          onClick={() => abrirEdicion(area)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={area.activo ? 'Desactivar área' : 'Reactivar área'}
                          aria-label={`${area.activo ? 'Desactivar' : 'Reactivar'} ${area.nombre}`}
                          onClick={() => setAreaACambiar(area)}
                        >
                          <Power />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      <AreaFormDialog abierto={dialogoAbierto} onCambiar={setDialogoAbierto} area={areaEnEdicion} />

      <ConfirmDialog
        abierto={Boolean(areaACambiar)}
        onCambiar={(abierto) => {
          if (!abierto) setAreaACambiar(null)
        }}
        titulo={areaACambiar?.activo ? 'Desactivar área' : 'Reactivar área'}
        descripcion={
          areaACambiar?.activo
            ? `El área "${areaACambiar?.nombre}" dejará de estar disponible para asignar equipos. Sus ${formatearNumero(areaACambiar?.total_equipos)} equipos se conservan.`
            : `El área "${areaACambiar?.nombre}" volverá a estar disponible para asignar equipos.`
        }
        textoConfirmar={areaACambiar?.activo ? 'Desactivar' : 'Reactivar'}
        variante={areaACambiar?.activo ? 'destructive' : 'default'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => areaACambiar && cambiarEstado.mutate(areaACambiar)}
      />
    </div>
  )
}
