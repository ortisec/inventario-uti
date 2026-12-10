import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Info, Printer, QrCode, Search } from 'lucide-react'
import { toast } from 'sonner'
import { formatearNumero, type EquipoInventario } from '@uti/shared'
import { CondicionBadge, EstadoBadge } from '@/components/estado-badge'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Skeleton, Spinner } from '@/components/ui/feedback'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { obtenerConfiguracion } from '@/features/configuracion/api'
import { listarAreasActivas, listarTodosLosEquipos } from '@/features/equipos/api'
import { mensajeError } from '@/lib/utils'
import { useDebouncedValue } from '@/lib/use-debounced-value'

const LIMITE = 500

export function EtiquetasPage() {
  const [areaId, setAreaId] = useState<number | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const termino = useDebouncedValue(busqueda, 350)
  const [seleccionados, setSeleccionados] = useState<Map<number, EquipoInventario>>(() => new Map())
  const [generando, setGenerando] = useState(false)

  const { data: areas } = useQuery({ queryKey: ['areas-activas'], queryFn: listarAreasActivas })
  const { data: configuracion } = useQuery({
    queryKey: ['configuracion'],
    queryFn: obtenerConfiguracion,
  })

  const filtros = useMemo(
    () => ({
      q: termino,
      areaId,
      tipoId: null,
      estado: null,
      condicion: null,
      jerarquia: 'todos' as const,
    }),
    [termino, areaId],
  )

  const {
    data: equipos,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['equipos-etiquetas', filtros],
    queryFn: () => listarTodosLosEquipos(filtros, LIMITE),
  })

  function alternar(equipo: EquipoInventario) {
    setSeleccionados((anterior) => {
      const siguiente = new Map(anterior)
      if (siguiente.has(equipo.id)) siguiente.delete(equipo.id)
      else siguiente.set(equipo.id, equipo)
      return siguiente
    })
  }

  function seleccionarVisibles() {
    setSeleccionados((anterior) => {
      const siguiente = new Map(anterior)
      for (const equipo of equipos ?? []) siguiente.set(equipo.id, equipo)
      return siguiente
    })
  }

  async function generar() {
    if (seleccionados.size === 0) {
      toast.error('Selecciona al menos un equipo')
      return
    }
    setGenerando(true)
    try {
      const { generarEtiquetasQr } = await import('@/features/reportes/pdf')
      await generarEtiquetasQr(
        [...seleccionados.values()],
        configuracion?.entidad_nombre ?? 'Municipalidad Distrital de Pueblo Nuevo',
      )
      toast.success(`${formatearNumero(seleccionados.size)} etiquetas generadas`)
    } catch (generacionError) {
      toast.error(mensajeError(generacionError))
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Etiquetas QR"
        descripcion="Imprime etiquetas con el código patrimonial para identificar cada equipo."
        acciones={
          <Button onClick={() => void generar()} disabled={generando || seleccionados.size === 0}>
            {generando ? <Spinner /> : <Printer />}
            Generar PDF ({formatearNumero(seleccionados.size)})
          </Button>
        }
      />

      <Card className="mb-4">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Buscar por código, marca o serie"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar equipos para etiquetas"
            />
          </div>
          <div className="sm:w-64">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Área</span>
            <Select
              value={areaId ?? ''}
              onChange={(evento) =>
                setAreaId(evento.target.value ? Number(evento.target.value) : null)
              }
              aria-label="Filtrar por área"
            >
              <option value="">Todas las áreas</option>
              {areas?.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.nombre}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={seleccionarVisibles} disabled={!equipos?.length}>
              Seleccionar visibles
            </Button>
            <Button
              variant="ghost"
              onClick={() => setSeleccionados(new Map())}
              disabled={seleccionados.size === 0}
            >
              Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Info className="size-4" />
        <span>
          El QR abre la ficha interna del equipo. Para escanearlo se necesita una sesión activa.
        </span>
        {seleccionados.size > 0 ? (
          <Badge variant="default">{formatearNumero(seleccionados.size)} seleccionados</Badge>
        ) : null}
      </div>

      {isError ? (
        <ErrorState mensaje={mensajeError(error)} onReintentar={() => void refetch()} />
      ) : (
        <div className="rounded-xl border bg-card shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <QrCode className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Equipos disponibles</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              {formatearNumero(equipos?.length ?? 0)} visibles
              {equipos?.length === LIMITE ? ` (máximo ${LIMITE}, filtra por área)` : ''}
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, indice) => (
                <Skeleton key={indice} className="h-11 w-full" />
              ))}
            </div>
          ) : !equipos?.length ? (
            <div className="p-4">
              <EmptyState
                icono={QrCode}
                titulo="No hay equipos que coincidan"
                descripcion="Prueba con otro término de búsqueda o cambia el área."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10" />
                  <TableHead>Código</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Marca / modelo</TableHead>
                  <TableHead>Área</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Condición</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {equipos.map((equipo) => {
                  const marcado = seleccionados.has(equipo.id)
                  return (
                    <TableRow
                      key={equipo.id}
                      data-state={marcado ? 'selected' : undefined}
                      className="cursor-pointer"
                      onClick={() => alternar(equipo)}
                    >
                      <TableCell>
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={marcado}
                          onChange={() => alternar(equipo)}
                          onClick={(evento) => evento.stopPropagation()}
                          aria-label={`Seleccionar ${equipo.codigo_patrimonial ?? 'equipo'}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {equipo.codigo_patrimonial ?? 'Sin código'}
                      </TableCell>
                      <TableCell>{equipo.tipo_nombre}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {[equipo.marca, equipo.modelo].filter(Boolean).join(' ') || '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {equipo.area_nombre ?? 'Sin área'}
                      </TableCell>
                      <TableCell>
                        <EstadoBadge estado={equipo.estado} />
                      </TableCell>
                      <TableCell>
                        <CondicionBadge condicion={equipo.condicion} />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </div>
  )
}
