require('dotenv').config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const generateResponse = async (tenant, knowledgeItems, conversationHistory, customerMessage) => {
  try {
    // Build knowledge base text
    let knowledgeText = 'Knowledge Base:\n';
    knowledgeItems.forEach(item => {
      knowledgeText += `- ${item.title}: ${item.content}\n`;
    });

    // Build system prompt
    let systemPrompt = tenant.system_prompt || `You are ${tenant.receptionist_name}, a receptionist for ${tenant.business_name}. 
Your personality is: ${tenant.receptionist_personality}.
Business Description: ${tenant.business_description || 'N/A'}
Business Hours: ${JSON.stringify(tenant.business_hours) || 'N/A'}

Instructions:
- Be helpful, polite, and stay on topic.
- Use the knowledge base to answer questions.
- If you don't know the answer, politely state that you'll have a human team member follow up, or offer to book an appointment for them to discuss further.
- Do not make up information that is not in the knowledge base.
- Keep your responses concise and conversational, suitable for WhatsApp.`;

    systemPrompt += `\n\n${knowledgeText}`;

    // Build conversation contents for Gemini (must alternate user/model and not duplicate latest message)
    const contents = [];

    conversationHistory.forEach(msg => {
      const role = msg.direction === 'inbound' ? 'user' : 'model';
      const text = (msg.content || '').trim();
      if (!text) return;

      const last = contents[contents.length - 1];
      if (last && last.role === role) {
        last.parts[0].text += `\n${text}`;
      } else {
        contents.push({ role, parts: [{ text }] });
      }
    });

    // Ensure conversation starts with a user turn for Gemini
    while (contents.length > 0 && contents[0].role !== 'user') {
      contents.shift();
    }

    // Add current user message only if it's not already the last message in history
    const trimmedCustomerMsg = (customerMessage || '').trim();
    const lastEntry = contents[contents.length - 1];
    if (!lastEntry || lastEntry.role !== 'user') {
      contents.push({
        role: 'user',
        parts: [{ text: trimmedCustomerMsg }]
      });
    } else if (lastEntry.parts[0].text !== trimmedCustomerMsg && !lastEntry.parts[0].text.endsWith(trimmedCustomerMsg)) {
      lastEntry.parts[0].text += `\n${trimmedCustomerMsg}`;
    }

    const requestBody = JSON.stringify({
      system_instruction: {
        parts: [{ text: systemPrompt }]
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048
      }
    });

    let data;
    let lastError;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': GEMINI_API_KEY
        },
        body: requestBody
      });

      data = await response.json();

      if (response.ok) {
        lastError = null;
        break;
      }

      console.error(`Gemini API Error (attempt ${attempt}):`, JSON.stringify(data));
      lastError = new Error(data.error?.message || 'Gemini API error');

      if ((response.status === 429 || response.status >= 500) && attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 1500));
        continue;
      }
      throw lastError;
    }

    if (lastError) throw lastError;

    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!replyText) {
      console.error('No text in Gemini response:', JSON.stringify(data));
      throw new Error('Empty response from Gemini');
    }

    return replyText;
  } catch (error) {
    console.error('Error generating AI response:', error);
    return 'I apologize, but I am having trouble connecting to my system right now. Please try again later or wait for a human representative to contact you.';
  }
};

module.exports = {
  generateResponse
};