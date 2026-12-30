import { Link } from 'react-router-dom'

// Only known internal routes or explicitly secure external links from store CMS.
export function safeDestination(value, fallback = '/products') {
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f\\]/.test(value)) return fallback
  if (/^\/(?!\/)/.test(value)) return value
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {}
  return fallback
}

export default function StoreLink({ to, newTab = false, children, ...props }) {
  const destination = safeDestination(to)
  if (destination.startsWith('https:') || newTab) {
    return <a {...props} href={destination} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener noreferrer' : undefined}>{children}</a>
  }
  return <Link {...props} to={destination}>{children}</Link>
}
