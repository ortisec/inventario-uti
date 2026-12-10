import { useEffect, useState } from 'react'

/** Retrasa la actualización de un valor para evitar consultas por cada tecla. */
export function useDebouncedValue<T>(valor: T, retrasoMs = 350): T {
  const [retrasado, setRetrasado] = useState(valor)

  useEffect(() => {
    const temporizador = setTimeout(() => setRetrasado(valor), retrasoMs)
    return () => clearTimeout(temporizador)
  }, [valor, retrasoMs])

  return retrasado
}
