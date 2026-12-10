import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  tipoEquipoSchema,
  type TipoEquipo,
  type TipoEquipoInput,
  type TipoEquipoPayload,
} from '@uti/shared'
import { FormField } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/feedback'
import { mensajeError } from '@/lib/utils'
import { actualizarTipoEquipo, crearTipoEquipo } from './api'

interface TipoFormDialogProps {
  abierto: boolean
  onCambiar: (abierto: boolean) => void
  tipo?: TipoEquipo | null
}

export function TipoFormDialog({ abierto, onCambiar, tipo }: TipoFormDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TipoEquipoInput, unknown, TipoEquipoPayload>({
    resolver: zodResolver(tipoEquipoSchema),
    defaultValues: {
      nombre: '',
      orden: 0,
      es_componente: false,
      es_computadora: false,
      activo: true,
    },
  })

  useEffect(() => {
    if (!abierto) return
    reset({
      nombre: tipo?.nombre ?? '',
      orden: tipo?.orden ?? 0,
      es_componente: tipo?.es_componente ?? false,
      es_computadora: tipo?.es_computadora ?? false,
      activo: tipo?.activo ?? true,
    })
  }, [abierto, tipo, reset])

  const mutacion = useMutation({
    mutationFn: (payload: TipoEquipoPayload) =>
      tipo ? actualizarTipoEquipo(tipo.id, payload) : crearTipoEquipo(payload),
    onSuccess: () => {
      toast.success(tipo ? 'Tipo actualizado' : 'Tipo registrado')
      void queryClient.invalidateQueries({ queryKey: ['tipos-todos'] })
      void queryClient.invalidateQueries({ queryKey: ['tipos-equipo'] })
      onCambiar(false)
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  return (
    <Dialog open={abierto} onOpenChange={(valor) => !mutacion.isPending && onCambiar(valor)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tipo ? 'Editar tipo de equipo' : 'Nuevo tipo de equipo'}</DialogTitle>
          <DialogDescription>
            Los tipos permiten clasificar el inventario y calcular los indicadores del panel.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={handleSubmit((payload) => mutacion.mutate(payload))}
        >
          <FormField label="Nombre" htmlFor="tipo-nombre" requerido error={errors.nombre?.message}>
            <Input
              id="tipo-nombre"
              autoFocus
              placeholder="Ej. Monitor"
              aria-invalid={Boolean(errors.nombre)}
              {...register('nombre')}
            />
          </FormField>

          <FormField
            label="Orden"
            htmlFor="tipo-orden"
            error={errors.orden?.message}
            hint="Un número menor aparece primero en las listas."
          >
            <Input
              id="tipo-orden"
              type="number"
              min="0"
              max="999"
              {...register('orden', { valueAsNumber: true })}
            />
          </FormField>

          <div className="space-y-2 rounded-lg border p-3">
            <label className="flex items-start gap-2 text-sm">
              <Controller
                control={control}
                name="es_computadora"
                render={({ field }) => (
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-primary"
                    checked={field.value}
                    onChange={(evento) => {
                      field.onChange(evento.target.checked)
                      if (evento.target.checked) setValue('es_componente', false)
                    }}
                  />
                )}
              />
              <span>
                <span className="block font-medium">Es computadora</span>
                <span className="block text-xs text-muted-foreground">
                  Suma en el indicador de PCs y laptops.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2 text-sm">
              <Controller
                control={control}
                name="es_componente"
                render={({ field }) => (
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-primary"
                    checked={field.value}
                    onChange={(evento) => {
                      field.onChange(evento.target.checked)
                      if (evento.target.checked) setValue('es_computadora', false)
                    }}
                  />
                )}
              />
              <span>
                <span className="block font-medium">Es componente</span>
                <span className="block text-xs text-muted-foreground">
                  Puede asociarse a un equipo principal (monitor, teclado, mouse…).
                </span>
              </span>
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" {...register('activo')} />
            Tipo activo (visible en los formularios)
          </label>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onCambiar(false)}
              disabled={mutacion.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={mutacion.isPending}>
              {mutacion.isPending ? <Spinner /> : null}
              {tipo ? 'Guardar cambios' : 'Registrar tipo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
