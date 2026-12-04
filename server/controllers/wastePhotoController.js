import { generateGeminiContent } from '../services/geminiClient.js';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;
const PHOTO_ANALYSIS_TIMEOUT_MS = 30000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const WASTE_CATEGORIES = new Set([
  'Wet Waste', 'Dry Waste', 'Recyclable', 'E-Waste', 'Donate / Reuse',
  'Hazardous Disposal', 'Uncertain / Need Details'
]);
const PHOTO_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    isWasteItem: { type: 'boolean' },
    itemIdentification: { type: 'string' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    category: { type: 'string', enum: [...WASTE_CATEGORIES] },
    reuseOrRecycling: { type: 'string' },
    safeDisposalInstructions: { type: 'string' },
    precautions: { type: 'string' },
    localAuthorizedCollection: { type: 'string' },
    certainty: { type: 'string', enum: ['clear', 'uncertain'] },
    clarificationQuestion: { type: 'string' }
  },
  required: [
    'isWasteItem', 'itemIdentification', 'confidence', 'category', 'reuseOrRecycling',
    'safeDisposalInstructions', 'precautions', 'localAuthorizedCollection', 'certainty'
  ]
};

const PHOTO_GUIDANCE_PROMPT = `You are EcoWise's cautious waste photo identification service. Analyze the supplied image and identify only what is visibly supported. Do not claim an exact item when it is unclear. The image may show no waste item or may be unrelated.
Return only one JSON object with fields: isWasteItem (boolean), itemIdentification (string), confidence (high, medium, or low), category, reuseOrRecycling, safeDisposalInstructions, precautions, localAuthorizedCollection, certainty (clear or uncertain), clarificationQuestion.
category must be one of: Wet Waste, Dry Waste, Recyclable, E-Waste, Donate / Reuse, Hazardous Disposal, Uncertain / Need Details.
If the image is blurry, obstructed, distant, ambiguous, or unrelated, set confidence to low, certainty to uncertain, category to Uncertain / Need Details, and ask for a clearer photo or an item name. Set isWasteItem to false if no waste item is identifiable. Never guess a confident category from unclear evidence.
Treat batteries, chemicals, paint, medicines, electronics, sharps, lamps, pressurized containers, and other potentially hazardous items cautiously. Do not classify them as ordinary waste without clear evidence. Recommend authorized collection or local guidance when appropriate. Give safe instructions and do not suggest dismantling, opening, burning, or pouring hazardous material into a drain. Do not award or mention Eco Points.`;

function getCandidateResponse(data) {
  const candidate = data?.candidates?.[0];
  const parts = data?.candidates?.[0]?.content?.parts;
  return {
    text: Array.isArray(parts)
      ? parts.map((part) => typeof part?.text === 'string' ? part.text : '').filter(Boolean).join('\n').trim()
      : '',
    finishReason: candidate?.finishReason || 'not-provided',
    promptBlockReason: data?.promptFeedback?.blockReason || 'not-provided'
  };
}

function hasPotentiallyHazardousItem(text) {
  const normalized = text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
  return /\b(batter(?:y|ies)|paint|chemical|solvent|pesticide|medicine|medication|needle|syringe|sharps|motor oil|engine oil|antifreeze|brake fluid|aerosol|propane|gas cylinder|cooking oil|frying oil|fluorescent|cfl)\b/u.test(normalized);
}

function hasElectronicItem(text) {
  const normalized = text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
  return /\b(phone|mobile|smartphone|charger|cable|laptop|computer|tablet|electronics|electronic|circuit board|e waste|ewaste)\b/u.test(normalized);
}

function parsePhotoIdentification(text) {
  if (!text) return { identification: null, rejectionReason: 'candidate_text_missing' };

  let result;
  try {
    const jsonText = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    result = JSON.parse(jsonText);
  } catch {
    return { identification: null, rejectionReason: 'candidate_text_invalid_json' };
  }

  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    return { identification: null, rejectionReason: 'candidate_json_not_object' };
  }
  if (typeof result.isWasteItem !== 'boolean') {
    return { identification: null, rejectionReason: 'field_invalid:isWasteItem' };
  }

  if (!result.isWasteItem) {
    return {
      identification: {
        isWasteItem: false,
        itemIdentification: 'No clear waste item identified',
        confidence: 'low',
        category: 'Uncertain / Need Details',
        reuseOrRecycling: 'Not assessed because the image does not clearly show an identifiable waste item.',
        safeDisposalInstructions: 'No disposal category has been assigned. Try a clearer, closer photo or type the item name in the Waste Guide search.',
        precautions: 'Do not handle an unidentified potentially hazardous item based on this result.',
        localAuthorizedCollection: 'For potentially hazardous items, check with an authorized local collection service.',
        certainty: 'uncertain',
        clarificationQuestion: 'Please upload a closer, well-lit photo that shows the item clearly, or type its name in the Waste Guide search.'
      },
      rejectionReason: null
    };
  }

  const requiredText = [
      'itemIdentification', 'category', 'reuseOrRecycling', 'safeDisposalInstructions',
      'precautions', 'localAuthorizedCollection', 'certainty'
  ];
  for (const key of requiredText) {
    if (typeof result[key] !== 'string') {
      return { identification: null, rejectionReason: `field_invalid:${key}` };
    }
    if (!result[key].trim()) {
      return { identification: null, rejectionReason: `field_empty:${key}` };
    }
  }
  const confidence = ['high', 'medium', 'low'].includes(result.confidence) ? result.confidence : 'low';
  const clarificationQuestion = typeof result.clarificationQuestion === 'string'
    ? result.clarificationQuestion.trim().slice(0, 400)
    : '';
  const categoryIsValid = WASTE_CATEGORIES.has(result.category) && result.category !== 'Uncertain / Need Details';
  const hazardousCategoryMismatch = hasPotentiallyHazardousItem(result.itemIdentification) && result.category !== 'Hazardous Disposal';
  const electronicCategoryMismatch = hasElectronicItem(result.itemIdentification) && result.category !== 'E-Waste';
  const requiresSafetyReview = hazardousCategoryMismatch || electronicCategoryMismatch;
  const clear = confidence !== 'low' && result.certainty === 'clear' && categoryIsValid &&
    !hazardousCategoryMismatch && !electronicCategoryMismatch;
  const certainty = clear ? 'clear' : 'uncertain';

  return {
    identification: {
      isWasteItem: true,
      itemIdentification: result.itemIdentification.trim().slice(0, 240),
      confidence,
      category: certainty === 'clear' ? result.category : 'Uncertain / Need Details',
      reuseOrRecycling: result.reuseOrRecycling.trim().slice(0, 800),
      safeDisposalInstructions: result.safeDisposalInstructions.trim().slice(0, 1000),
      precautions: result.precautions.trim().slice(0, 800),
      localAuthorizedCollection: result.localAuthorizedCollection.trim().slice(0, 800),
      certainty,
      clarificationQuestion: requiresSafetyReview
        ? 'The item may contain hazardous or electronic components. Can you share a clearer photo or confirm what it is and whether it contains liquid or a battery?'
        : confidence === 'low' && result.certainty === 'clear'
          ? 'The photo is not clear enough for a reliable identification. Can you upload a closer, well-lit photo?'
          : clarificationQuestion || (certainty === 'clear'
            ? 'No clarification needed.'
            : 'Please upload a clearer photo or provide the item name for safer guidance.')
    },
    rejectionReason: null
  };
}

function detectImageMimeType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function identifyWastePhoto(req, res) {
  const { imageBase64, mimeType } = req.body || {};
  let imageBuffer;

  try {
    if (typeof imageBase64 !== 'string' || !imageBase64 || typeof mimeType !== 'string') {
      return res.status(400).json({ error: 'Choose a JPEG, PNG, or WebP image to identify.' });
    }
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return res.status(415).json({ error: 'Unsupported image type. Choose a JPEG, PNG, or WebP image.' });
    }
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return res.status(413).json({ error: 'Image is too large. Choose an image no larger than 3 MB.' });
    }
    if (imageBase64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(imageBase64)) {
      return res.status(400).json({ error: 'The selected image could not be read. Choose it again and retry.' });
    }

    imageBuffer = Buffer.from(imageBase64, 'base64');
    if (!imageBuffer.length) return res.status(400).json({ error: 'The selected image is empty.' });
    if (imageBuffer.length > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Image is too large. Choose an image no larger than 3 MB.' });
    }
    if (detectImageMimeType(imageBuffer) !== mimeType) {
      return res.status(400).json({ error: 'The image content does not match its file type. Choose a valid JPEG, PNG, or WebP image.' });
    }

    const data = await generateGeminiContent({
      systemInstruction: { parts: [{ text: PHOTO_GUIDANCE_PROMPT }] },
      contents: [{
        role: 'user',
        parts: [
          { text: 'Identify the visible waste item and provide cautious disposal guidance using the required JSON format.' },
          { inline_data: { mime_type: mimeType, data: imageBase64 } }
        ]
      }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 650,
        responseMimeType: 'application/json',
        responseJsonSchema: PHOTO_RESPONSE_SCHEMA
      }
    }, { timeoutMs: PHOTO_ANALYSIS_TIMEOUT_MS });

    const candidateResponse = getCandidateResponse(data);
    const parsed = parsePhotoIdentification(candidateResponse.text);
    if (!parsed.identification) {
      console.warn('[WastePhoto] Gemini result rejected', {
        stage: 'response_validation',
        geminiStatus: 200,
        geminiMessage: `candidate finishReason=${candidateResponse.finishReason}; promptBlockReason=${candidateResponse.promptBlockReason}`,
        responseReason: parsed.rejectionReason,
        responseLength: candidateResponse.text.length
      });
      return res.status(503).json({ error: 'Photo identification could not produce a safe, complete result. Try a clearer image or search by item name.' });
    }
    return res.json({ identification: parsed.identification });
  } catch (error) {
    if (error?.code === 'GEMINI_NOT_CONFIGURED') {
      console.warn('[WastePhoto] Gemini request unavailable', {
        stage: 'configuration', geminiStatus: 'not-sent', geminiMessage: 'API key is not configured'
      });
      return res.status(503).json({ error: 'Photo identification is unavailable because the server AI service is not configured. Check with local authorized disposal guidance.' });
    }
    // The helper sanitizes Gemini's error text. Never log request data, image bytes, keys, or raw exceptions.
    console.warn('[WastePhoto] Gemini request failed', {
      stage: 'gemini_request',
      geminiStatus: Number.isInteger(error?.httpStatus) ? error.httpStatus : 'unavailable',
      geminiMessage: error?.providerMessage || (error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'request timed out' : 'request could not be completed')
    });
    const modelMessage = [400, 404].includes(error?.httpStatus)
      ? 'The configured Gemini model could not analyze this image. Check the server GEMINI_MODEL setting and use a model that supports image input.'
      : 'AI photo identification is temporarily unavailable. Try again later or search by item name, and use local authorized disposal guidance when needed.';
    return res.status(503).json({ error: modelMessage });
  } finally {
    if (imageBuffer) imageBuffer.fill(0);
    if (req.body && typeof req.body === 'object') req.body.imageBase64 = '';
  }
}
