import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'
import {
  Boxes,
  Building2,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PantallaCarga } from '@/components/ui/feedback'
import { useSession } from '@/features/auth/session-context'
import { cn } from '@/lib/utils'

const NAVEGACION = [
  { a: '/', etiqueta: 'Panel', icono: LayoutDashboard, exacto: true },
  { a: '/equipos', etiqueta: 'Inventario', icono: Boxes },
  { a: '/areas', etiqueta: 'Áreas', icono: Building2 },
  { a: '/importar', etiqueta: 'Importar', icono: Upload },
  { a: '/etiquetas', etiqueta: 'Etiquetas QR', icono: QrCode },
] as const

const NAVEGACION_SECUNDARIA = [
  { a: '/configuracion', etiqueta: 'Configuración', icono: Settings },
  { a: '/ayuda', etiqueta: 'Ayuda', icono: HelpCircle },
] as const

function EnlaceNavegacion({
  a,
  etiqueta,
  icono: Icono,
  exacto,
  onNavegar,
}: {
  a: string
  etiqueta: string
  icono: typeof LayoutDashboard
  exacto?: boolean
  onNavegar?: () => void
}) {
  return (
    <NavLink
      to={a}
      end={exacto}
      onClick={onNavegar}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )
      }
    >
      <Icono className="size-4" aria-hidden="true" />
      {etiqueta}
    </NavLink>
  )
}

function Sidebar({ onNavegar }: { onNavegar?: () => void }) {
  const { session, cerrarSesion } = useSession()

  return (
    <div className="flex h-full flex-col gap-6 border-r bg-card px-3 py-5">
      <Link to="/" onClick={onNavegar} className="flex items-center gap-3 px-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Boxes className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold leading-tight">Inventario UTI</span>
          <span className="block truncate text-xs text-muted-foreground">MD Pueblo Nuevo</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-1" aria-label="Navegación principal">
        {NAVEGACION.map((item) => (
          <EnlaceNavegacion key={item.a} {...item} onNavegar={onNavegar} />
        ))}
      </nav>

      <div className="space-y-1 border-t pt-3">
        {NAVEGACION_SECUNDARIA.map((item) => (
          <EnlaceNavegacion key={item.a} {...item} onNavegar={onNavegar} />
        ))}

        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg px-2 py-1.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium">{session?.user.email}</p>
            <p className="text-[11px] text-muted-foreground">Administrador</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            onClick={() => void cerrarSesion()}
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function AppLayout() {
  const { session, cargando } = useSession()
  const location = useLocation()
  const [menuAbierto, setMenuAbierto] = useState(false)

  if (cargando) return <PantallaCarga mensaje="Verificando sesión…" />

  if (!session) {
    return (
      <Navigate to="/login" replace state={{ desde: location.pathname + location.search }} />
    )
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        <Sidebar />
      </aside>

      {menuAbierto ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 h-full w-full bg-slate-950/50"
            aria-label="Cerrar menú"
            onClick={() => setMenuAbierto(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-card shadow-xl">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-3 top-3 z-10"
              onClick={() => setMenuAbierto(false)}
              aria-label="Cerrar menú"
            >
              <X />
            </Button>
            <Sidebar onNavegar={() => setMenuAbierto(false)} />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir menú"
          >
            <Menu />
          </Button>
          <span className="text-sm font-semibold">Inventario UTI</span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <footer className="border-t px-4 py-4 text-xs text-muted-foreground sm:px-6">
          Municipalidad Distrital de Pueblo Nuevo · Inventario de equipos tecnológicos
        </footer>
      </div>
    </div>
  )
}
