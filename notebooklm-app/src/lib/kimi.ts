import OpenAI from 'openai'

let openRouterClient: OpenAI | null = null

export function getKimi(): OpenAI {
  if (!openRouterClient) {
    openRouterClient = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY!,
      baseURL: 'https://openrouter.ai/api/v1',
    })
  }
  return openRouterClient
}
