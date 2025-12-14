import { GoogleGenAI, Type } from "@google/genai";

// Helper to ensure we have a fresh client with the correct key
const getClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeTextAndCreatePrompts = async (text: string): Promise<string[]> => {
  const ai = getClient();
  
  // Truncate text to avoid token limits (approx 20k chars is plenty for context)
  const truncatedText = text.slice(0, 30000);

  const systemInstruction = `
    You are an expert art director for "El Colegio de México", a prestigious academic institution in Latin America.
    Your task is to analyze academic texts and generate 2 distinct, highly descriptive image generation prompts.
    
    The images should:
    - Be illustrative thumbnails for a journal article.
    - Be professional, intellectual, and aesthetically pleasing (high contrast, academic palette, e.g., earth tones, deep blues, slate).
    - Reflect a clear Latin American perspective in settings, demographics, and cultural markers.
    - Strictly adhere to gender equity (balanced representation, non-stereotypical roles).
    - Avoid text in the image.
    
    Return a JSON object with an array of 2 strings under the key "prompts".
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Analyze the following text and generate 2 distinct image prompts adhering to the system instructions.\n\nText excerpt:\n${truncatedText}`,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          prompts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Two distinct image generation prompts"
          }
        },
        required: ["prompts"]
      }
    }
  });

  if (response.text) {
    try {
      const data = JSON.parse(response.text);
      return data.prompts || [];
    } catch (e) {
      console.error("Failed to parse prompt JSON", e);
      return [];
    }
  }
  return [];
};

export const generateImage = async (prompt: string): Promise<string | null> => {
  const ai = getClient();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error) {
    console.error("Image generation failed", error);
    throw error;
  }
  
  return null;
};