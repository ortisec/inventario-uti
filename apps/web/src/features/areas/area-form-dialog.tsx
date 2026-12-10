import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { areaSchema, type AreaInput, type AreaPayload, type AreaResumen } from '@uti/shared'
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
import { actualizarArea, crearArea } from './api'

interface AreaFormDialogProps {
  abierto: boolean
  onCambiar: (abierto: boolean) => void
  area?: AreaResumen | null
}

export function AreaFormDialog({ abierto, onCambiar, area }: AreaFormDialogProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AreaInput, unknown, AreaPayload>({
    resolver: zodResolver(areaSchema),
    defaultValues: {
      nombre: '',
      piso_ubicacion: '',
      responsable: '',
      activo: true,
    },
  })

  useEffect(() => {
    if (!abierto) return
    reset({
      nombre: area?.nombre ?? '',
      piso_ubicacion: area?.piso_ubicacion ?? '',
      responsable: area?.responsable ?? '',
      activo: area?.activo ?? true,
    })
  }, [abierto, area, reset])

  const mutacion = useMutation({
    mutationFn: (payload: AreaPayload) =>
      area ? actualizarArea(area.id, payload) : crearArea(payload),
    onSuccess: () => {
      toast.success(area ? 'Área actualizada correctamente' : 'Área registrada correctamente')
      void queryClient.invalidateQueries({ queryKey: ['areas'] })
      onCambiar(false)
    },
    onError: (error) => toast.error(mensajeError(error)),
  })

  return (
    <Dialog open={abierto} onOpenChange={(valor) => !mutacion.isPending && onCambiar(valor)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{area ? 'Editar área' : 'Nueva área'}</DialogTitle>
          <DialogDescription>
            {area
              ? 'Actualiza los datos del área municipal.'
              : 'Registra un área para organizar los equipos del inventario.'}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit((payload) => mutacion.mutate(payload))}>
          <FormField
            label="Nombre del área"
            htmlFor="area-nombre"
            requerido
            error={errors.nombre?.message}
          >
            <Input
              id="area-nombre"
              autoFocus
              placeholder="Ej. Subgerencia de Rentas"
              aria-invalid={Boolean(errors.nombre)}
              {...register('nombre')}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Piso o ubicación"
              htmlFor="area-piso"
              error={errors.piso_ubicacion?.message}
            >
              <Input
                id="area-piso"
                placeholder="Ej. Segundo piso"
                {...register('piso_ubicacion')}
              />
            </FormField>
            <FormField
              label="Responsable"
              htmlFor="area-responsable"
              error={errors.responsable?.message}
            >
              <Input
                id="area-responsable"
                placeholder="Ej. Juan Pérez"
                {...register('responsable')}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              {...register('activo')}
            />
            Área activa (disponible para asignar equipos)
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
              {area ? 'Guardar cambios' : 'Registrar área'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
