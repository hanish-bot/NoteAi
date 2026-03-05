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
    ctx.fillStyle = '#ffffff'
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
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium disabled:opacity-40"
        >
          ⬇ Download PNG
        </button>
      </div>
      {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
      <div className="border-2 border-gray-200 rounded-xl overflow-hidden bg-white relative" style={{ minHeight: '500px' }}>
        <svg ref={svgRef} className="w-full" style={{ minHeight: '500px' }} />
        {!loaded && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-gray-400 text-sm">Rendering mind map...</div>
          </div>
        )}
      </div>
    </div>
  )
}
