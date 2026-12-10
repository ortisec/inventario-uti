import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Building2,
  CircleHelp,
  Laptop,
  MapPinOff,
  Package,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router'
import { ESTADO_LABELS, formatearFechaHora, formatearNumero, type EstadoEquipo } from '@uti/shared'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/feedback'
import { EstadoBadge } from '@/components/estado-badge'
import { listarAreas } from '@/features/areas/api'
import { cn, mensajeError } from '@/lib/utils'
import {
  listarEquiposRecientes,
  listarResumenEstados,
  listarResumenTipos,
  obtenerResumenGeneral,
} from './api'

const COLORES_ESTADO: Record<EstadoEquipo, string> = {
  operativo: 'bg-emerald-500',
  mantenimiento: 'bg-amber-500',
  observado: 'bg-red-500',
  almacen: 'bg-slate-400',
  baja: 'bg-slate-700',
}

function TarjetaIndicador({
  titulo,
  valor,
  nota,
  icono: Icono,
  tono,
}: {
  titulo: string
  valor: number
  nota?: string
  icono: typeof Boxes
  tono: string
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div>
          <p className="text-sm text-muted-foreground">{titulo}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatearNumero(valor)}</p>
          {nota ? <p className="mt-1 text-xs text-muted-foreground">{nota}</p> : null}
        </div>
        <span className={cn('rounded-lg p-2', tono)}>
          <Icono className="size-5" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const general = useQuery({ queryKey: ['resumen-general'], queryFn: obtenerResumenGeneral })
  const tipos = useQuery({ queryKey: ['resumen-tipos'], queryFn: listarResumenTipos })
  const estados = useQuery({ queryKey: ['resumen-estados'], queryFn: listarResumenEstados })
  const areas = useQuery({ queryKey: ['areas'], queryFn: listarAreas })
  const recientes = useQuery({
    queryKey: ['equipos-recientes'],
    queryFn: () => listarEquiposRecientes(6),
  })

  const cargando = general.isLoading || areas.isLoading
  const hayError = general.isError || tipos.isError || areas.isError || recientes.isError
  const resumen = general.data

  const rankingAreas = [...(areas.data ?? [])]
    .filter((area) => area.activo)
    .sort((a, b) => b.total_equipos - a.total_equipos)
    .slice(0, 8)

  const maximoArea = rankingAreas[0]?.total_equipos ?? 0
  const sinComponentes = (areas.data ?? []).reduce(
    (total, area) => total + Number(area.principales_sin_componentes),
    0,
  )

  const segmentos: { estado: EstadoEquipo; valor: number }[] = estados.data?.length
    ? estados.data.map((segmento) => ({
        estado: segmento.estado,
        valor: Number(segmento.total),
      }))
    : [
        { estado: 'operativo', valor: resumen?.operativos ?? 0 },
        { estado: 'mantenimiento', valor: resumen?.en_mantenimiento ?? 0 },
        { estado: 'observado', valor: resumen?.observados ?? 0 },
        { estado: 'almacen', valor: resumen?.en_almacen ?? 0 },
        { estado: 'baja', valor: resumen?.bajas ?? 0 },
      ]

  const totalEstados = segmentos.reduce((total, segmento) => total + Number(segmento.valor), 0)

  return (
    <div>
      <PageHeader
        titulo="Panel de control"
        descripcion="Resumen del equipamiento tecnológico registrado en la municipalidad."
        acciones={
          <>
            <Button asChild variant="outline">
              <Link to="/areas">
                <Building2 />
                Gestionar áreas
              </Link>
            </Button>
            <Button asChild>
              <Link to="/equipos/nuevo">
                <Package />
                Nuevo equipo
              </Link>
            </Button>
          </>
        }
      />

      {hayError ? (
        <div className="mb-5">
          <ErrorState
            mensaje={mensajeError(general.error ?? areas.error ?? tipos.error)}
            onReintentar={() => {
              void general.refetch()
              void areas.refetch()
              void tipos.refetch()
            }}
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cargando || !resumen ? (
          Array.from({ length: 6 }).map((_, indice) => (
            <Skeleton key={indice} className="h-24 w-full" />
          ))
        ) : (
          <>
            <TarjetaIndicador
              titulo="Equipos activos"
              valor={resumen.total_equipos}
              nota={`${formatearNumero(resumen.operativos)} operativos`}
              icono={Boxes}
              tono="bg-primary/10 text-primary"
            />
            <TarjetaIndicador
              titulo="Computadoras"
              valor={resumen.computadoras}
              nota="PC de escritorio y laptops"
              icono={Laptop}
              tono="bg-sky-50 text-sky-700"
            />
            <TarjetaIndicador
              titulo="Componentes"
              valor={resumen.componentes}
              nota="Monitores, teclados, mouse y otros"
              icono={Package}
              tono="bg-violet-50 text-violet-700"
            />
            <TarjetaIndicador
              titulo="En mantenimiento"
              valor={resumen.en_mantenimiento}
              nota="Requieren seguimiento"
              icono={Wrench}
              tono="bg-amber-50 text-amber-700"
            />
            <TarjetaIndicador
              titulo="Observados"
              valor={resumen.observados}
              nota="Equipos con fallas reportadas"
              icono={AlertTriangle}
              tono="bg-red-50 text-red-700"
            />
            <TarjetaIndicador
              titulo="Sin área asignada"
              valor={resumen.sin_area}
              nota="Pendientes de ubicación"
              icono={MapPinOff}
              tono="bg-slate-100 text-slate-600"
            />
          </>
        )}
      </div>

      {!cargando && resumen && resumen.total_equipos === 0 ? (
        <div className="mt-6">
          <EmptyState
            icono={CircleHelp}
            titulo="El inventario está vacío"
            descripcion="Empieza registrando las áreas de la municipalidad y luego sus equipos. También podrás importar un Excel existente."
            accion={
              <Button asChild>
                <Link to="/areas">
                  Crear la primera área
                  <ArrowRight />
                </Link>
              </Button>
            }
          />
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Equipos por área</CardTitle>
          </CardHeader>
          <CardContent>
            {cargando ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, indice) => (
                  <Skeleton key={indice} className="h-9 w-full" />
                ))}
              </div>
            ) : rankingAreas.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Aún no hay áreas activas registradas.
              </p>
            ) : (
              <ul className="space-y-4">
                {rankingAreas.map((area) => (
                  <li key={area.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <Link
                        to={`/areas/${area.id}`}
                        className="truncate text-sm font-medium hover:text-primary hover:underline"
                      >
                        {area.nombre}
                      </Link>
                      <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                        {formatearNumero(area.total_equipos)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary/80"
                        style={{
                          width: `${maximoArea > 0 ? Math.max(3, (area.total_equipos / maximoArea) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Estado del inventario</CardTitle>
            </CardHeader>
            <CardContent>
              {segmentos.every((segmento) => Number(segmento.valor) === 0) ? (
                <p className="py-4 text-center text-sm text-muted-foreground">Sin datos todavía.</p>
              ) : (
                <>
                  <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                    {segmentos.map((segmento) => {
                      const porcentaje = totalEstados
                        ? (Number(segmento.valor) / totalEstados) * 100
                        : 0
                      return porcentaje > 0 ? (
                        <div
                          key={segmento.estado}
                          className={COLORES_ESTADO[segmento.estado]}
                          style={{ width: `${porcentaje}%` }}
                          title={`${ESTADO_LABELS[segmento.estado]}: ${segmento.valor}`}
                        />
                      ) : null
                    })}
                  </div>
                  <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                    {segmentos.map((segmento) => (
                      <li
                        key={segmento.estado}
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                      >
                        <span
                          className={cn('size-2 rounded-full', COLORES_ESTADO[segmento.estado])}
                        />
                        <span className="truncate">{ESTADO_LABELS[segmento.estado]}</span>
                        <span className="ml-auto tabular-nums text-foreground">
                          {formatearNumero(segmento.valor)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Requieren atención</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Link
                to="/areas"
                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-colors hover:bg-muted"
              >
                <span className="text-muted-foreground">Equipos principales sin componentes</span>
                <Badge variant={sinComponentes > 0 ? 'warning' : 'success'}>
                  {formatearNumero(sinComponentes)}
                </Badge>
              </Link>
              <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <span className="text-muted-foreground">Equipos sin área asignada</span>
                <Badge variant={(resumen?.sin_area ?? 0) > 0 ? 'warning' : 'success'}>
                  {formatearNumero(resumen?.sin_area ?? 0)}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <span className="text-muted-foreground">Equipos en mantenimiento</span>
                <Badge variant={(resumen?.en_mantenimiento ?? 0) > 0 ? 'warning' : 'success'}>
                  {formatearNumero(resumen?.en_mantenimiento ?? 0)}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tipos de equipo más frecuentes</CardTitle>
          </CardHeader>
          <CardContent>
            {tipos.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, indice) => (
                  <Skeleton key={indice} className="h-6 w-full" />
                ))}
              </div>
            ) : !tipos.data?.length ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Sin equipos registrados.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {tipos.data.slice(0, 7).map((tipo) => (
                  <li
                    key={tipo.tipo_id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="truncate">{tipo.tipo_nombre}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatearNumero(tipo.total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Últimas actualizaciones</CardTitle>
          </CardHeader>
          <CardContent>
            {recientes.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, indice) => (
                  <Skeleton key={indice} className="h-8 w-full" />
                ))}
              </div>
            ) : !recientes.data?.length ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Todavía no hay movimientos.
              </p>
            ) : (
              <ul className="divide-y">
                {recientes.data.map((equipo) => (
                  <li key={equipo.id} className="flex items-start gap-3 py-2.5">
                    <EstadoBadge estado={equipo.estado} />
                    <Link to={`/equipos/${equipo.id}`} className="min-w-0 flex-1 group">
                      <p className="truncate text-sm font-medium group-hover:text-primary group-hover:underline">
                        {equipo.codigo_patrimonial ?? 'Sin código'} · {equipo.tipo_nombre}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[equipo.marca, equipo.modelo].filter(Boolean).join(' ') || 'Sin marca'} ·{' '}
                        {equipo.area_nombre ?? 'Sin área'}
                      </p>
                    </Link>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatearFechaHora(equipo.updated_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
