import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

export default function PromoBanner({ placement }) {
  const [banner, setBanner] = useState(null)

  useEffect(() => {
    api.get(`/banners-active/?placement=${placement}`)
      .then((res) => {
        if (res.data.length > 0) setBanner(res.data[0])
      })
      .catch(() => {})
  }, [placement])

  if (!banner) return null

  return (
    <Link
      to={banner.cta_link || '/products'}
      className="block relative rounded-2xl overflow-hidden group"
      style={{
        backgroundImage: banner.image_url
          ? `url(${banner.image_url})`
          : `linear-gradient(135deg, ${banner.gradient_from}, ${banner.gradient_to})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        minHeight: '200px',
      }}
    >
      <div className="absolute inset-0 bg-black/50 group-hover:bg-black/40 transition" />
      <div className="relative p-6 md:p-10 flex flex-col justify-center h-full text-white">
        {banner.badge_text && (
          <span
            className="text-xs font-bold tracking-widest uppercase mb-2"
            style={{ color: banner.accent_color }}
          >
            {banner.badge_text}
          </span>
        )}
        <h3 className="text-xl md:text-3xl font-serif font-bold mb-2">
          {banner.title}{' '}
          {banner.highlight && (
            <span style={{ color: banner.accent_color }}>{banner.highlight}</span>
          )}
        </h3>
        {banner.subtitle && (
          <p className="text-sm text-gray-200 mb-4 max-w-md line-clamp-2">
            {banner.subtitle}
          </p>
        )}
        {banner.cta_text && (
          <span className="btn-gold inline-block self-start text-white font-bold px-6 py-2 rounded-full text-sm">
            {banner.cta_text} →
          </span>
        )}
      </div>
    </Link>
  )
}
