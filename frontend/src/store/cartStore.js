import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCart = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, qty = 1) => {
        const items = [...get().items]
        const existing = items.find((i) => i.id === product.id)
        if (existing) {
          existing.quantity += qty
        } else {
          items.push({
            id: product.id,
            name: product.name,
            slug: product.slug,
            price: parseFloat(product.discount_price || product.price),
            image: product.image,
            category: product.category_name,
            quantity: qty,
          })
        }
        set({ items })
      },

      removeItem: (id) => set({ items: get().items.filter((i) => i.id !== id) }),

      updateQty: (id, qty) => {
        if (qty < 1) return
        set({
          items: get().items.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
        })
      },

      clear: () => set({ items: [] }),
    }),
    { name: 'iz-cart' }
  )
)

// Selectors
export const cartCount = (s) => s.items.reduce((n, i) => n + i.quantity, 0)
export const cartTotal = (s) => s.items.reduce((n, i) => n + i.price * i.quantity, 0)
