import { onSnapshot, type Query } from 'firebase/firestore'
import { useEffect, useState } from 'react'

/**
 * Suscripción en tiempo real a una query. `key` identifica la query:
 * cuando cambia, se vuelve a suscribir. Pasa `null` como query para no suscribirse.
 */
export function useCollection<T>(query: Query | null, key: string) {
  const [state, setState] = useState<{ key: string; data: T[]; error: Error | null; loaded: boolean }>({
    key,
    data: [],
    error: null,
    loaded: false,
  })

  useEffect(() => {
    if (!query) return
    return onSnapshot(
      query,
      (snap) =>
        setState({ key, data: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T), error: null, loaded: true }),
      (error) => {
        console.error(error)
        setState({ key, data: [], error, loaded: true })
      },
    )
    // la query se reconstruye en cada render; `key` es su identidad estable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const fresh = state.key === key
  return {
    data: fresh ? state.data : [],
    error: fresh ? state.error : null,
    loading: query !== null && (!fresh || !state.loaded),
  }
}
