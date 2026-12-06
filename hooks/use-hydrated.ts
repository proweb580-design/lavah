"use client"

import { useSyncExternalStore } from "react"

/** true после гидратации: данные из localStorage нельзя рендерить на сервере. */
export const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
