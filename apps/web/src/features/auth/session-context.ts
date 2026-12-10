import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export interface SessionState {
  session: Session | null
  cargando: boolean
  cerrarSesion: () => Promise<void>
}

export const SessionContext = createContext<SessionState | null>(null)

export function useSession(): SessionState {
  const contexto = useContext(SessionContext)
  if (!contexto) {
    throw new Error('useSession debe usarse dentro de SessionProvider')
  }
  return contexto
}
