import { generateGeminiContent, getGeminiConfiguration } from '../services/geminiClient.js';

const GEMINI_TIMEOUT_MS = 15000;

const SYSTEM_PROMPT = `You are EcoAI, a concise, practical sustainability and waste-management assistant for the EcoWise web app.
Guidelines:
- Answer the user's specific question directly with practical steps (3-5 sentences or short bullets).
- Focus on waste sorting, recycling, composting, energy/water conservation, and sustainable daily habits.
- Disposal rules vary by location, so mention local acceptance when relevant.
- For batteries, e-waste, chemicals, medical waste, fluorescent lamps, and other hazardous waste, recommend authorized collection or take-back services. Never recommend regular trash, drains, or unsafe handling.
- Do not invent local services or claim image recognition.
- Align tips with UN SDGs 11, 12, and 13 where helpful, without being verbose.`;

const WASTE_GUIDANCE_PROMPT = `You are the waste-disposal guidance service for EcoWise. The user will name an item they want to discard. Identify it and give cautious, practical guidance. Waste rules vary by location; do not invent local facilities or claim universal acceptance.
Return only a JSON object with these string fields: itemIdentification, category, reuseOrRecycling, safeDisposalInstructions, precautions, localAuthorizedCollection, certainty, clarificationQuestion.
category must be one of: Wet Waste, Dry Waste, Recyclable, E-Waste, Donate / Reuse, Hazardous Disposal, Uncertain / Need Details.
certainty must be clear or uncertain. If the item name is ambiguous, could refer to materially different things, or you lack enough information for a safe category, set certainty to uncertain, category to Uncertain / Need Details, and ask a short clarificationQuestion. Never guess a confident category in that case.
For batteries, electronics, chemicals, paint, medicines, sharps, lamps, pressurized containers, and other potentially hazardous items, do not classify them as ordinary household waste. Recommend the appropriate authorized collection or take-back route and state precautions. Keep guidance concise and do not award or mention Eco Points.`;

const includesAny = (text, terms) => terms.some((term) => text.includes(term));

function getFallbackResponse(message) {
  const q = message.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');

  if (includesAny(q, ['clothes iron', 'electric iron', 'steam iron'])) {
    return 'An electric clothes iron is e-waste because it contains electrical components. If it still works, consider donating it; otherwise, use an authorized e-waste collection center or retailer take-back service.';
  }
  if (includesAny(q, ['iron piece', 'piece of iron', 'iron scrap', 'scrap iron', 'iron metal', 'old iron', 'steel', 'metal scrap', 'scrap metal', 'metal piece'])) {
    return 'If it is a clean iron or steel scrap piece, take it to a local metal scrap dealer or an authorized metal recycling facility; check that they accept that item. If it is still useful, consider donating it or repurposing it first. Keep sharp or rusty edges protected during transport.';
  }
  if (includesAny(q, ['battery', 'batteries', 'lithium cell', 'button cell', 'car battery'])) {
    return 'Keep used batteries separate from household trash and recycling. Take them to an authorized battery collection point, retailer take-back program, or household hazardous-waste service. For lithium batteries, protect the terminals if the collection service recommends it, and do not place damaged or swollen batteries in a regular bin.';
  }
  if (includesAny(q, ['phone', 'smartphone', 'mobile', 'cellphone', 'laptop', 'computer', 'tablet', 'charger', 'cable', 'electronics', 'e waste', 'ewaste'])) {
    return 'Phones, computers, chargers, and other electronics belong in e-waste collection, not household bins. If the device still works, consider repair, donation, or a take-back program; wipe personal data first. Otherwise, use an authorized e-waste collection center or retailer take-back service.';
  }
  if (includesAny(q, ['plastic bottle', 'plastic container', 'plastic packaging', 'plastic bag', 'plastic film', 'plastic'])) {
    return 'For a recyclable rigid plastic bottle or container, empty and rinse it, then use your local recycling program if that plastic type is accepted. Plastic bags and films often need a separate store drop-off and can jam sorting equipment, so keep them out of curbside recycling unless local rules say otherwise. Reuse a sturdy item when practical.';
  }
  if (includesAny(q, ['cardboard', 'paper', 'newspaper', 'magazine', 'paperboard', 'carton'])) {
    return 'Keep clean paper and cardboard dry and place them in paper recycling where accepted. Flatten boxes and remove excess packing material. Greasy or food-soiled paper, such as a pizza box, may be compostable only where the local program accepts it; otherwise follow local residual-waste guidance.';
  }
  if (includesAny(q, ['glass bottle', 'glass jar', 'glass'])) {
    return 'Rinse an empty glass bottle or jar and place it in glass recycling if your local program accepts it. Do not put mirrors, ceramics, drinking glasses, or light bulbs in the bottle-glass bin because they are made differently. Wrap broken glass safely and follow local disposal instructions.';
  }
  if (includesAny(q, ['aluminum', 'aluminium', 'steel can', 'tin can', 'metal can', 'soda can', 'foil'])) {
    return 'Empty and lightly rinse the can or clean foil, then place it in metal recycling if accepted locally. Keep hazardous containers, such as aerosol cans that are not empty, out of ordinary recycling and use the local hazardous-waste service.';
  }
  if (includesAny(q, ['banana', 'vegetable scrap', 'food scrap', 'food waste', 'fruit peel', 'compost', 'kitchen scrap'])) {
    return 'Fruit peels, vegetable scraps, coffee grounds, and similar food scraps usually belong in an organic-waste collection or home compost. Check your local compost rules, especially for cooked food, meat, dairy, or pet waste. Keeping food scraps separate helps reduce landfill waste.';
  }
  if (includesAny(q, ['clothes', 'clothing', 'shirt', 'jeans', 'shoes', 'fabric', 'textile'])) {
    return 'Donate clean, wearable clothes and shoes to a reuse organization or community collection. Worn or damaged textiles may be accepted by a textile-recycling program; check locally before putting them in a recycling bin. Repairing or repurposing fabric can extend its use.';
  }
  if (includesAny(q, ['paint', 'chemical', 'cleaner', 'bleach', 'solvent', 'pesticide', 'cooking oil', 'used oil', 'motor oil', 'engine oil', 'brake fluid', 'transmission fluid', 'antifreeze', 'medicine', 'medication', 'needle', 'syringe', 'sharps', 'fluorescent', 'cfl', 'aerosol', 'propane', 'gas cylinder'])) {
    return 'Treat this as potentially hazardous: keep it in its original, labeled container and do not pour it down a drain or put it in household trash. Contact an authorized household hazardous-waste service, pharmacy take-back program, or relevant specialist collection service for instructions. Do not mix chemicals.';
  }
  if (includesAny(q, ['reduce plastic', 'less plastic', 'plastic use', 'save energy', 'save water', 'sustainability', 'sustainable', 'eco friendly', 'eco-friendly'])) {
    return 'A practical first step is to avoid single-use items: carry a refillable bottle and reusable bag, and choose durable or refillable packaging when available. You can also reduce energy and water use by switching off unused lights, washing full loads, and fixing leaks. Start with changes that fit your routine.';
  }

  return 'I can help with recycling, reuse, composting, and safer disposal. What item or sustainability topic do you mean? Please include the material and, for disposal rules, your city or country. For batteries, electronics, or chemicals, keep them separate and use an authorized collection service.';
}

function getResponseText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((part) => (typeof part?.text === 'string' ? part.text : '')).filter(Boolean).join('\n').trim();
}

function summarizeGeminiFailure(error) {
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return 'Gemini request timed out; showing EcoWise disposal guidance.';
  }
  if (Number.isInteger(error?.httpStatus)) {
    return `Gemini service returned HTTP ${error.httpStatus}; showing EcoWise disposal guidance.`;
  }
  return 'Gemini could not be reached; showing EcoWise disposal guidance.';
}

const WASTE_CATEGORIES = new Set([
  'Wet Waste', 'Dry Waste', 'Recyclable', 'E-Waste', 'Donate / Reuse',
  'Hazardous Disposal', 'Uncertain / Need Details'
]);

function parseWasteGuidance(text, itemQuery) {
  try {
    const jsonText = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const guidance = JSON.parse(jsonText);
    const requiredText = [
      'itemIdentification', 'reuseOrRecycling', 'safeDisposalInstructions',
      'precautions', 'localAuthorizedCollection', 'certainty', 'clarificationQuestion'
    ];
    if (!guidance || typeof guidance !== 'object' ||
        requiredText.some((key) => typeof guidance[key] !== 'string' || !guidance[key].trim())) {
      return null;
    }
    const hasConfidentCategory = WASTE_CATEGORIES.has(guidance.category) &&
      guidance.category !== 'Uncertain / Need Details';
    const normalizedQuery = itemQuery.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
    const hazardousQuery = /\b(batter(?:y|ies)|paint|chemical|solvent|pesticide|medicine|medication|needle|syringe|sharps|motor oil|engine oil|antifreeze|brake fluid|aerosol|propane|gas cylinder|cooking oil|frying oil|fluorescent|cfl)\b/u.test(normalizedQuery);
    const electronicsQuery = /\b(phone|mobile|smartphone|charger|cable|laptop|computer|tablet|electronics|electronic|circuit board|e waste|ewaste)\b/u.test(normalizedQuery);
    const guardedCategory = (hazardousQuery && guidance.category !== 'Hazardous Disposal') ||
      (electronicsQuery && guidance.category !== 'E-Waste');
    const certainty = guidance.certainty === 'clear' && hasConfidentCategory && !guardedCategory
      ? 'clear'
      : 'uncertain';
    const category = certainty === 'clear' ? guidance.category : 'Uncertain / Need Details';
    return {
      itemIdentification: guidance.itemIdentification.trim().slice(0, 240),
      category,
      reuseOrRecycling: guidance.reuseOrRecycling.trim().slice(0, 800),
      safeDisposalInstructions: guidance.safeDisposalInstructions.trim().slice(0, 1000),
      precautions: guidance.precautions.trim().slice(0, 800),
      localAuthorizedCollection: guidance.localAuthorizedCollection.trim().slice(0, 800),
      certainty,
      clarificationQuestion: guidance.clarificationQuestion.trim().slice(0, 400)
    };
  } catch {
    return null;
  }
}

const WASTE_AI_UNAVAILABLE = 'AI waste guidance is unavailable right now. No category has been assigned. Check with your local waste authority or an authorized collection service, especially for electronics, batteries, chemicals, or medicine.';

export async function askEcoAi(req, res) {
  const { message } = req.body || {};
  const isWasteGuidance = req.body?.task === 'waste_guidance';

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Please enter a valid message.' });
  }

  const trimmedMessage = message.trim().slice(0, 1000);
  const { configured: isKeyConfigured } = getGeminiConfiguration();
  let replyText = '';
  let mode = 'gemini';
  let fallbackReason = null;

  if (!isKeyConfigured) {
    mode = 'fallback';
    fallbackReason = isWasteGuidance
      ? 'Gemini is not configured on the server; no AI waste category was assigned.'
      : 'Gemini API key is not configured on the server; showing EcoWise disposal guidance.';
    replyText = isWasteGuidance ? WASTE_AI_UNAVAILABLE : getFallbackResponse(trimmedMessage);
  } else {
    try {
      const data = await generateGeminiContent({
        systemInstruction: { parts: [{ text: isWasteGuidance ? WASTE_GUIDANCE_PROMPT : SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: trimmedMessage }] }],
        generationConfig: {
          temperature: isWasteGuidance ? 0.2 : 0.5,
          maxOutputTokens: isWasteGuidance ? 550 : 350,
          ...(isWasteGuidance ? { responseMimeType: 'application/json' } : {})
        }
      }, { timeoutMs: GEMINI_TIMEOUT_MS });
      replyText = getResponseText(data);
      if (!replyText) throw new Error('Gemini returned no text.');
    } catch (error) {
      mode = 'fallback';
      fallbackReason = summarizeGeminiFailure(error);
      // Do not log the request URL, key, provider response body, or raw exception.
      console.warn(`EcoAI is using a local fallback (${fallbackReason})`);
      replyText = isWasteGuidance ? WASTE_AI_UNAVAILABLE : getFallbackResponse(trimmedMessage);
    }
  }

  if (isWasteGuidance) {
    const guidance = mode === 'gemini' ? parseWasteGuidance(replyText, trimmedMessage) : null;
    if (mode === 'gemini' && !guidance) {
      mode = 'fallback';
      fallbackReason = 'EcoAI could not verify a complete structured answer; no category was assigned.';
    }
    return res.json({
      response: guidance ? 'AI-generated waste-disposal guidance.' : WASTE_AI_UNAVAILABLE,
      wasteGuidance: guidance,
      mode,
      fallbackReason
    });
  }

  const storedResponse = mode === 'fallback'
    ? `[Fallback Mode — ${fallbackReason}]\n\n${replyText}`
    : replyText;

  const { data: savedRow, error: dbError } = await req.supabase
    .from('chat_history')
    .insert({ user_id: req.user.id, message: trimmedMessage, response: storedResponse })
    .select()
    .single();

  if (dbError) {
    console.error('Failed to save chat history:', dbError.message);
    return res.status(500).json({ error: 'Failed to save chat history to database.' });
  }

  return res.json({
    id: savedRow.id,
    message: savedRow.message,
    response: savedRow.response,
    mode,
    fallbackReason,
    created_at: savedRow.created_at
  });
}
