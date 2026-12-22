import { useState } from 'react'
import { imageFor } from '../data/catalog'

/** Foto real do catálogo (padronizada 4:3). crossOrigin garante captura pelo html-to-image. */
export default function Photo({ id, alt, className = '' }: { id?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!id || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-emerald-800 to-ink-800 p-2 text-center text-xs font-bold text-gold-300 ${className}`}>
        {alt}
      </div>
    )
  }
  return (
    <img
      src={imageFor(id)}
      alt={alt}
      crossOrigin="anonymous"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  )
}
