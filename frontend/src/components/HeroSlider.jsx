import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

const FALLBACK_BANNER = {
  id:1, title:'Shop Smarter with', highlight:'Ibn E Zafar',
  badge_text:"🇵🇰 Pakistan's Trusted Store",
  subtitle:'Premium products · Cash on Delivery',
  cta_text:'Shop Now', cta_link:'/products',
  gradient_from:'#051220', gradient_to:'#102a43',
  accent_color:'#34d399', badge_color:'#10b981',
  featured_product_detail:null,
}

const SLIDE_INTERVAL = 3000

export default function HeroSlider({ stats }) {
  const [banners, setBanners] = useState([])
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const loadBanners = () => {
      const t = Date.now()
      api.get(`/banners-active/?placement=homepage&_t=${t}`)
        .then(res => setBanners(res.data.length > 0 ? res.data : [FALLBACK_BANNER]))
        .catch(() => setBanners([FALLBACK_BANNER]))
    }
    loadBanners()
    const timer = setInterval(loadBanners, 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (banners.length <= 1) return
    const timer = setInterval(() => setCurrent(c => (c + 1) % banners.length), SLIDE_INTERVAL)
    return () => clearInterval(timer)
  }, [banners.length])

  const next = () => setCurrent(c => (c + 1) % banners.length)
  const prev = () => setCurrent(c => (c - 1 + banners.length) % banners.length)

  if (banners.length === 0) return null

  return (
    <section className="w-full py-4">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4">
        <div className="relative w-full h-[280px] sm:h-[340px] md:h-[420px] lg:h-[480px] rounded-2xl overflow-hidden bg-ink-900 shadow-warm">
          {banners.map((banner, index) => {
            const fp = banner.featured_product_detail
            const hasProduct = fp !== null && fp !== undefined
            const isActive = index === current

            return (
              <div key={banner.id} className={`absolute inset-0 transition-opacity duration-1000 ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                {/* Background */}
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: banner.image_url
                      ? `url(${banner.image_url})`
                      : `linear-gradient(135deg, ${banner.gradient_from}, ${banner.gradient_to})`,
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/20 md:to-transparent" />
                </div>

                {/* Content */}
                <div className="relative h-full px-5 md:px-12 flex items-center">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 w-full items-center">
                    <div className="md:col-span-2 text-white text-center md:text-left">
                      {banner.badge_text && (
                        <span
                          className="inline-block text-white text-[10px] sm:text-[11px] md:text-xs font-bold px-3 py-1 rounded-full mb-2 md:mb-3 tracking-widest uppercase"
                          style={{ backgroundColor: banner.badge_color }}
                        >
                          {banner.badge_text}
                        </span>
                      )}
                      <h1 className="text-xl sm:text-2xl md:text-4xl lg:text-5xl font-serif font-bold leading-tight mb-2 md:mb-3">
                        {banner.title} {banner.highlight && <span style={{ color: banner.accent_color }}>{banner.highlight}</span>}
                      </h1>
                      {banner.subtitle && (
                        <p className="text-[12px] sm:text-sm md:text-base text-gray-200 mb-4 md:mb-5 max-w-lg mx-auto md:mx-0 line-clamp-2">
                          {banner.subtitle}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 md:gap-3 justify-center md:justify-start">
                        {banner.cta_text && (
                          <Link
                            to={banner.cta_link}
                            className="btn-gold text-white font-bold px-5 py-2 sm:px-6 sm:py-2.5 md:px-7 md:py-3 rounded-full text-[12px] sm:text-xs md:text-sm tracking-wide shadow-md hover:shadow-lg transition-all"
                          >
                            {banner.cta_text} →
                          </Link>
                        )}
                        <Link
                          to="/products"
                          className="bg-white/10 backdrop-blur border border-white/30 hover:bg-white/20 text-white font-semibold px-5 py-2 sm:px-6 sm:py-2.5 md:px-7 md:py-3 rounded-full text-[12px] sm:text-xs md:text-sm tracking-wide transition-all"
                        >
                          Browse All
                        </Link>
                      </div>
                    </div>

                    {/* Featured Product Card */}
                    {hasProduct && (
                      <div className="hidden md:flex justify-end">
                        <Link
                          to={`/product/${fp.slug}`}
                          className="group bg-white/10 backdrop-blur-xl rounded-2xl p-3 border border-white/20 shadow-2xl w-full max-w-[210px] hover:bg-white/20 transition-all hover:scale-105"
                        >
                          <div className="relative">
                            <div className="aspect-square bg-white rounded-xl overflow-hidden mb-2">
                              {fp.image_url ? (
                                <img src={fp.image_url} alt={fp.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-4xl">📦</div>
                              )}
                            </div>
                            {fp.discount_percent > 0 && (
                              <span className="absolute top-1 right-1 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow">
                                -{fp.discount_percent}%
                              </span>
                            )}
                          </div>
                          <h3 className="text-xs font-serif font-bold text-white mb-1 line-clamp-1">{fp.name}</h3>
                          <div className="flex items-baseline gap-1 mb-2 flex-wrap">
                            <span className="text-sm font-black text-white">Rs {fp.final_price.toLocaleString()}</span>
                            {fp.discount_price && (
                              <span className="text-[10px] text-white/50 line-through">Rs {fp.price.toLocaleString()}</span>
                            )}
                          </div>
                          {/* ✅ FIXED: Grab Deal button — emerald, proper font */}
                          <div className="mt-2 bg-emerald-500 hover:bg-emerald-400 text-white text-center py-2 rounded-lg font-bold text-[11px] tracking-wide transition-colors">
                            🛒 Grab Deal
                          </div>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {/* ✅ FIXED: Navigation arrows — bigger, cleaner */}
          {banners.length > 1 && (
            <>
              <button
                onClick={prev}
                aria-label="Previous slide"
                className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-11 md:h-11 bg-black/40 hover:bg-black/60 backdrop-blur text-white rounded-full flex items-center justify-center transition-all shadow-lg"
              >
                <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"/>
                </svg>
              </button>
              <button
                onClick={next}
                aria-label="Next slide"
                className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-11 md:h-11 bg-black/40 hover:bg-black/60 backdrop-blur text-white rounded-full flex items-center justify-center transition-all shadow-lg"
              >
                <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"/>
                </svg>
              </button>
            </>
          )}

          {/* Dots — fixed size on mobile (not stretched by min-height rule) */}
          {banners.length > 1 && (
            <div className="absolute bottom-3 md:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 md:gap-2">
              {banners.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => { e.preventDefault(); setCurrent(i) }}
                  aria-label={`Go to slide ${i+1}`}
                  className="compact-btn rounded-full transition-all duration-300"
                  style={{
                    width: i === current ? '24px' : '6px',
                    height: '4px',
                    minWidth: i === current ? '24px' : '6px',
                    minHeight: '0px',
                    padding: 0,
                    backgroundColor: i === current ? '#10b981' : 'rgba(255,255,255,0.5)',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
