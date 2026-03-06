'use client'
import { useRef, useState, useEffect, useCallback } from 'react'

interface VideoSlide {
  title: string
  bullets: string[]
  narration: string
}

interface AnimatedVideoPlayerProps {
  slides: VideoSlide[]
  title: string
}

// ── Canvas theme ──────────────────────────────────────────────
const BG_DARK = '#0F0F23'
const BG_CARD = '#1A1A35'
const ACCENT = '#6366F1'
const ACCENT2 = '#8B5CF6'
const TEXT_WHITE = '#F1F5F9'
const TEXT_MUTED = '#94A3B8'
const TEXT_BULLET = '#E2E8F0'

const CANVAS_W = 960
const CANVAS_H = 540

function drawSlide(ctx: CanvasRenderingContext2D, slide: VideoSlide, progress: number, slideIndex: number, total: number) {
  // Background
  ctx.fillStyle = BG_DARK
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // Animated gradient header bar
  const grad = ctx.createLinearGradient(0, 0, CANVAS_W, 80)
  grad.addColorStop(0, ACCENT)
  grad.addColorStop(1, ACCENT2)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, CANVAS_W, 80)

  // Slide number badge
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.beginPath()
  ctx.roundRect(CANVAS_W - 100, 20, 70, 36, 18)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 14px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(`${slideIndex + 1} / ${total}`, CANVAS_W - 65, 43)

  // Title
  ctx.textAlign = 'left'
  ctx.font = 'bold 28px Arial'
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(slide.title, 40, 54)

  // Card background for content
  ctx.fillStyle = BG_CARD
  roundRect(ctx, 30, 100, CANVAS_W - 60, CANVAS_H - 140, 16)

  // Accent left border
  const accentGrad = ctx.createLinearGradient(0, 100, 0, CANVAS_H - 40)
  accentGrad.addColorStop(0, ACCENT)
  accentGrad.addColorStop(1, ACCENT2)
  ctx.fillStyle = accentGrad
  roundRect(ctx, 30, 100, 5, CANVAS_H - 140, 3)

  // Animated bullet reveal based on progress
  const visibleBullets = Math.max(1, Math.ceil(slide.bullets.length * progress))
  const bulletStartY = 140
  const bulletSpacing = Math.min(54, (CANVAS_H - 180) / Math.max(slide.bullets.length, 1))

  slide.bullets.slice(0, visibleBullets).forEach((bullet, i) => {
    const y = bulletStartY + i * bulletSpacing
    const alpha = i === visibleBullets - 1 ? Math.min(1, (progress * slide.bullets.length) % 1 + 0.3) : 1

    // Bullet dot
    ctx.globalAlpha = alpha
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.arc(62, y - 4, 5, 0, Math.PI * 2)
    ctx.fill()

    // Bullet text (wrap at ~800px)
    ctx.fillStyle = TEXT_BULLET
    ctx.font = '17px Arial'
    ctx.globalAlpha = alpha
    wrapText(ctx, bullet, 80, y, CANVAS_W - 120, 22)

    ctx.globalAlpha = 1
  })

  // Progress bar at bottom
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fillRect(0, CANVAS_H - 8, CANVAS_W, 8)
  const barGrad = ctx.createLinearGradient(0, 0, CANVAS_W, 0)
  barGrad.addColorStop(0, ACCENT)
  barGrad.addColorStop(1, ACCENT2)
  ctx.fillStyle = barGrad
  ctx.fillRect(0, CANVAS_H - 8, CANVAS_W * progress, 8)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number) {
  const words = text.split(' ')
  let line = ''
  let currentY = y
  for (const word of words) {
    const test = line ? line + ' ' + word : word
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, currentY)
      line = word
      currentY += lineH
    } else {
      line = test
    }
  }
  if (line) ctx.fillText(line, x, currentY)
}

function speakText(text: string, lang: string): Promise<void> {
  return new Promise(resolve => {
    if (typeof window === 'undefined' || !window.speechSynthesis) { resolve(); return }
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.lang = lang
    utt.rate = 0.9
    utt.onend = () => resolve()
    utt.onerror = () => resolve()
    window.speechSynthesis.speak(utt)
  })
}

function detectLang(text: string): string {
  const hindiChars = (text.match(/[\u0900-\u097F]/g) || []).length
  return hindiChars > 5 ? 'hi-IN' : 'en-US'
}

export function AnimatedVideoPlayer({ slides, title }: AnimatedVideoPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const [currentSlide, setCurrentSlide] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [progress, setProgress] = useState(0)
  const [recordingDone, setRecordingDone] = useState(false)
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)

  const SLIDE_DURATION_MS = 6000

  // Draw preview of current slide
  const drawPreview = useCallback((slideIdx: number, prog: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    drawSlide(ctx, slides[slideIdx], prog, slideIdx, slides.length)
  }, [slides])

  useEffect(() => {
    drawPreview(currentSlide, 0)
  }, [currentSlide, drawPreview])

  async function startRecording() {
    const canvas = canvasRef.current
    if (!canvas) return
    setRecordingDone(false)
    setVideoBlob(null)
    chunksRef.current = []

    // Capture canvas stream at 25fps
    const stream = canvas.captureStream(25)
    const recorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm'
    })
    mediaRecorderRef.current = recorder
    recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      setVideoBlob(blob)
      setRecordingDone(true)
      setIsRecording(false)
      setIsPlaying(false)
    }
    recorder.start(200)
    setIsRecording(true)
    await animateAllSlides()
    recorder.stop()
  }

  async function animateAllSlides() {
    setIsPlaying(true)
    for (let i = 0; i < slides.length; i++) {
      setCurrentSlide(i)
      const slide = slides[i]
      const lang = detectLang(slide.narration)

      // Start TTS narration (non-blocking)
      const speechPromise = speakText(slide.narration, lang)

      // Animate slide for SLIDE_DURATION_MS
      await new Promise<void>(resolve => {
        const start = performance.now()
        function frame(now: number) {
          const elapsed = now - start
          const prog = Math.min(1, elapsed / SLIDE_DURATION_MS)
          setProgress(prog)
          const ctx = canvasRef.current?.getContext('2d')
          if (ctx) drawSlide(ctx, slide, prog, i, slides.length)
          if (prog < 1) {
            rafRef.current = requestAnimationFrame(frame)
          } else {
            resolve()
          }
        }
        rafRef.current = requestAnimationFrame(frame)
      })

      // Wait for speech to finish too (whichever is longer)
      await speechPromise
    }
    setIsPlaying(false)
    setProgress(1)
  }

  function stopAll() {
    cancelAnimationFrame(rafRef.current)
    window.speechSynthesis?.cancel()
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    } else {
      setIsPlaying(false)
      setIsRecording(false)
    }
  }

  function downloadVideo() {
    if (!videoBlob) return
    const url = URL.createObjectURL(videoBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_video.webm`
    a.click()
    URL.revokeObjectURL(url)
  }

  function prevSlide() { setCurrentSlide(i => Math.max(0, i - 1)); setProgress(0) }
  function nextSlide() { setCurrentSlide(i => Math.min(slides.length - 1, i + 1)); setProgress(0) }

  return (
    <div className="space-y-4">
      {/* Canvas */}
      <div className="rounded-2xl overflow-hidden shadow-2xl relative" style={{ border: '2px solid rgba(99,102,241,0.3)' }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full"
          style={{ display: 'block' }}
        />
        {isRecording && (
          <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold"
            style={{ backgroundColor: 'rgba(239,68,68,0.9)', color: '#FFF' }}>
            <span className="w-2 h-2 rounded-full bg-white animate-pulse inline-block" />
            REC
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        {/* Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={prevSlide}
            disabled={isPlaying || currentSlide === 0}
            className="px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-40 transition-all"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)' }}
          >← Prev</button>
          <span className="text-sm" style={{ color: '#94A3B8' }}>{currentSlide + 1} / {slides.length}</span>
          <button
            onClick={nextSlide}
            disabled={isPlaying || currentSlide === slides.length - 1}
            className="px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-40 transition-all"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)' }}
          >Next →</button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {!isPlaying && !isRecording && (
            <>
              <button
                onClick={animateAllSlides}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-semibold transition-all"
                style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', boxShadow: '0 0 15px rgba(99,102,241,0.3)' }}
              >
                ▶ Preview
              </button>
              <button
                onClick={startRecording}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-semibold transition-all"
                style={{ background: 'linear-gradient(135deg, #EC4899, #EF4444)', boxShadow: '0 0 15px rgba(236,72,153,0.3)' }}
              >
                🎬 Record Video
              </button>
            </>
          )}
          {(isPlaying || isRecording) && (
            <button
              onClick={stopAll}
              className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-semibold"
              style={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)' }}
            >
              ⏹ Stop
            </button>
          )}
          {recordingDone && videoBlob && (
            <button
              onClick={downloadVideo}
              className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-semibold transition-all"
              style={{ background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: '0 0 15px rgba(16,185,129,0.3)' }}
            >
              ⬇ Download .webm
            </button>
          )}
        </div>
      </div>

      {recordingDone && (
        <p className="text-sm text-center" style={{ color: '#34D399' }}>
          ✅ Video recording complete! Download karke WhatsApp/YouTube pe share karo.
        </p>
      )}

      {/* Slide list */}
      <div className="rounded-2xl p-4 space-y-2" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.15)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: '#64748B' }}>Slides</p>
        {slides.map((s, i) => (
          <button
            key={i}
            onClick={() => { if (!isPlaying) { setCurrentSlide(i); setProgress(0) } }}
            disabled={isPlaying}
            className="w-full text-left px-3 py-2 rounded-xl text-sm transition-all disabled:cursor-not-allowed"
            style={i === currentSlide
              ? { backgroundColor: 'rgba(99,102,241,0.2)', color: '#A5B4FC', border: '1px solid rgba(99,102,241,0.4)' }
              : { backgroundColor: 'transparent', color: '#94A3B8', border: '1px solid transparent' }}
          >
            <span className="mr-2 font-semibold" style={{ color: '#6366F1' }}>{i + 1}.</span>
            {s.title}
          </button>
        ))}
      </div>
    </div>
  )
}
