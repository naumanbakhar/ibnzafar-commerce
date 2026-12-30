import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCart = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, qty = 1) => {
        const cap = Math.min(100, Number(product.stock || 0))
        qty = Math.min(cap, Math.max(0, Math.floor(Number(qty) || 0)))
        if (!qty) return
        const items = get().items
        const existing = items.find(i => i.id === product.id)
        if (existing) {
          set({items: items.map(i=>i.id===product.id ? {...i, quantity:Math.min(cap, i.quantity+qty), stock:cap} : i)})
        } else {
          set({items: [...items, {
            id:product.id, name:product.name, slug:product.slug,
            price:Number(product.discount_price ?? product.price),
            image:product.image_url || product.image, category:product.category_name,
            quantity:qty, stock:cap,
          }]})
        }
      },

      removeItem: (id) => set({ items: get().items.filter((i) => i.id !== id) }),

      updateQty: (id, qty) => {
        qty = Math.floor(Number(qty))
        if (!Number.isFinite(qty) || qty < 1) return
        set({
          items: get().items.map((i) => (i.id === id ? { ...i, quantity: Math.min(qty, i.stock ?? 100, 100) } : i)),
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
