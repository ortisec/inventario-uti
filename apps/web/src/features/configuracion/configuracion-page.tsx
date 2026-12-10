import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Pencil, Plus, Power, Tags } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  configuracionSchema,
  type ConfiguracionInput,
  type ConfiguracionPayload,
  type TipoEquipo,
} from '@uti/shared'
import { FormField } from '@/components/form-field'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/feedback'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mensajeError } from '@/lib/utils'
import {
  actualizarConfiguracion,
  actualizarTipoEquipo,
  listarTodosLosTipos,
  obtenerConfiguracion,
} from './api'
import { TipoFormDialog } from './tipo-form-dialog'

export function ConfiguracionPage() {
  const queryClient = useQueryClient()
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [tipoEnEdicion, setTipoEnEdicion] = useState<TipoEquipo | null>(null)

  const { data: configuracion } = useQuery({
    queryKey: ['configuracion'],
    queryFn: obtenerConfiguracion,
  })
  const { data: tipos, isLoading: cargandoTipos } = useQuery({
    queryKey: ['tipos-todos'],
    queryFn: listarTodosLosTipos,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ConfiguracionInput, unknown, ConfiguracionPayload>({
    resolver: zodResolver(configuracionSchema),
    defaultValues: {
      entidad_nombre: '',
      entidad_siglas: '',
      prefijo_codigo: 'MD-PN',
      logo_url: '',
    },
  })

  useEffect(() => {
    if (!configuracion) return
    reset({
      entidad_nombre: configuracion.entidad_nombre,
      entidad_siglas: configuracion.entidad_siglas ?? '',
      prefijo_codigo: configuracion.prefijo_codigo,
      logo_url: configuracion.logo_url ?? '',
    })
  }, [configuracion, reset])

  const guardarConfiguracion = useMutation({
    mutationFn: (payload: ConfiguracionPayload) =>
      actualizarConfiguracion({
        entidad_nombre: payload.entidad_nombre,
        entidad_siglas: payload.entidad_siglas,
        prefijo_codigo: payload.prefijo_codigo.toUpperCase(),
        logo_url: payload.logo_url ? payload.logo_url : null,
      }),
    onSuccess: () => {
      toast.success('Configuración guardada')
      void queryClient.invalidateQueries({ queryKey: ['configuracion'] })
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  const alternarTipo = useMutation({
    mutationFn: (tipo: TipoEquipo) => actualizarTipoEquipo(tipo.id, { activo: !tipo.activo }),
    onSuccess: (_data, tipo) => {
      toast.success(tipo.activo ? 'Tipo desactivado' : 'Tipo reactivado')
      void queryClient.invalidateQueries({ queryKey: ['tipos-todos'] })
      void queryClient.invalidateQueries({ queryKey: ['tipos-equipo'] })
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  function abrirNuevo() {
    setTipoEnEdicion(null)
    setDialogoAbierto(true)
  }

  function abrirEdicion(tipo: TipoEquipo) {
    setTipoEnEdicion(tipo)
    setDialogoAbierto(true)
  }

  return (
    <div>
      <PageHeader
        titulo="Configuración"
        descripcion="Datos de la entidad, códigos patrimoniales y catálogo de tipos de equipo."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Building2 className="size-4 text-muted-foreground" />
            <CardTitle>Datos de la entidad</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={handleSubmit((payload) => guardarConfiguracion.mutate(payload))}
            >
              <FormField
                label="Nombre oficial"
                htmlFor="entidad-nombre"
                requerido
                error={errors.entidad_nombre?.message}
              >
                <Input
                  id="entidad-nombre"
                  placeholder="Municipalidad Distrital de Pueblo Nuevo"
                  {...register('entidad_nombre')}
                />
              </FormField>

              <FormField
                label="Siglas"
                htmlFor="entidad-siglas"
                error={errors.entidad_siglas?.message}
                hint="Se usan en reportes y etiquetas."
              >
                <Input
                  id="entidad-siglas"
                  placeholder="MD Pueblo Nuevo"
                  {...register('entidad_siglas')}
                />
              </FormField>

              <FormField
                label="Prefijo de códigos patrimoniales"
                htmlFor="prefijo"
                requerido
                error={errors.prefijo_codigo?.message}
                hint="Se usa al generar códigos automáticos: MD-PN-0001."
              >
                <Input
                  id="prefijo"
                  className="uppercase"
                  placeholder="MD-PN"
                  {...register('prefijo_codigo')}
                />
              </FormField>

              <FormField
                label="URL del logo"
                htmlFor="logo"
                error={errors.logo_url?.message}
                hint="Opcional. Debe ser un enlace público a una imagen."
              >
                <Input id="logo" type="url" placeholder="https://…" {...register('logo_url')} />
              </FormField>

              <Button type="submit" disabled={guardarConfiguracion.isPending || !isDirty}>
                {guardarConfiguracion.isPending ? <Spinner /> : null}
                Guardar configuración
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Tags className="size-4 text-muted-foreground" />
              <CardTitle>Tipos de equipo</CardTitle>
            </div>
            <Button size="sm" onClick={abrirNuevo}>
              <Plus />
              Nuevo tipo
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="mb-3 text-sm text-muted-foreground">
              Marca un tipo como componente si puede asociarse a una computadora. Los tipos
              inactivos dejan de aparecer en los formularios.
            </p>

            {cargandoTipos ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Cargando tipos…</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Clasificación</TableHead>
                    <TableHead className="text-right">Orden</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(tipos ?? []).map((tipo) => (
                    <TableRow key={tipo.id}>
                      <TableCell className="font-medium">{tipo.nombre}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {tipo.es_computadora ? <Badge>Computadora</Badge> : null}
                          {tipo.es_componente ? (
                            <Badge variant="secondary">Componente</Badge>
                          ) : null}
                          {!tipo.es_computadora && !tipo.es_componente ? (
                            <span className="text-xs text-muted-foreground">Equipo</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {tipo.orden}
                      </TableCell>
                      <TableCell>
                        <Badge variant={tipo.activo ? 'success' : 'outline'}>
                          {tipo.activo ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar tipo"
                            aria-label={`Editar ${tipo.nombre}`}
                            onClick={() => abrirEdicion(tipo)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={tipo.activo ? 'Desactivar tipo' : 'Reactivar tipo'}
                            aria-label={`${tipo.activo ? 'Desactivar' : 'Reactivar'} ${tipo.nombre}`}
                            onClick={() => alternarTipo.mutate(tipo)}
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
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        Las cuentas de usuario se administran desde el panel de Supabase (Authentication). El
        registro público está deshabilitado.
      </p>

      <TipoFormDialog abierto={dialogoAbierto} onCambiar={setDialogoAbierto} tipo={tipoEnEdicion} />
    </div>
  )
}
