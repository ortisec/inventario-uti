import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { Controller, useForm, useWatch, type DefaultValues } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import {
  CONDICIONES_EQUIPO,
  CONDICION_LABELS,
  ESTADOS_EQUIPO,
  ESTADO_LABELS,
  equipoSchema,
  type EquipoInput,
  type EquipoInventario,
  type EquipoPayload,
} from '@uti/shared'
import { ErrorState } from '@/components/error-state'
import { FormField } from '@/components/form-field'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner, PantallaCarga } from '@/components/ui/feedback'
import { Textarea } from '@/components/ui/textarea'
import { obtenerConfiguracion } from '@/features/configuracion/api'
import { mensajeError } from '@/lib/utils'
import {
  actualizarEquipo,
  crearEquipo,
  listarAreasActivas,
  listarEquiposPadre,
  listarTiposEquipo,
  obtenerEquipo,
  siguienteCodigoPatrimonial,
} from './api'

function valoresDesdeEquipo(equipo: EquipoInventario): EquipoInput {
  return {
    codigo_patrimonial: equipo.codigo_patrimonial ?? '',
    tipo_id: equipo.tipo_id,
    marca: equipo.marca ?? '',
    modelo: equipo.modelo ?? '',
    serie: equipo.serie ?? '',
    area_id: equipo.area_id,
    equipo_padre_id: equipo.equipo_padre_id,
    estado: equipo.estado,
    condicion: equipo.condicion,
    usuario_asignado: equipo.usuario_asignado ?? '',
    fecha_adquisicion: equipo.fecha_adquisicion ?? '',
    proveedor: equipo.proveedor ?? '',
    costo: equipo.costo,
    garantia_hasta: equipo.garantia_hasta ?? '',
    observaciones: equipo.observaciones ?? '',
    activo: equipo.activo,
  }
}

export function EquipoFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const equipoId = id ? Number(id) : null
  const esEdicion = Boolean(equipoId)
  const padreParam = Number(searchParams.get('padre')) || null
  const areaParam = Number(searchParams.get('area')) || null

  const { data: tipos } = useQuery({ queryKey: ['tipos-equipo'], queryFn: listarTiposEquipo })
  const { data: areas } = useQuery({ queryKey: ['areas-activas'], queryFn: listarAreasActivas })
  const { data: configuracion } = useQuery({
    queryKey: ['configuracion'],
    queryFn: obtenerConfiguracion,
  })

  const {
    data: equipo,
    isLoading: cargandoEquipo,
    isError: errorEquipo,
    error: descripcionErrorEquipo,
    refetch: reintentarEquipo,
  } = useQuery({
    queryKey: ['equipo', equipoId],
    queryFn: () => obtenerEquipo(equipoId ?? 0),
    enabled: Boolean(equipoId),
  })

  const { data: padres } = useQuery({
    queryKey: ['equipos-padre', equipoId],
    queryFn: () => listarEquiposPadre(equipoId),
  })

  const valoresIniciales: DefaultValues<EquipoInput> = {
    codigo_patrimonial: '',
    tipo_id: undefined,
    marca: '',
    modelo: '',
    serie: '',
    area_id: areaParam,
    equipo_padre_id: padreParam,
    estado: 'operativo',
    condicion: 'bueno',
    usuario_asignado: '',
    fecha_adquisicion: '',
    proveedor: '',
    costo: null,
    garantia_hasta: '',
    observaciones: '',
    activo: true,
  }

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<EquipoInput, unknown, EquipoPayload>({
    resolver: zodResolver(equipoSchema),
    defaultValues: valoresIniciales,
  })

  useEffect(() => {
    if (equipo) reset(valoresDesdeEquipo(equipo))
  }, [equipo, reset])

  useEffect(() => {
    if (padreParam) {
      setValue('equipo_padre_id', padreParam, { shouldValidate: true })
    }
  }, [padreParam, setValue])

  const padreId = useWatch({ control, name: 'equipo_padre_id' })
  const padreSeleccionado = padres?.find((padre) => padre.id === padreId) ?? null

  useEffect(() => {
    if (padreSeleccionado) {
      setValue('area_id', padreSeleccionado.area_id, { shouldValidate: true })
    }
  }, [padreSeleccionado, setValue])

  const generarCodigo = useMutation({
    mutationFn: () => siguienteCodigoPatrimonial(configuracion?.prefijo_codigo ?? 'MD-PN'),
    onSuccess: (codigo) => {
      setValue('codigo_patrimonial', codigo, { shouldValidate: true })
      toast.success(`Código generado: ${codigo}`)
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  const guardar = useMutation({
    mutationFn: (payload: EquipoPayload) => {
      const datos = {
        ...payload,
        area_id: padreSeleccionado ? padreSeleccionado.area_id : payload.area_id,
      }
      if (esEdicion && equipoId) return actualizarEquipo(equipoId, datos)
      return crearEquipo(datos)
    },
    onSuccess: (equipoGuardado) => {
      toast.success(esEdicion ? 'Equipo actualizado' : 'Equipo registrado correctamente')
      void queryClient.invalidateQueries({ queryKey: ['equipos'] })
      void queryClient.invalidateQueries({ queryKey: ['equipo', equipoGuardado.id] })
      void queryClient.invalidateQueries({ queryKey: ['resumen-general'] })
      void queryClient.invalidateQueries({ queryKey: ['resumen-tipos'] })
      void queryClient.invalidateQueries({ queryKey: ['resumen-estados'] })
      void queryClient.invalidateQueries({ queryKey: ['areas'] })
      navigate(`/equipos/${equipoGuardado.id}`, { replace: !esEdicion })
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  if (esEdicion && cargandoEquipo) return <PantallaCarga mensaje="Cargando equipo…" />

  if (esEdicion && errorEquipo) {
    return (
      <ErrorState
        mensaje={mensajeError(descripcionErrorEquipo)}
        onReintentar={() => void reintentarEquipo()}
        titulo="No se pudo cargar el equipo"
      />
    )
  }

  return (
    <div>
      <Link
        to={esEdicion && equipoId ? `/equipos/${equipoId}` : '/equipos'}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {esEdicion ? 'Volver a la ficha del equipo' : 'Volver al inventario'}
      </Link>

      <PageHeader
        titulo={esEdicion ? 'Editar equipo' : 'Registrar equipo'}
        descripcion={
          esEdicion
            ? 'Actualiza los datos del equipo. Los cambios se reflejan en el inventario y los indicadores.'
            : 'Completa la información del bien tecnológico. Solo el tipo es obligatorio.'
        }
        acciones={equipo?.es_componente ? <Badge variant="secondary">Componente</Badge> : null}
      />

      {padreSeleccionado ? (
        <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
          Este equipo se registrará como componente de{' '}
          <span className="font-medium">
            {padreSeleccionado.codigo_patrimonial ?? `#${padreSeleccionado.id}`}
          </span>{' '}
          ({padreSeleccionado.tipo_nombre}). El área se hereda automáticamente del equipo principal.
        </div>
      ) : null}

      <form
        id="equipo-form"
        className="space-y-4"
        onSubmit={handleSubmit((payload) => guardar.mutate(payload))}
      >
        <Card>
          <CardHeader>
            <CardTitle>Identificación</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tipo de equipo"
              htmlFor="tipo"
              requerido
              error={errors.tipo_id?.message}
            >
              <Controller
                control={control}
                name="tipo_id"
                render={({ field }) => (
                  <Select
                    id="tipo"
                    value={field.value ?? ''}
                    onChange={(evento) =>
                      field.onChange(evento.target.value ? Number(evento.target.value) : undefined)
                    }
                    onBlur={field.onBlur}
                    ref={field.ref}
                    aria-invalid={Boolean(errors.tipo_id)}
                  >
                    <option value="">Selecciona un tipo…</option>
                    {tipos?.map((tipo) => (
                      <option key={tipo.id} value={tipo.id}>
                        {tipo.nombre}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label="Código patrimonial"
              htmlFor="codigo"
              error={errors.codigo_patrimonial?.message}
              hint="Único. Puedes generarlo automáticamente."
            >
              <div className="flex gap-2">
                <Input
                  id="codigo"
                  placeholder="MD-PN-0001"
                  className="uppercase"
                  aria-invalid={Boolean(errors.codigo_patrimonial)}
                  {...register('codigo_patrimonial')}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => generarCodigo.mutate()}
                  disabled={generarCodigo.isPending}
                  title="Generar código correlativo"
                >
                  {generarCodigo.isPending ? <Spinner /> : <Sparkles />}
                  Generar
                </Button>
              </div>
            </FormField>

            <FormField label="Marca" htmlFor="marca" error={errors.marca?.message}>
              <Input id="marca" placeholder="Lenovo, HP, Dell…" {...register('marca')} />
            </FormField>

            <FormField label="Modelo" htmlFor="modelo" error={errors.modelo?.message}>
              <Input id="modelo" placeholder="ThinkCentre M70q" {...register('modelo')} />
            </FormField>

            <FormField
              label="Número de serie"
              htmlFor="serie"
              error={errors.serie?.message}
              className="sm:col-span-2"
            >
              <Input id="serie" placeholder="Serie del fabricante" {...register('serie')} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ubicación y responsable</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Área"
              htmlFor="area"
              error={errors.area_id?.message}
              hint={
                padreSeleccionado
                  ? 'Se hereda del equipo principal seleccionado.'
                  : 'Déjala vacía si el equipo está en almacén.'
              }
            >
              <Controller
                control={control}
                name="area_id"
                render={({ field }) => (
                  <Select
                    id="area"
                    value={field.value ?? ''}
                    onChange={(evento) =>
                      field.onChange(evento.target.value ? Number(evento.target.value) : null)
                    }
                    onBlur={field.onBlur}
                    ref={field.ref}
                    disabled={Boolean(padreSeleccionado)}
                  >
                    <option value="">Sin área / almacén</option>
                    {areas?.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.nombre}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label="Equipo principal"
              htmlFor="padre"
              error={errors.equipo_padre_id?.message}
              hint="Solo si este bien es un componente de otra computadora."
            >
              <Controller
                control={control}
                name="equipo_padre_id"
                render={({ field }) => (
                  <Select
                    id="padre"
                    value={field.value ?? ''}
                    onChange={(evento) =>
                      field.onChange(evento.target.value ? Number(evento.target.value) : null)
                    }
                    onBlur={field.onBlur}
                    ref={field.ref}
                  >
                    <option value="">Es un equipo principal / componente suelto</option>
                    {field.value && !padreSeleccionado ? (
                      <option value={field.value}>Equipo actual #{field.value}</option>
                    ) : null}
                    {padres?.map((padre) => (
                      <option key={padre.id} value={padre.id}>
                        {padre.codigo_patrimonial ?? `#${padre.id}`} · {padre.tipo_nombre}
                        {padre.area_nombre ? ` · ${padre.area_nombre}` : ''}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label="Usuario asignado"
              htmlFor="usuario"
              error={errors.usuario_asignado?.message}
              className="sm:col-span-2"
            >
              <Input
                id="usuario"
                placeholder="Persona que usa el equipo"
                {...register('usuario_asignado')}
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado y condición</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Estado" htmlFor="estado" error={errors.estado?.message}>
              <Select id="estado" aria-invalid={Boolean(errors.estado)} {...register('estado')}>
                {ESTADOS_EQUIPO.map((valor) => (
                  <option key={valor} value={valor}>
                    {ESTADO_LABELS[valor]}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Condición" htmlFor="condicion" error={errors.condicion?.message}>
              <Select
                id="condicion"
                aria-invalid={Boolean(errors.condicion)}
                {...register('condicion')}
              >
                {CONDICIONES_EQUIPO.map((valor) => (
                  <option key={valor} value={valor}>
                    {CONDICION_LABELS[valor]}
                  </option>
                ))}
              </Select>
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Adquisición</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Fecha de adquisición"
              htmlFor="fecha-adquisicion"
              error={errors.fecha_adquisicion?.message}
            >
              <Input
                id="fecha-adquisicion"
                type="date"
                aria-invalid={Boolean(errors.fecha_adquisicion)}
                {...register('fecha_adquisicion')}
              />
            </FormField>

            <FormField
              label="Garantía hasta"
              htmlFor="garantia"
              error={errors.garantia_hasta?.message}
            >
              <Input
                id="garantia"
                type="date"
                aria-invalid={Boolean(errors.garantia_hasta)}
                {...register('garantia_hasta')}
              />
            </FormField>

            <FormField label="Proveedor" htmlFor="proveedor" error={errors.proveedor?.message}>
              <Input id="proveedor" placeholder="Razón social" {...register('proveedor')} />
            </FormField>

            <FormField
              label="Costo (S/)"
              htmlFor="costo"
              error={errors.costo?.message}
              hint="Opcional."
            >
              <Controller
                control={control}
                name="costo"
                render={({ field }) => (
                  <Input
                    id="costo"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={field.value ?? ''}
                    onChange={(evento) =>
                      field.onChange(
                        evento.target.value === '' ? null : Number(evento.target.value),
                      )
                    }
                    onBlur={field.onBlur}
                    ref={field.ref}
                    aria-invalid={Boolean(errors.costo)}
                  />
                )}
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Observaciones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              label="Notas internas"
              htmlFor="observaciones"
              error={errors.observaciones?.message}
            >
              <Textarea
                id="observaciones"
                rows={4}
                maxLength={1000}
                placeholder="Fallas conocidas, accesorios adicionales, ubicación exacta…"
                {...register('observaciones')}
              />
            </FormField>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 rounded border-input accent-primary"
                {...register('activo')}
              />
              Registro activo en el inventario
            </label>
          </CardContent>
        </Card>
      </form>

      <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-2">
          <Button asChild variant="outline">
            <Link to={esEdicion && equipoId ? `/equipos/${equipoId}` : '/equipos'}>Cancelar</Link>
          </Button>
          <Button type="submit" form="equipo-form" disabled={guardar.isPending}>
            {guardar.isPending ? <Spinner /> : null}
            {esEdicion ? 'Guardar cambios' : 'Registrar equipo'}
          </Button>
        </div>
      </div>
    </div>
  )
}
