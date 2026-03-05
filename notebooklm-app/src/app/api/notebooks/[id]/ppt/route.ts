import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import Document from '@/models/Document'
import { getKimi } from '@/lib/kimi'
// @ts-ignore
import pptxgen from 'pptxgenjs'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const { topic, slideCount = 8, language = 'auto' } = await req.json()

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
    const completion = await kimi.chat.completions.create({
      model: 'deepseek/deepseek-r1:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 3000,
    })

    const raw = completion.choices[0]?.message?.content || ''
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return NextResponse.json({ error: 'Failed to generate slide content' }, { status: 500 })

    const slideData = JSON.parse(jsonMatch[0])

    // Generate PPTX using pptxgenjs
    const prs = new pptxgen()
    prs.layout = 'LAYOUT_WIDE'

    // Title slide
    const titleSlide = prs.addSlide()
    titleSlide.background = { color: '4F46E5' }
    titleSlide.addText(slideData.title, {
      x: 0.5, y: 1.5, w: '90%', h: 1.5,
      fontSize: 36, bold: true, color: 'FFFFFF', align: 'center'
    })
    titleSlide.addText(slideData.subject || notebook.title, {
      x: 0.5, y: 3.2, w: '90%', h: 0.8,
      fontSize: 20, color: 'C7D2FE', align: 'center'
    })

    // Content slides
    for (const slide of slideData.slides) {
      const s = prs.addSlide()
      s.background = { color: 'FFFFFF' }

      // Title bar
      s.addShape(prs.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 1.0, fill: { color: '4F46E5' } })
      s.addText(slide.title, {
        x: 0.3, y: 0.1, w: '95%', h: 0.8,
        fontSize: 22, bold: true, color: 'FFFFFF'
      })

      // Bullet points
      const bullets = slide.bullets.map((b: string) => ({ text: b, options: { bullet: true, fontSize: 16, color: '374151' } }))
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
      pptxBase64,
      filename: `${slideData.title.replace(/[^a-z0-9]/gi, '_')}.pptx`
    })
  } catch (error) {
    console.error('PPT error:', error)
    return NextResponse.json({ error: 'PPT generation failed' }, { status: 500 })
  }
}
