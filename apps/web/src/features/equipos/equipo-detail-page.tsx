import { useState, type ReactNode } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Boxes,
  Link2,
  Link2Off,
  Pencil,
  Plus,
  Power,
  Search,
  Wrench,
} from 'lucide-react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import {
  ESTADO_LABELS,
  formatearFecha,
  formatearMoneda,
  formatearNumero,
  type EquipoInventario,
} from '@uti/shared'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { CondicionBadge, EstadoBadge } from '@/components/estado-badge'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { PantallaCarga, Skeleton, Spinner } from '@/components/ui/feedback'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mensajeError } from '@/lib/utils'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import {
  actualizarEquipo,
  listarComponentes,
  listarComponentesSueltos,
  obtenerEquipo,
} from './api'

function Dato({ etiqueta, valor }: { etiqueta: string; valor: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {etiqueta}
      </dt>
      <dd className="mt-0.5 text-sm">{valor}</dd>
    </div>
  )
}

function AsociarComponenteDialog({
  abierto,
  onCambiar,
  equipoPadreId,
}: {
  abierto: boolean
  onCambiar: (abierto: boolean) => void
  equipoPadreId: number
}) {
  const queryClient = useQueryClient()
  const [busqueda, setBusqueda] = useState('')
  const termino = useDebouncedValue(busqueda, 300)

  const { data, isLoading } = useQuery({
    queryKey: ['componentes-sueltos', termino],
    queryFn: () => listarComponentesSueltos(termino),
    enabled: abierto,
    placeholderData: keepPreviousData,
  })

  const asociar = useMutation({
    mutationFn: (componente: EquipoInventario) =>
      actualizarEquipo(componente.id, { equipo_padre_id: equipoPadreId }),
    onSuccess: (componente) => {
      toast.success(`Componente asociado: ${componente.codigo_patrimonial ?? `#${componente.id}`}`)
      void queryClient.invalidateQueries({ queryKey: ['equipos'] })
      void queryClient.invalidateQueries({ queryKey: ['equipo', equipoPadreId] })
      void queryClient.invalidateQueries({ queryKey: ['componentes', equipoPadreId] })
      void queryClient.invalidateQueries({ queryKey: ['componentes-sueltos'] })
      onCambiar(false)
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  return (
    <Dialog open={abierto} onOpenChange={onCambiar}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Asociar componente existente</DialogTitle>
          <DialogDescription>
            Selecciona un componente registrado que no esté asignado a otro equipo.
          </DialogDescription>
        </DialogHeader>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por código, marca o serie"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            autoFocus
          />
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, indice) => (
              <Skeleton key={indice} className="h-14 w-full" />
            ))
          ) : !data?.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No hay componentes sueltos que coincidan.
            </p>
          ) : (
            data.map((componente) => (
              <button
                key={componente.id}
                type="button"
                disabled={asociar.isPending}
                onClick={() => asociar.mutate(componente)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors hover:bg-muted disabled:opacity-60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {componente.codigo_patrimonial ?? 'Sin código'} · {componente.tipo_nombre}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[componente.marca, componente.modelo, componente.serie]
                      .filter(Boolean)
                      .join(' · ') || 'Sin detalles'}
                  </span>
                </span>
                {asociar.isPending && asociar.variables?.id === componente.id ? (
                  <Spinner />
                ) : (
                  <Link2 className="size-4 shrink-0 text-muted-foreground" />
                )}
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function EquipoDetailPage() {
  const { id } = useParams()
  const equipoId = Number(id)
  const queryClient = useQueryClient()

  const [bajaAbierta, setBajaAbierta] = useState(false)
  const [reactivarAbierta, setReactivarAbierta] = useState(false)
  const [asociarAbierto, setAsociarAbierto] = useState(false)
  const [desasociar, setDesasociar] = useState<EquipoInventario | null>(null)

  const {
    data: equipo,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['equipo', equipoId],
    queryFn: () => obtenerEquipo(equipoId),
    enabled: Number.isInteger(equipoId) && equipoId > 0,
  })

  const { data: componentes, isLoading: cargandoComponentes } = useQuery({
    queryKey: ['componentes', equipoId],
    queryFn: () => listarComponentes(equipoId),
    enabled: Boolean(equipo) && !equipo?.es_componente,
  })

  function invalidar() {
    void queryClient.invalidateQueries({ queryKey: ['equipos'] })
    void queryClient.invalidateQueries({ queryKey: ['equipo', equipoId] })
    void queryClient.invalidateQueries({ queryKey: ['componentes', equipoId] })
    void queryClient.invalidateQueries({ queryKey: ['areas'] })
    void queryClient.invalidateQueries({ queryKey: ['resumen-general'] })
    void queryClient.invalidateQueries({ queryKey: ['resumen-tipos'] })
    void queryClient.invalidateQueries({ queryKey: ['resumen-estados'] })
    void queryClient.invalidateQueries({ queryKey: ['equipos-recientes'] })
    void queryClient.invalidateQueries({ queryKey: ['equipos-padre'] })
  }

  const darDeBaja = useMutation({
    mutationFn: () => actualizarEquipo(equipoId, { estado: 'baja' }),
    onSuccess: () => {
      toast.success('Equipo dado de baja')
      setBajaAbierta(false)
      invalidar()
    },
    onError: (mutationError) => toast.error(mensajeError(mutationError)),
  })

  const reactivar = useMutation({
    mutationFn: () => actualizarEquipo(equipoId, { estado: 'operativo', activo: true }),
    onSuccess: () => {
      toast.success('Equipo reactivado como operativo')
      setReactivarAbierta(false)
      invalidar()
    },
    onError: (mutationError) => toast.error(mensajeError(mutationError)),
  })

  const quitarComponente = useMutation({
    mutationFn: (componente: EquipoInventario) =>
      actualizarEquipo(componente.id, { equipo_padre_id: null, estado: 'almacen' }),
    onSuccess: () => {
      toast.success('Componente desasociado y enviado a almacén')
      setDesasociar(null)
      invalidar()
    },
    onError: (mutationError) => toast.error(mensajeError(mutationError)),
  })

  if (isLoading) return <PantallaCarga mensaje="Cargando equipo…" />

  if (isError) {
    return (
      <ErrorState
        mensaje={mensajeError(error)}
        onReintentar={() => void refetch()}
        titulo="No se pudo cargar el equipo"
      />
    )
  }

  if (!equipo) {
    return (
      <EmptyState
        titulo="Equipo no encontrado"
        descripcion="El equipo que buscas no existe o fue eliminado del inventario."
        accion={
          <Button asChild variant="outline">
            <Link to="/equipos">Volver al inventario</Link>
          </Button>
        }
      />
    )
  }

  const estaDeBaja = equipo.estado === 'baja'

  return (
    <div>
      <Link
        to="/equipos"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver al inventario
      </Link>

      <PageHeader
        titulo={equipo.codigo_patrimonial ?? `Equipo #${equipo.id}`}
        descripcion={[equipo.tipo_nombre, equipo.marca, equipo.modelo]
          .filter(Boolean)
          .join(' · ')}
        acciones={
          <>
            <Button asChild variant="outline">
              <Link to={`/equipos/${equipo.id}/editar`}>
                <Pencil />
                Editar
              </Link>
            </Button>
            {estaDeBaja ? (
              <Button onClick={() => setReactivarAbierta(true)}>
                <Power />
                Reactivar
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setBajaAbierta(true)}>
                <Link2Off />
                Dar de baja
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <EstadoBadge estado={equipo.estado} />
        <CondicionBadge condicion={equipo.condicion} />
        {equipo.es_componente ? <Badge variant="secondary">Componente</Badge> : null}
        {!equipo.activo ? <Badge variant="outline">Registro inactivo</Badge> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Información del equipo</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Dato etiqueta="Tipo" valor={equipo.tipo_nombre} />
              <Dato etiqueta="Código patrimonial" valor={equipo.codigo_patrimonial ?? '—'} />
              <Dato etiqueta="Marca" valor={equipo.marca ?? '—'} />
              <Dato etiqueta="Modelo" valor={equipo.modelo ?? '—'} />
              <Dato etiqueta="Serie" valor={equipo.serie ?? '—'} />
              <Dato etiqueta="Área" valor={equipo.area_nombre ?? 'Sin área / almacén'} />
              <Dato etiqueta="Usuario asignado" valor={equipo.usuario_asignado ?? '—'} />
              <Dato
                etiqueta="Estado"
                valor={ESTADO_LABELS[equipo.estado]}
              />
              <Dato etiqueta="Fecha de adquisición" valor={formatearFecha(equipo.fecha_adquisicion)} />
              <Dato etiqueta="Garantía hasta" valor={formatearFecha(equipo.garantia_hasta)} />
              <Dato etiqueta="Proveedor" valor={equipo.proveedor ?? '—'} />
              <Dato etiqueta="Costo" valor={formatearMoneda(equipo.costo)} />
              <Dato
                etiqueta="Observaciones"
                valor={equipo.observaciones ?? '—'}
              />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ubicación en el inventario</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {equipo.equipo_padre_id ? (
              <div className="rounded-lg border p-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Componente de
                </p>
                <Link
                  to={`/equipos/${equipo.equipo_padre_id}`}
                  className="mt-1 inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                >
                  <Link2 className="size-3.5" />
                  {equipo.padre_codigo ?? `Equipo #${equipo.equipo_padre_id}`}
                </Link>
              </div>
            ) : (
              <div className="rounded-lg border p-3 text-muted-foreground">
                Es un equipo principal o un componente suelto.
              </div>
            )}

            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Componentes asociados
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {equipo.es_componente ? '—' : formatearNumero(componentes?.length ?? 0)}
              </p>
            </div>

            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Registrado
              </p>
              <p className="mt-1">{formatearFecha(equipo.created_at.slice(0, 10))}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {!equipo.es_componente ? (
        <Card className="mt-4">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Componentes</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Monitores, teclados, mouse y otros bienes asociados a este equipo.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setAsociarAbierto(true)}>
                <Link2 />
                Asociar existente
              </Button>
              <Button asChild>
                <Link to={`/equipos/nuevo?padre=${equipo.id}`}>
                  <Plus />
                  Agregar componente
                </Link>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-2">
            {cargandoComponentes ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, indice) => (
                  <Skeleton key={indice} className="h-10 w-full" />
                ))}
              </div>
            ) : !componentes?.length ? (
              <EmptyState
                icono={Boxes}
                titulo="Sin componentes registrados"
                descripcion="Agrega el monitor, teclado, mouse o UPS que acompañan a este equipo."
              />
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
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {componentes.map((componente) => (
                    <TableRow key={componente.id}>
                      <TableCell>
                        <Link
                          to={`/equipos/${componente.id}`}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {componente.codigo_patrimonial ?? 'Sin código'}
                        </Link>
                      </TableCell>
                      <TableCell>{componente.tipo_nombre}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {[componente.marca, componente.modelo].filter(Boolean).join(' ') || '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {componente.serie ?? '—'}
                      </TableCell>
                      <TableCell>
                        <EstadoBadge estado={componente.estado} />
                      </TableCell>
                      <TableCell>
                        <CondicionBadge condicion={componente.condicion} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            title="Editar componente"
                            aria-label={`Editar ${componente.codigo_patrimonial ?? 'componente'}`}
                          >
                            <Link to={`/equipos/${componente.id}/editar`}>
                              <Pencil />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Desasociar componente"
                            aria-label={`Desasociar ${componente.codigo_patrimonial ?? 'componente'}`}
                            onClick={() => setDesasociar(componente)}
                          >
                            <Wrench />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}

      <ConfirmDialog
        abierto={bajaAbierta}
        onCambiar={setBajaAbierta}
        titulo="Dar de baja el equipo"
        descripcion={
          componentes?.length
            ? `El equipo quedará en estado "baja" y sus ${componentes.length} componentes pasarán a almacén sin equipo principal.`
            : 'El equipo quedará en estado "baja" y dejará de contar como operativo.'
        }
        textoConfirmar="Dar de baja"
        variante="destructive"
        cargando={darDeBaja.isPending}
        onConfirmar={() => darDeBaja.mutate()}
      />

      <ConfirmDialog
        abierto={reactivarAbierta}
        onCambiar={setReactivarAbierta}
        titulo="Reactivar equipo"
        descripcion="El equipo volverá al estado operativo y podrá recibir componentes nuevamente."
        textoConfirmar="Reactivar"
        cargando={reactivar.isPending}
        onConfirmar={() => reactivar.mutate()}
      />

      <ConfirmDialog
        abierto={Boolean(desasociar)}
        onCambiar={(abierto) => {
          if (!abierto) setDesasociar(null)
        }}
        titulo="Desasociar componente"
        descripcion={
          desasociar
            ? `El componente ${desasociar.codigo_patrimonial ?? `#${desasociar.id}`} quedará libre y en estado almacén. Podrás asignarlo a otro equipo cuando quieras.`
            : ''
        }
        textoConfirmar="Desasociar"
        cargando={quitarComponente.isPending}
        onConfirmar={() => desasociar && quitarComponente.mutate(desasociar)}
      />

      <AsociarComponenteDialog
        abierto={asociarAbierto}
        onCambiar={setAsociarAbierto}
        equipoPadreId={equipo.id}
      />
    </div>
  )
}
