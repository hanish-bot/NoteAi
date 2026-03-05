import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import OpenAI from 'openai'

// Use OpenAI directly for Vision
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const formData = await req.formData()
    const file = formData.get('image') as File
    if (!file) return NextResponse.json({ error: 'No image provided' }, { status: 400 })

    // Check file type and size
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Only JPG, PNG, WEBP, GIF allowed' }, { status: 400 })
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image must be under 10MB' }, { status: 400 })
    }

    // Convert to base64
    const bytes = await file.arrayBuffer()
    const base64 = Buffer.from(bytes).toString('base64')
    const dataUrl = `data:${file.type};base64,${base64}`

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 3000,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: dataUrl, detail: 'high' },
            },
            {
              type: 'text',
              text: `Extract ALL handwritten text from this image with high accuracy.
Instructions:
- Preserve the original structure (headings, bullet points, numbering)
- If text is in Hindi, preserve it in Hindi (Devanagari or Roman as written)
- Mark unclear words with [?]
- Return ONLY the extracted text, no commentary`,
            },
          ],
        },
      ],
    })

    const extractedText = response.choices[0]?.message?.content?.trim() || ''
    return NextResponse.json({ extractedText, filename: file.name })
  } catch (error: any) {
    console.error('OCR error:', error)
    return NextResponse.json({ error: error.message || 'OCR failed' }, { status: 500 })
  }
}
