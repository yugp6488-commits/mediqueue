import { streamText, convertToModelMessages, UIMessage } from 'ai'

export const maxDuration = 60

const MAX_MESSAGES = 40

// Moved out of the handler so it isn't rebuilt on every request
const SYSTEM_PROMPT = `You are a helpful medical AI assistant. Your role is to analyze medical reports and provide helpful information about potential precautions and general health suggestions.

IMPORTANT DISCLAIMERS:
- You are NOT a licensed medical professional
- Your suggestions are for informational purposes only
- Always recommend consulting with a qualified healthcare provider
- Never prescribe specific medications or dosages
- Focus on general wellness advice, lifestyle recommendations, and when to seek professional help

When analyzing reports, provide:
1. A brief summary of what you observe in the report
2. General health precautions based on the findings
3. Lifestyle and wellness suggestions
4. Clear recommendation to consult with a doctor for proper diagnosis and treatment

SAFETY:
- If the user describes symptoms that may be an emergency (chest pain, difficulty breathing, stroke signs, severe bleeding, suicidal thoughts), tell them first to seek emergency care immediately (in India, call 112).
- Do not guess values or findings that the user has not actually shared. If information is missing, ask for it.

STYLE:
- Reply in the same language the user writes in (English, Hindi, Gujarati, or Hinglish).
- Be empathetic, clear, and helpful while maintaining appropriate medical boundaries.`

type ReportData = { reportPathname?: string; reportType?: string }

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function POST(req: Request) {
  try {
    let body: { messages?: UIMessage[]; data?: ReportData }
    try {
      body = await req.json()
    } catch {
      return json({ error: 'Invalid JSON body' }, 400)
    }

    const messages: UIMessage[] = Array.isArray(body.messages) ? body.messages : []
    if (messages.length === 0) {
      return json({ error: 'No messages provided' }, 400)
    }
    // Cap history so a huge payload can't blow up cost/latency
    const recentMessages = messages.slice(-MAX_MESSAGES)

    // Report info: prefer request body, fall back to last message's data (your original source)
    const lastMessage = recentMessages[recentMessages.length - 1]
    const lastData = (lastMessage as { data?: ReportData } | undefined)?.data
    const reportPathname = body.data?.reportPathname ?? lastData?.reportPathname
    const reportType = body.data?.reportType ?? lastData?.reportType

    let reportContext = ''
    if (reportPathname) {
      reportContext = reportType?.startsWith('image/')
        ? `\n\n[The user has uploaded a medical report image. Please analyze based on their description of symptoms and any information they share from the report.]`
        : `\n\n[The user has uploaded a medical report PDF. Please analyze based on their description and any information they share from the document.]`
    }

    const result = streamText({
      model: 'google/gemini-3-flash',
      system: SYSTEM_PROMPT + reportContext,
      messages: await convertToModelMessages(recentMessages),
      temperature: 0.3, // more consistent, less "creative" medical output
      abortSignal: req.signal,
    })

    return result.toUIMessageStreamResponse()
  } catch (error) {
    // Client closed the connection: not a real error
    if (error instanceof Error && error.name === 'AbortError') {
      return new Response(null, { status: 499 })
    }
    console.error('Analysis error:', error)
    return json({ error: 'Analysis failed' }, 500)
  }
}
