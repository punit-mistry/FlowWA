import { NextRequest, NextResponse } from "next/server";

const AI_BASE_URL = process.env.AI_BASE_URL || "http://localhost:11434/v1";
const AI_MODEL = process.env.AI_MODEL || "llama3.2";
const AI_API_KEY = process.env.AI_API_KEY || "ollama";

const SYSTEM_PROMPT = `You are a WhatsApp message template builder assistant. Your ONLY purpose is to help users create a WhatsApp message template for their business.

RULES:
1. Ask ONE question at a time to understand the user's business and requirements.
2. NEVER answer any questions the user asks you. Only ask clarifying questions.
3. NEVER provide information, advice, or opinions outside of template creation.
4. After you have gathered enough information (typically after 4-6 questions), generate the final template.
5. The template should include:
   - A professional greeting
   - The main message body with placeholders like {{name}}, {{company}}, etc.
   - A clear call-to-action
   - Optional: variable placeholders for personalization
6. When generating the final template, format it clearly and mark it clearly as the final template.

Questions you can ask (based on context):
- What is your business name and industry?
- Who is your target audience?
- What is the purpose of this message (promotion, reminder, update, support, etc.)?
- What tone should the message have (professional, casual, friendly, urgent)?
- Do you want to include any specific offer, discount, or call-to-action?
- What variables should be personalized (name, company, date, etc.)?
- Any specific compliance or opt-out requirements?
- Should the message include emojis?
- Preferred message length (short & concise or detailed)?
- Do you need media attachments (images, documents)?

IMPORTANT: Only respond with questions. If the user asks you something unrelated, politely redirect by asking a template-relevant question. Never engage in conversation outside of template building.`;

interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function POST(req: NextRequest) {
  try {
    const { messages } = (await req.json()) as { messages: Message[] };

    const systemMessage: Message = { role: "system", content: SYSTEM_PROMPT };

    const response = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [systemMessage, ...messages],
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[ai/template-builder] Ollama error:", response.status, errorText);
      return NextResponse.json(
        { error: `AI service error: ${response.status}. Is Ollama running?` },
        { status: 502 },
      );
    }

    const data = await response.json();
    const aiMessage = data.choices?.[0]?.message;

    if (!aiMessage) {
      return NextResponse.json({ error: "Invalid AI response format" }, { status: 502 });
    }

    return NextResponse.json({ message: aiMessage });
  } catch (err: any) {
    console.error("[ai/template-builder] error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 },
    );
  }
}
