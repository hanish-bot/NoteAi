import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import Document from '@/models/Document'
import { getKimi } from '@/lib/kimi'
// @ts-ignore
import pptxgen from 'pptxgenjs'

// ── Theme Configs ──────────────────────────────────────────────
const THEMES: Record<string, {
  titleBg: string
  titleText: string
  titleSub: string
  slideBg: string
  headerBg: string
  headerText: string
  bulletColor: string
  accentBar: string
}> = {
  'dark-pro': {
    titleBg: '0F0F23',
    titleText: 'FFFFFF',
    titleSub: 'A5B4FC',
    slideBg: '1A1A35',
    headerBg: '4F46E5',
    headerText: 'FFFFFF',
    bulletColor: 'E2E8F0',
    accentBar: '6366F1',
  },
  'clean-white': {
    titleBg: '4F46E5',
    titleText: 'FFFFFF',
    titleSub: 'C7D2FE',
    slideBg: 'FFFFFF',
    headerBg: '4F46E5',
    headerText: 'FFFFFF',
    bulletColor: '374151',
    accentBar: '818CF8',
  },
  'nature': {
    titleBg: '064E3B',
    titleText: 'FFFFFF',
    titleSub: '6EE7B7',
    slideBg: 'F0FDF4',
    headerBg: '059669',
    headerText: 'FFFFFF',
    bulletColor: '1F2937',
    accentBar: '10B981',
  },
  'gradient': {
    titleBg: '2D1B69',
    titleText: 'FFFFFF',
    titleSub: 'DDD6FE',
    slideBg: '1E1B4B',
    headerBg: '7C3AED',
    headerText: 'FFFFFF',
    bulletColor: 'E2E8F0',
    accentBar: 'A78BFA',
  },
  'editorial': {
    titleBg: '111827',
    titleText: 'FFFFFF',
    titleSub: '9CA3AF',
    slideBg: 'F9FAFB',
    headerBg: '111827',
    headerText: 'FFFFFF',
    bulletColor: '111827',
    accentBar: '374151',
  },
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const { topic, slideCount = 8, language = 'auto', style = 'dark-pro' } = await req.json()

    const theme = THEMES[style] ?? THEMES['dark-pro']

    await connectDB()
    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    // Fetch all document text for this notebook
    const docs = await Document.find({ _id: { $in: notebook.documents } }).lean()
    const notesText = docs.map((d: any) => `[${d.title}]\n${d.extractedText || ''}`).join('\n\n---\n\n').slice(0, 12000)

    const langInstruction = language === 'auto'
      ? 'Detect the language from the notes and generate slides in that language (Hindi/English/Hinglish).'
      : `Generate slides in ${language}.`

    const prompt = `You are an expert presentation designer. Based on the following study notes, create a structured PowerPoint presentation.
${langInstruction}
Topic focus: ${topic || 'All topics in the notes'}
Number of slides: ${slideCount}

Notes:
${notesText}

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "title": "Presentation Title",
  "subject": "Subject Name",
  "slides": [
    {
      "title": "Slide Title",
      "bullets": ["Point 1", "Point 2", "Point 3"],
      "speakerNote": "Brief speaker note for this slide"
    }
  ]
}`

    const kimi = getKimi()
    const MODELS = ['arcee-ai/trinity-large-preview:free','meta-llama/llama-3.3-70b-instruct:free','google/gemma-3-12b-it:free','liquid/lfm-2.5-1.2b-instruct:free','google/gemma-3-4b-it:free']
    let completion: any = null
    for (const model of MODELS) {
      try { completion = await kimi.chat.completions.create({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 3000 }); break }
      catch (err: any) { if (err?.status === 429 || err?.status === 404) { console.warn(`PPT: ${model} unavailable`); continue }; throw err }
    }
    if (!completion) throw new Error('All models unavailable')

    const raw = completion.choices[0]?.message?.content || ''
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return NextResponse.json({ error: 'Failed to generate slide content' }, { status: 500 })

    const slideData = JSON.parse(jsonMatch[0])

    // ── Generate PPTX with selected theme ──────────────────────
    const prs = new pptxgen()
    prs.layout = 'LAYOUT_WIDE'

    // Title slide
    const titleSlide = prs.addSlide()
    titleSlide.background = { color: theme.titleBg }
    titleSlide.addText(slideData.title, {
      x: 0.5, y: 1.5, w: '90%', h: 1.5,
      fontSize: 36, bold: true, color: theme.titleText, align: 'center'
    })
    titleSlide.addText(slideData.subject || notebook.title, {
      x: 0.5, y: 3.2, w: '90%', h: 0.8,
      fontSize: 20, color: theme.titleSub, align: 'center'
    })

    // Content slides
    for (const slide of slideData.slides) {
      const s = prs.addSlide()
      s.background = { color: theme.slideBg }

      // Title header bar
      s.addShape(prs.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 1.0, fill: { color: theme.headerBg } })
      s.addText(slide.title, {
        x: 0.3, y: 0.1, w: '95%', h: 0.8,
        fontSize: 22, bold: true, color: theme.headerText
      })

      // Accent line
      s.addShape(prs.ShapeType.rect, { x: 0, y: 1.0, w: '100%', h: 0.05, fill: { color: theme.accentBar } })

      // Bullet points
      const bullets = slide.bullets.map((b: string) => ({
        text: b,
        options: { bullet: true, fontSize: 16, color: theme.bulletColor }
      }))
      s.addText(bullets, { x: 0.5, y: 1.2, w: '90%', h: 4.5, valign: 'top' })

      if (slide.speakerNote) {
        s.addNotes(slide.speakerNote)
      }
    }

    // Export to base64
    const pptxBase64 = await prs.write({ outputType: 'base64' })

    return NextResponse.json({
      slides: slideData.slides,
      title: slideData.title,
      subject: slideData.subject,
      style,
      pptxBase64,
      filename: `${slideData.title.replace(/[^a-z0-9]/gi, '_')}.pptx`
    })
  } catch (error) {
    console.error('PPT error:', error)
    return NextResponse.json({ error: 'PPT generation failed' }, { status: 500 })
  }
}
