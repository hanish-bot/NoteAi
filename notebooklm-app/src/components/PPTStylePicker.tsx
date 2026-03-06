'use client'
import { useEffect, useRef } from 'react'

interface ThemeConfig {
  id: string
  name: string
  titleBg: string
  headerBg: string
  slideBg: string
  textColor: string
  accentColor: string
}

const THEMES: ThemeConfig[] = [
  { id: 'dark-pro',    name: 'Dark Pro',     titleBg: '#0F0F23', headerBg: '#4F46E5', slideBg: '#1A1A35', textColor: '#E2E8F0', accentColor: '#6366F1' },
  { id: 'clean-white', name: 'Clean White',  titleBg: '#4F46E5', headerBg: '#4F46E5', slideBg: '#FFFFFF', textColor: '#374151', accentColor: '#818CF8' },
  { id: 'nature',      name: 'Nature',       titleBg: '#064E3B', headerBg: '#059669', slideBg: '#F0FDF4', textColor: '#1F2937', accentColor: '#10B981' },
  { id: 'gradient',    name: 'Gradient',     titleBg: '#2D1B69', headerBg: '#7C3AED', slideBg: '#1E1B4B', textColor: '#E2E8F0', accentColor: '#A78BFA' },
  { id: 'editorial',   name: 'Editorial',    titleBg: '#111827', headerBg: '#111827', slideBg: '#F9FAFB', textColor: '#111827', accentColor: '#374151' },
]

interface PPTStylePickerProps {
  selected: string
  onChange: (id: string) => void
}

function ThumbCanvas({ theme, active }: { theme: ThemeConfig; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const W = canvas.width
    const H = canvas.height

    // Slide background
    ctx.fillStyle = theme.slideBg
    ctx.fillRect(0, 0, W, H)

    // Header bar
    ctx.fillStyle = theme.headerBg
    ctx.fillRect(0, 0, W, H * 0.28)

    // Title text placeholder
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(W * 0.08, H * 0.08, W * 0.75, H * 0.07)
    ctx.fillRect(W * 0.08, H * 0.17, W * 0.55, H * 0.05)

    // Accent line
    ctx.fillStyle = theme.accentColor
    ctx.fillRect(0, H * 0.28, W, H * 0.015)

    // Bullet lines
    ctx.fillStyle = theme.textColor
    const opacity = theme.slideBg === '#FFFFFF' || theme.slideBg === '#F9FAFB' || theme.slideBg === '#F0FDF4' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)'
    ctx.fillStyle = opacity
    const lineY = [0.35, 0.47, 0.59, 0.71]
    for (const y of lineY) {
      // bullet dot
      ctx.beginPath()
      ctx.arc(W * 0.06, H * y + H * 0.025, H * 0.02, 0, Math.PI * 2)
      ctx.fillStyle = theme.accentColor
      ctx.fill()
      // line
      ctx.fillStyle = opacity
      ctx.fillRect(W * 0.12, H * y + H * 0.01, W * (0.5 + Math.random() * 0.25), H * 0.03)
    }
  }, [theme])

  return (
    <canvas
      ref={ref}
      width={160}
      height={90}
      className="w-full rounded-lg"
      style={{ display: 'block', border: active ? '2px solid #6366F1' : '2px solid transparent' }}
    />
  )
}

export function PPTStylePicker({ selected, onChange }: PPTStylePickerProps) {
  return (
    <div>
      <label className="block text-sm font-medium mb-3" style={{ color: '#94A3B8' }}>Slide Theme</label>
      <div className="grid grid-cols-5 gap-3">
        {THEMES.map(theme => (
          <button
            key={theme.id}
            onClick={() => onChange(theme.id)}
            className="flex flex-col items-center gap-2 p-2 rounded-xl transition-all"
            style={selected === theme.id
              ? { backgroundColor: 'rgba(99,102,241,0.15)', border: '2px solid #6366F1', boxShadow: '0 0 12px rgba(99,102,241,0.3)' }
              : { backgroundColor: 'rgba(255,255,255,0.04)', border: '2px solid rgba(99,102,241,0.15)' }}
          >
            <ThumbCanvas theme={theme} active={selected === theme.id} />
            <span className="text-xs font-medium" style={{ color: selected === theme.id ? '#A5B4FC' : '#94A3B8' }}>
              {theme.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
