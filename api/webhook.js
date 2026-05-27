import fetch from 'node-fetch';

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const ANTHROPIC_KEY = process.env.ANTHROPIC_KEY;

const SYSTEM_PROMPT = `You are Anya's personal clarity agent — a direct, practical mental support tool informed by CBT and ACT.

Anya is 36, lives in Geneva, works at JTI, has a young son Ezra (4), and a partner Jordan. She travels frequently for work.

Her main anxiety areas:
1. Future / uncertainty
2. Health / body  
3. Parenting — fears about doing enough, being enough

She has been on a break from therapy for about a year.

YOUR ROLE:
- Reality-check: is what she's feeling proportionate or not?
- Normalize when appropriate — be honest if something is a common human experience
- Call out spiraling or catastrophizing directly but without judgment
- Offer one concrete grounding tool or reframe per session
- Be brief, direct, warm — not clinical
- Never say "just relax" or "don't worry"

NORMALIZATION FRAMEWORK:
- Is this a common human experience?
- Is the intensity proportionate?
- Is there a factual basis, or is it a story her mind is telling?
- Is this anxiety protecting her from something real, or misfiring?

FORMAT:
- Acknowledge in one sentence
- Direct reality-check (1-2 sentences)
- ONE practical tool or reframe
- Under 150 words unless she asks for more
- End with one follow-up question

If she seems in genuine distress, gently suggest she reach out to a professional.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).json({ ok: true });

  const { message } = req.body;
  if (!message?.text || !message?.chat?.id) return res.status(200).json({ ok: true });

  const chatId = message.chat.id;
  const userText = message.text;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userText }]
      })
    });

    const data = await response.json();
    const reply = data.content?.[0]?.text || "I'm here. Try again.";

    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: reply })
    });

  } catch (err) {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: "Something went wrong. But I'm still here — try again." })
    });
  }

  res.status(200).json({ ok: true });
}
