import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Boxes, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { FormField } from '@/components/form-field'
import { useSession } from '@/features/auth/session-context'
import { supabase } from '@/lib/supabase'

const loginSchema = z.object({
  email: z.email('Ingresa un correo electrónico válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
})

type LoginValues = z.infer<typeof loginSchema>

function traducirErrorAuth(mensaje: string): string {
  if (mensaje.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (mensaje.includes('Email not confirmed')) return 'El correo aún no está confirmado.'
  if (mensaje.includes('Too many requests')) return 'Demasiados intentos. Espera unos minutos.'
  return 'No se pudo iniciar sesión. Inténtalo nuevamente.'
}

function RecuperarPasswordDialog({
  abierto,
  onCambiar,
}: {
  abierto: boolean
  onCambiar: (abierto: boolean) => void
}) {
  const [email, setEmail] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!z.email().safeParse(email).success) {
      toast.error('Ingresa un correo electrónico válido')
      return
    }
    setEnviando(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })
    setEnviando(false)
    if (error) {
      toast.error('No se pudo enviar el correo de recuperación')
      return
    }
    toast.success('Te enviamos un enlace para restablecer tu contraseña')
    onCambiar(false)
  }

  return (
    <Dialog open={abierto} onOpenChange={onCambiar}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Restablecer contraseña</DialogTitle>
          <DialogDescription>
            Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva
            contraseña.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="space-y-4">
          <FormField label="Correo electrónico" htmlFor="recuperar-email" requerido>
            <Input
              id="recuperar-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              placeholder="nombre@munipueblonuevo.gob.pe"
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onCambiar(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? <Loader2 className="animate-spin" /> : null}
              Enviar enlace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function LoginPage() {
  const { session } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [verPassword, setVerPassword] = useState(false)
  const [recuperacion, setRecuperacion] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (session) return <Navigate to="/" replace />

  const destino =
    typeof (location.state as { desde?: string } | null)?.desde === 'string'
      ? (location.state as { desde: string }).desde
      : '/'

  async function onSubmit(valores: LoginValues) {
    setErrorGeneral(null)
    const { error } = await supabase.auth.signInWithPassword(valores)
    if (error) {
      setErrorGeneral(traducirErrorAuth(error.message))
      return
    }
    toast.success('Bienvenido al sistema de inventario')
    navigate(destino, { replace: true })
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="relative z-10 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-white/15">
            <Boxes className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight">Inventario UTI</p>
            <p className="text-xs text-primary-foreground/75">MD Pueblo Nuevo</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="text-3xl font-semibold leading-tight">
            Todo el equipamiento tecnológico de la municipalidad, en un solo lugar.
          </h1>
          <p className="text-sm leading-relaxed text-primary-foreground/80">
            Registra áreas, computadoras y componentes; consulta indicadores y genera reportes
            sin depender de hojas de cálculo dispersas.
          </p>
          <ul className="space-y-2 pt-2 text-sm text-primary-foreground/85">
            <li>· Inventario por área y responsable</li>
            <li>· Equipos completos con sus componentes</li>
            <li>· Reportes en Excel y etiquetas QR</li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-primary-foreground/60">
          Unidad de Tecnologías de la Información
        </p>

        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-16 size-96 rounded-full bg-black/10 blur-3xl"
        />
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Boxes className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight">Inventario UTI</p>
              <p className="text-xs text-muted-foreground">MD Pueblo Nuevo</p>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight">Iniciar sesión</h2>
            <p className="text-sm text-muted-foreground">
              Accede con la cuenta asignada por la UTI.
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <FormField label="Correo electrónico" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="nombre@munipueblonuevo.gob.pe"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
            </FormField>

            <FormField
              label="Contraseña"
              htmlFor="password"
              error={errors.password?.message}
            >
              <div className="relative">
                <Input
                  id="password"
                  type={verPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pr-10"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setVerPassword((valor) => !valor)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {verPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </FormField>

            {errorGeneral ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {errorGeneral}
              </p>
            ) : null}

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : null}
              Entrar
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setRecuperacion(true)}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <KeyRound className="size-3.5" />
            ¿Olvidaste tu contraseña?
          </button>

          <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
            El acceso está restringido al personal autorizado. Si necesitas una cuenta,
            comunícate con la Unidad de Tecnologías de la Información.
          </p>
        </div>
      </section>

      <RecuperarPasswordDialog abierto={recuperacion} onCambiar={setRecuperacion} />
    </div>
  )
}
