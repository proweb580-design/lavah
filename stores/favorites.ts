"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

// Избранное хранится на устройстве (см. docs/ARCHITECTURE.md, раздел 8).
type FavoritesState = { slugs: string[]; toggle: (slug: string) => void }

export const useFavorites = create<FavoritesState>()(
  persist(
    (set) => ({
      slugs: [],
      toggle: (slug) =>
        set((s) => ({
          slugs: s.slugs.includes(slug) ? s.slugs.filter((x) => x !== slug) : [...s.slugs, slug],
        })),
    }),
    { name: "lavah-favorites", version: 1 }
  )
)
