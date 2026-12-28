import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

const FALLBACK_SLOTS = {
  slot_1: [
    {
      id: 'f1', title: 'Electronics', highlight: 'Sale',
      badge_text: '⚡ 30% OFF', cta_text: 'Shop Now',
      cta_link: '/category/electronics',
      gradient_from: '#051220', gradient_to: '#102a43',
      accent_color: '#34d399', badge_color: '#10b981',
    },
  ],
  slot_2: [
    {
      id: 'f2', title: 'Fashion', highlight: 'New',
      badge_text: '🆕 JUST IN', cta_text: 'Explore',
      cta_link: '/category/clothing',
      gradient_from: '#1c1917', gradient_to: '#44403c',
      accent_color: '#fcd34d', badge_color: '#f59e0b',
    },
  ],
  slot_3: [
    {
      id: 'f3', title: 'Free', highlight: 'Delivery',
      badge_text: '🚚 OVER RS 2000', cta_text: 'Shop All',
      cta_link: '/products',
      gradient_from: '#134e4a', gradient_to: '#0f766e',
      accent_color: '#6ee7b7', badge_color: '#10b981',
    },
  ],
}

const ROTATE_MS = 3000

function PosterTile({ poster }) {
  return (
    <Link
      to={poster.cta_link || '/products'}
      className="group relative rounded-xl md:rounded-2xl overflow-hidden h-40 sm:h-48 md:h-56 lg:h-64 2xl:h-80 shadow-warm hover:shadow-warm-lg transition-all duration-300 hover:scale-[1.02] block"
      style={{
        backgroundImage: poster.image_url
          ? `linear-gradient(to bottom, rgba(0,0,0,0.55), rgba(0,0,0,0.75)), url(${poster.image_url})`
          : `linear-gradient(135deg, ${poster.gradient_from}, ${poster.gradient_to})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="relative h-full flex flex-col justify-between p-2.5 sm:p-3 md:p-5 text-white">
        {poster.badge_text && (
          <span
            className="self-start text-white text-[8px] sm:text-[9px] md:text-[11px] font-bold px-1.5 sm:px-2 md:px-3 py-0.5 sm:py-1 rounded-full tracking-wider uppercase"
            style={{ backgroundColor: poster.badge_color }}
          >
            {poster.badge_text}
          </span>
        )}

        <div className="my-auto">
          <h3 className="text-sm sm:text-base md:text-xl lg:text-2xl font-serif font-bold leading-tight drop-shadow-lg">
            {poster.title}{' '}
            {poster.highlight && (
              <span style={{ color: poster.accent_color }} className="block">
                {poster.highlight}
              </span>
            )}
          </h3>
        </div>

        <div className="self-start">
          <span className="inline-block bg-white/20 backdrop-blur border border-white/30 group-hover:bg-white/30 text-white font-semibold text-[9px] sm:text-[10px] md:text-xs px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 rounded-full transition-all">
            {poster.cta_text || 'Shop Now'} →
          </span>
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </Link>
  )
}

export default function ThreePosters() {
  const [slots, setSlots] = useState({
    slot_1: FALLBACK_SLOTS.slot_1,
    slot_2: FALLBACK_SLOTS.slot_2,
    slot_3: FALLBACK_SLOTS.slot_3,
  })
  const [indices, setIndices] = useState({ slot_1: 0, slot_2: 0, slot_3: 0 })

  // Fetch all 3 slots + auto-refresh every 30s (picks up admin changes)
  useEffect(() => {
    const loadPosters = () => {
      // Cache-busting timestamp so new uploads appear immediately
      const t = Date.now()
      Promise.all([
        api.get(`/banners-active/?placement=homepage_slot_1&_t=${t}`).catch(() => ({ data: [] })),
        api.get(`/banners-active/?placement=homepage_slot_2&_t=${t}`).catch(() => ({ data: [] })),
        api.get(`/banners-active/?placement=homepage_slot_3&_t=${t}`).catch(() => ({ data: [] })),
      ]).then(([r1, r2, r3]) => {
        setSlots({
          slot_1: r1.data.length > 0 ? r1.data : FALLBACK_SLOTS.slot_1,
          slot_2: r2.data.length > 0 ? r2.data : FALLBACK_SLOTS.slot_2,
          slot_3: r3.data.length > 0 ? r3.data : FALLBACK_SLOTS.slot_3,
        })
      })
    }

    loadPosters()

    // Auto-refresh every 30 seconds (no page reload needed)
    const refreshTimer = setInterval(loadPosters, 30000)
    return () => clearInterval(refreshTimer)
  }, [])

  // Auto-rotate each slot independently
  useEffect(() => {
    const timer = setInterval(() => {
      setIndices(prev => ({
        slot_1: slots.slot_1.length > 1 ? (prev.slot_1 + 1) % slots.slot_1.length : 0,
        slot_2: slots.slot_2.length > 1 ? (prev.slot_2 + 1) % slots.slot_2.length : 0,
        slot_3: slots.slot_3.length > 1 ? (prev.slot_3 + 1) % slots.slot_3.length : 0,
      }))
    }, ROTATE_MS)
    return () => clearInterval(timer)
  }, [slots])

  const renderSlot = (key) => {
    const posters = slots[key]
    const idx = indices[key]
    const current = posters[idx] || posters[0]
    if (!current) return <div />

    return (
      <div className="relative w-full h-full">
        {/* Crossfade between posters in this slot */}
        {posters.map((p, i) => (
          <div
            key={p.id || `${key}-${i}`}
            className={`absolute inset-0 transition-opacity duration-700 ${
              i === idx ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <PosterTile poster={p} />
          </div>
        ))}

        {/* Slot indicator dots (only if multiple) */}
        {posters.length > 1 && (
          <div className="absolute bottom-1 md:bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 md:gap-1">
            {posters.map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.preventDefault(); setIndices(prev => ({ ...prev, [key]: i })) }}
                aria-label={`${key} poster ${i+1}`}
                className="compact-btn rounded-full transition-all"
                style={{
                  width: i === idx ? '10px' : '4px',
                  height: '3px',
                  minWidth: i === idx ? '10px' : '4px',
                  minHeight: '0px',
                  padding: 0,
                  backgroundColor: i === idx ? '#ffffff' : 'rgba(255,255,255,0.5)',
                  border: 'none',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <section className="w-full max-w-[1440px] mx-auto px-3 sm:px-4 py-3 sm:py-4">
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <div className="h-40 sm:h-48 md:h-56 lg:h-64 2xl:h-80">{renderSlot('slot_1')}</div>
        <div className="h-40 sm:h-48 md:h-56 lg:h-64 2xl:h-80">{renderSlot('slot_2')}</div>
        <div className="h-40 sm:h-48 md:h-56 lg:h-64 2xl:h-80">{renderSlot('slot_3')}</div>
      </div>
    </section>
  )
}
