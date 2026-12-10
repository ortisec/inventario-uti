import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NoEncontradoPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl font-semibold text-primary">404</p>
      <h1 className="text-xl font-semibold">Página no encontrada</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        La dirección que abriste no existe o fue movida. Vuelve al panel principal para continuar.
      </p>
      <Button asChild>
        <Link to="/">Volver al panel</Link>
      </Button>
    </div>
  )
}
