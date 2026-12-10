import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Download, PackageSearch, Pencil, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import {
  CONDICIONES_EQUIPO,
  CONDICION_LABELS,
  ESTADOS_EQUIPO,
  ESTADO_LABELS,
  PAGE_SIZES,
  formatearNumero,
  type CondicionEquipo,
  type EstadoEquipo,
} from '@uti/shared'
import { CondicionBadge, EstadoBadge } from '@/components/estado-badge'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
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
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { obtenerConfiguracion } from '@/features/configuracion/api'
import { ExportarDialog } from './exportar-dialog'
import {
  listarAreasActivas,
  listarEquipos,
  listarTiposEquipo,
  type JerarquiaFiltro,
} from './api'

function numeroParam(valor: string | null): number | null {
  if (!valor) return null
  const numero = Number(valor)
  return Number.isFinite(numero) && numero > 0 ? numero : null
}

const JERARQUIAS: { valor: JerarquiaFiltro; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos los registros' },
  { valor: 'principales', etiqueta: 'Solo equipos principales' },
  { valor: 'componentes', etiqueta: 'Solo componentes' },
  { valor: 'sueltos', etiqueta: 'Componentes sin asignar' },
]

export function EquiposPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [exportarAbierto, setExportarAbierto] = useState(false)
  const qUrl = searchParams.get('q') ?? ''
  const [busqueda, setBusqueda] = useState(qUrl)
  const qDepurada = useDebouncedValue(busqueda, 350)

  useEffect(() => {
    if (qDepurada === qUrl) return
    const params = new URLSearchParams(searchParams)
    if (qDepurada) params.set('q', qDepurada)
    else params.delete('q')
    params.delete('page')
    setSearchParams(params, { replace: true })
  }, [qDepurada, qUrl, searchParams, setSearchParams])

  const areaId = numeroParam(searchParams.get('area'))
  const tipoId = numeroParam(searchParams.get('tipo'))
  const estado = (searchParams.get('estado') as EstadoEquipo | null) ?? null
  const condicion = (searchParams.get('condicion') as CondicionEquipo | null) ?? null
  const jerarquia = (searchParams.get('jerarquia') as JerarquiaFiltro | null) ?? 'todos'
  const pagina = numeroParam(searchParams.get('page')) ?? 1
  const tamanoCrudo = numeroParam(searchParams.get('pageSize')) ?? 25
  const tamanoPagina = (PAGE_SIZES as readonly number[]).includes(tamanoCrudo) ? tamanoCrudo : 25

  const filtros = useMemo(
    () => ({
      q: qUrl,
      areaId,
      tipoId,
      estado,
      condicion,
      jerarquia,
      page: pagina,
      pageSize: tamanoPagina,
    }),
    [qUrl, areaId, tipoId, estado, condicion, jerarquia, pagina, tamanoPagina],
  )

  const { data, isLoading, isPlaceholderData, isError, error, refetch } = useQuery({
    queryKey: ['equipos', filtros],
    queryFn: () => listarEquipos(filtros),
    placeholderData: keepPreviousData,
  })

  const { data: areas } = useQuery({ queryKey: ['areas-activas'], queryFn: listarAreasActivas })
  const { data: tipos } = useQuery({ queryKey: ['tipos-equipo'], queryFn: listarTiposEquipo })
  const { data: configuracion } = useQuery({
    queryKey: ['configuracion'],
    queryFn: obtenerConfiguracion,
  })

  function cambiarFiltro(clave: string, valor: string) {
    const params = new URLSearchParams(searchParams)
    if (valor) params.set(clave, valor)
    else params.delete(clave)
    if (clave !== 'page') params.delete('page')
    setSearchParams(params, { replace: true })
  }

  function limpiarFiltros() {
    setBusqueda('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const filtrosActivos = Boolean(
    qUrl || areaId || tipoId || estado || condicion || jerarquia !== 'todos',
  )

  const resumenFiltros = [
    'Inventario completo',
    areaId ? `Área: ${areas?.find((area) => area.id === areaId)?.nombre ?? areaId}` : null,
    tipoId ? `Tipo: ${tipos?.find((tipo) => tipo.id === tipoId)?.nombre ?? tipoId}` : null,
    estado ? `Estado: ${ESTADO_LABELS[estado]}` : null,
    qUrl ? `Búsqueda: "${qUrl}"` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div>
      <PageHeader
        titulo="Inventario de equipos"
        descripcion="Busca, filtra y administra los equipos tecnológicos registrados."
        acciones={
          <>
            <Button variant="outline" onClick={() => setExportarAbierto(true)}>
              <Download />
              Exportar
            </Button>
            <Button asChild>
              <Link to="/equipos/nuevo">
                <Plus />
                Nuevo equipo
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-4 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar por código, serie, marca, modelo o usuario"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                aria-label="Buscar equipos"
              />
            </div>
            <Button
              variant="outline"
              onClick={limpiarFiltros}
              disabled={!filtrosActivos && !busqueda}
            >
              <X />
              Limpiar filtros
            </Button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Área</span>
              <Select
                value={areaId ?? ''}
                onChange={(evento) => cambiarFiltro('area', evento.target.value)}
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
            <div>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Tipo</span>
              <Select
                value={tipoId ?? ''}
                onChange={(evento) => cambiarFiltro('tipo', evento.target.value)}
                aria-label="Filtrar por tipo"
              >
                <option value="">Todos los tipos</option>
                {tipos?.map((tipo) => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.nombre}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Estado</span>
              <Select
                value={estado ?? ''}
                onChange={(evento) => cambiarFiltro('estado', evento.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                {ESTADOS_EQUIPO.map((valor) => (
                  <option key={valor} value={valor}>
                    {ESTADO_LABELS[valor]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Condición
              </span>
              <Select
                value={condicion ?? ''}
                onChange={(evento) => cambiarFiltro('condicion', evento.target.value)}
                aria-label="Filtrar por condición"
              >
                <option value="">Todas las condiciones</option>
                {CONDICIONES_EQUIPO.map((valor) => (
                  <option key={valor} value={valor}>
                    {CONDICION_LABELS[valor]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Jerarquía
              </span>
              <Select
                value={jerarquia}
                onChange={(evento) => cambiarFiltro('jerarquia', evento.target.value)}
                aria-label="Filtrar por jerarquía"
              >
                {JERARQUIAS.map((opcion) => (
                  <option key={opcion.valor} value={opcion.valor}>
                    {opcion.etiqueta}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>
      </div>

      {isError ? (
        <ErrorState mensaje={mensajeError(error)} onReintentar={() => void refetch()} />
      ) : (
        <div className="rounded-xl border bg-card shadow-sm">
          <div className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <SlidersHorizontal className="size-4" />
              <span>
                <span className="font-medium text-foreground">
                  {formatearNumero(data?.total ?? 0)}
                </span>{' '}
                equipos encontrados
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Filas por página</span>
              <Select
                className="h-8 w-20"
                value={tamanoPagina}
                onChange={(evento) => cambiarFiltro('pageSize', evento.target.value)}
                aria-label="Filas por página"
              >
                {PAGE_SIZES.map((tamano) => (
                  <option key={tamano} value={tamano}>
                    {tamano}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 6 }).map((_, indice) => (
                <Skeleton key={indice} className="h-11 w-full" />
              ))}
            </div>
          ) : !data || data.filas.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icono={PackageSearch}
                titulo={
                  filtrosActivos
                    ? 'No hay equipos que coincidan con los filtros'
                    : 'Aún no hay equipos registrados'
                }
                descripcion={
                  filtrosActivos
                    ? 'Prueba con otro término de búsqueda o quita algunos filtros.'
                    : 'Registra el primer equipo o importa un Excel con el inventario existente.'
                }
                accion={
                  filtrosActivos ? (
                    <Button variant="outline" onClick={limpiarFiltros}>
                      Limpiar filtros
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link to="/equipos/nuevo">
                        <Plus />
                        Registrar equipo
                      </Link>
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <>
              <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Marca / modelo</TableHead>
                      <TableHead>Serie</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Condición</TableHead>
                      <TableHead>Componente de</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.filas.map((equipo) => (
                      <TableRow key={equipo.id}>
                        <TableCell>
                          <Link
                            to={`/equipos/${equipo.id}`}
                            className="font-medium hover:text-primary hover:underline"
                          >
                            {equipo.codigo_patrimonial ?? 'Sin código'}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span>{equipo.tipo_nombre}</span>
                            {equipo.es_componente ? (
                              <Badge variant="secondary">Componente</Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {[equipo.marca, equipo.modelo].filter(Boolean).join(' ') || '—'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {equipo.serie ?? '—'}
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
                        <TableCell className="text-muted-foreground">
                          {equipo.padre_codigo ?? '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              asChild
                              title="Editar equipo"
                              aria-label={`Editar ${equipo.codigo_patrimonial ?? 'equipo'}`}
                            >
                              <Link to={`/equipos/${equipo.id}/editar`}>
                                <Pencil />
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <Pagination
                pagina={pagina}
                tamanoPagina={tamanoPagina}
                total={data.total}
                onCambiarPagina={(nueva) => cambiarFiltro('page', String(nueva))}
              />
            </>
          )}
        </div>
      )}

      <ExportarDialog
        abierto={exportarAbierto}
        onCambiar={setExportarAbierto}
        filtros={{
          q: qUrl,
          areaId,
          tipoId,
          estado,
          condicion,
          jerarquia,
        }}
        total={data?.total ?? 0}
        resumen={resumenFiltros}
        entidad={
          configuracion?.entidad_nombre ?? 'Municipalidad Distrital de Pueblo Nuevo'
        }
      />
    </div>
  )
}
