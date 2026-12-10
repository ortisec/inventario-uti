import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { queryClient } from '@/lib/query-client'
import { supabase } from '@/lib/supabase'
import { SessionContext, type SessionState } from './session-context'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let activo = true

    supabase.auth.getSession().then(({ data }) => {
      if (!activo) return
      setSession(data.session)
      setCargando(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSession(nuevaSesion)
      setCargando(false)
    })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  const cerrarSesion = useCallback(async () => {
    await supabase.auth.signOut()
    queryClient.clear()
  }, [])

  const valor = useMemo<SessionState>(
    () => ({ session, cargando, cerrarSesion }),
    [session, cargando, cerrarSesion],
  )

  return <SessionContext.Provider value={valor}>{children}</SessionContext.Provider>
}
