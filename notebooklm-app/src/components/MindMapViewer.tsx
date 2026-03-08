'use client'
import { useEffect, useRef, useState } from 'react'

interface MindMapViewerProps {
  markdown: string
  title: string
}

export function MindMapViewer({ markdown, title }: MindMapViewerProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const mmRef = useRef<any>(null)

  useEffect(() => {
    // Dynamically import markmap to avoid SSR issues
    async function render() {
      try {
        const { Transformer } = await import('markmap-lib')
        const { Markmap, loadCSS, loadJS } = await import('markmap-view')

        const transformer = new Transformer()
        const { root, features } = transformer.transform(markdown)

        const { styles, scripts } = transformer.getUsedAssets(features)
        if (styles) loadCSS(styles)
        if (scripts) await loadJS(scripts, { getMarkmap: () => ({ Markmap }) })

        if (svgRef.current) {
          svgRef.current.innerHTML = ''
          mmRef.current = Markmap.create(svgRef.current, {}, root)
          setLoaded(true)
        }
      } catch (e: any) {
        setError('Failed to render mind map: ' + e.message)
      }
    }
    render()
  }, [markdown])

  function downloadPNG() {
    if (!svgRef.current) return
    const svg = svgRef.current
    const canvas = document.createElement('canvas')
    const box = svg.getBoundingClientRect()
    canvas.width = box.width * 2
    canvas.height = box.height * 2
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#0F0F23'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const data = new XMLSerializer().serializeToString(svg)
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const a = document.createElement('a')
      a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_mindmap.png`
      a.href = canvas.toDataURL('image/png')
      a.click()
    }
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data)
  }

  return (
    <div className="w-full">
      <div className="flex justify-end mb-3">
        <button
          onClick={downloadPNG}
          disabled={!loaded}
          className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-medium disabled:opacity-40 transition-all"
          style={{ background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: '0 0 15px rgba(16,185,129,0.3)' }}
        >
          ⬇ Download PNG
        </button>
      </div>
      {error && <p className="text-red-400 text-sm mb-2">{error}</p>}
      <style>{`
        .markmap-node text { fill: #F1F5F9 !important; color: #F1F5F9 !important; }
        .markmap-node circle { stroke: #6366F1 !important; fill: #1A1A35 !important; }
        .markmap-link { stroke: rgba(99,102,241,0.5) !important; }
        .markmap-foreign { color: #F1F5F9 !important; }
        .markmap-foreign div { color: #F1F5F9 !important; background: transparent !important; }
        g.markmap-node > text { fill: #E2E8F0 !important; }
        g.markmap-node > line { stroke: rgba(99,102,241,0.4) !important; }
      `}</style>
      <div className="rounded-2xl overflow-hidden relative" style={{ minHeight: '500px', border: '2px solid rgba(99,102,241,0.3)', backgroundColor: '#1A1A35' }}>
        <svg ref={svgRef} className="w-full" style={{ minHeight: '500px', background: '#1A1A35' }} />
        {!loaded && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-sm" style={{ color: '#94A3B8' }}>Rendering mind map...</div>
          </div>
        )}
      </div>
    </div>
  )
}
