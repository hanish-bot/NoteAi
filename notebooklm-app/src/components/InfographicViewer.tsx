'use client'
import { useEffect, useRef } from 'react'

interface Section {
  heading: string
  icon: string
  color: string
  points: string[]
}

interface KeyStat {
  value: string
  label: string
}

interface InfographicData {
  title: string
  subtitle: string
  sections: Section[]
  keyStats: KeyStat[]
  footer: string
  notebookTitle?: string
}

interface Props {
  data: InfographicData
}

const W = 800
const SECTION_PAD = 28
const CORNER = 16

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export default function InfographicViewer({ data }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // NOTE: We do NOT use React state for canvas height.
  // Using state causes a re-render which resets canvas.height and wipes the drawing.
  // Instead, we control canvas dimensions exclusively via the ref.

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // ── Pre-pass: calculate total height ──────────────────────────────────────
    let estimatedH = 180 // header area
    estimatedH += 90     // stats bar

    for (const section of data.sections || []) {
      let sectionH = 48 // heading row
      for (const point of section.points || []) {
        ctx.font = '14px system-ui, sans-serif'
        const lines = wrapText(ctx, point, W - SECTION_PAD * 2 - 40)
        sectionH += lines.length * 20 + 8
      }
      sectionH += SECTION_PAD
      estimatedH += sectionH + 20
    }
    estimatedH += 80 // footer

    const totalH = Math.max(estimatedH, 900)
    // Set dimensions directly — NO state update, so no re-render wipes the canvas
    canvas.width = W
    canvas.height = totalH

    // ── Background ────────────────────────────────────────────────────────────
    const bgGrad = ctx.createLinearGradient(0, 0, 0, totalH)
    bgGrad.addColorStop(0, '#0F0F23')
    bgGrad.addColorStop(1, '#1A1A35')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, W, totalH)

    // subtle grid lines
    ctx.strokeStyle = 'rgba(99,102,241,0.06)'
    ctx.lineWidth = 1
    for (let y = 0; y < totalH; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
    }

    let cy = 0

    // ── Header ────────────────────────────────────────────────────────────────
    const headerGrad = ctx.createLinearGradient(0, 0, W, 140)
    headerGrad.addColorStop(0, 'rgba(99,102,241,0.35)')
    headerGrad.addColorStop(1, 'rgba(139,92,246,0.15)')
    ctx.fillStyle = headerGrad
    ctx.fillRect(0, 0, W, 150)

    // accent top bar
    const accentGrad = ctx.createLinearGradient(0, 0, W, 0)
    accentGrad.addColorStop(0, '#6366F1')
    accentGrad.addColorStop(1, '#8B5CF6')
    ctx.fillStyle = accentGrad
    ctx.fillRect(0, 0, W, 5)

    cy = 40
    ctx.font = 'bold 28px system-ui, sans-serif'
    ctx.fillStyle = '#FFFFFF'
    ctx.textAlign = 'center'
    ctx.fillText(data.title, W / 2, cy)

    cy += 36
    ctx.font = '15px system-ui, sans-serif'
    ctx.fillStyle = '#A5B4FC'
    ctx.fillText(data.subtitle || '', W / 2, cy)

    cy += 30
    ctx.font = '11px system-ui, sans-serif'
    ctx.fillStyle = 'rgba(148,163,184,0.7)'
    ctx.fillText(`NoteAI • ${data.notebookTitle || ''}`, W / 2, cy)

    cy = 165

    // ── Stats Bar ─────────────────────────────────────────────────────────────
    if (data.keyStats?.length) {
      const stats = data.keyStats.slice(0, 4)
      const statW = W / stats.length
      roundRect(ctx, 20, cy, W - 40, 64, 12)
      ctx.fillStyle = 'rgba(99,102,241,0.12)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(99,102,241,0.3)'
      ctx.lineWidth = 1
      ctx.stroke()

      stats.forEach((stat, i) => {
        const sx = 20 + statW * i + statW / 2
        ctx.font = 'bold 22px system-ui, sans-serif'
        ctx.fillStyle = '#A5B4FC'
        ctx.textAlign = 'center'
        ctx.fillText(stat.value, sx, cy + 28)

        ctx.font = '11px system-ui, sans-serif'
        ctx.fillStyle = '#64748B'
        ctx.fillText(stat.label, sx, cy + 46)

        if (i < stats.length - 1) {
          ctx.strokeStyle = 'rgba(99,102,241,0.2)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(20 + statW * (i + 1), cy + 10)
          ctx.lineTo(20 + statW * (i + 1), cy + 54)
          ctx.stroke()
        }
      })

      cy += 84
    }

    // ── Sections ──────────────────────────────────────────────────────────────
    ctx.textAlign = 'left'

    for (const section of data.sections) {
      const sectionStartY = cy
      const innerW = W - 40

      // calculate height
      let sectionH = 48
      const pointLines: string[][] = []
      for (const point of section.points) {
        ctx.font = '14px system-ui, sans-serif'
        const lines = wrapText(ctx, `• ${point}`, innerW - 40)
        pointLines.push(lines)
        sectionH += lines.length * 20 + 6
      }
      sectionH += SECTION_PAD

      // card background
      roundRect(ctx, 20, sectionStartY, innerW, sectionH, CORNER)
      ctx.fillStyle = 'rgba(26,26,53,0.8)'
      ctx.fill()
      ctx.strokeStyle = `${section.color}33`
      ctx.lineWidth = 1
      ctx.stroke()

      // left color bar
      roundRect(ctx, 20, sectionStartY, 4, sectionH, 4)
      ctx.fillStyle = section.color
      ctx.fill()

      // heading icon + text
      ctx.font = '20px system-ui, sans-serif'
      ctx.fillText(section.icon, 36, sectionStartY + 31)

      ctx.font = 'bold 15px system-ui, sans-serif'
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(section.heading, 68, sectionStartY + 31)

      // points
      let py = sectionStartY + 50
      for (let pi = 0; pi < section.points.length; pi++) {
        const lines = pointLines[pi]
        for (let li = 0; li < lines.length; li++) {
          ctx.font = '13px system-ui, sans-serif'
          ctx.fillStyle = li === 0 ? '#CBD5E1' : '#94A3B8'
          ctx.fillText(lines[li], li === 0 ? 36 : 50, py)
          py += 20
        }
        py += 6
      }

      cy = sectionStartY + sectionH + 16
    }

    // ── Footer ────────────────────────────────────────────────────────────────
    cy += 8
    const footerGrad = ctx.createLinearGradient(0, cy, 0, cy + 56)
    footerGrad.addColorStop(0, 'rgba(99,102,241,0.2)')
    footerGrad.addColorStop(1, 'rgba(99,102,241,0.05)')
    roundRect(ctx, 20, cy, W - 40, 56, 12)
    ctx.fillStyle = footerGrad
    ctx.fill()
    ctx.strokeStyle = 'rgba(99,102,241,0.25)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.font = 'italic 13px system-ui, sans-serif'
    ctx.fillStyle = '#A5B4FC'
    ctx.textAlign = 'center'
    const footerLines = wrapText(ctx, `💡 ${data.footer}`, W - 80)
    footerLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, cy + 24 + i * 18)
    })

    // bottom accent
    const bottomGrad = ctx.createLinearGradient(0, 0, W, 0)
    bottomGrad.addColorStop(0, '#6366F1')
    bottomGrad.addColorStop(1, '#8B5CF6')
    ctx.fillStyle = bottomGrad
    ctx.fillRect(0, totalH - 4, W, 4)
  }, [data])

  function handleDownload() {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `infographic-${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105"
          style={{ background: 'linear-gradient(135deg, #F59E0B, #F97316)', boxShadow: '0 4px 15px rgba(245,158,11,0.3)' }}
        >
          ⬇️ Download PNG
        </button>
        <span className="text-xs" style={{ color: '#64748B' }}>{W}px wide • HD quality</span>
      </div>

      {/* Canvas — width/height set via ref in useEffect to prevent re-render wipe */}
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(99,102,241,0.2)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
        <canvas
          ref={canvasRef}
          style={{ display: 'block', maxWidth: '100%' }}
        />
      </div>
    </div>
  )
}
