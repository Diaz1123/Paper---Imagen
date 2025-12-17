import { GoogleGenAI, Type } from "@google/genai";

// Helper to ensure we have a fresh client with the correct key
const getClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeTextAndCreatePrompts = async (text: string, guide: string): Promise<string[]> => {
  const ai = getClient();
  
  // Truncate text to avoid token limits
  const truncatedText = text.slice(0, 30000);

  const systemInstruction = `
    You are an expert art director for "El Colegio de México".
    Analyze academic texts and user guidance to generate 2 distinct, descriptive image generation prompts.
    
    CRITICAL CONSTRAINTS:
    1. **NO VISIBLE FACES**: Absolutely no identifiable faces or facial features. 
    2. **DIVERSIFY VISUALS**: Do not over-rely on hands. Use a wide range of academic and cultural symbols: 
       - Architectural details (Mexican colonial, modern, or brutalist styles).
       - Objects: archaeological pieces, books, vintage typewriters, specific flora (agaves, cempasúchil), textiles (huipiles patterns).
       - Landscapes: valley of Mexico, rural areas, urban textures of Mexico City.
       - Metaphors: blurred movement, shadows, silhouettes, over-the-shoulder views.
    3. **MEXICAN CONTEXT**: Phenotypes, colors (terracotta, bougainvillea pink, deep indigo), and settings must feel authentic to Mexico.
    4. **GENDER EQUITY**: Symbolic representation should be balanced.
    5. **NO TEXT**: No letters or words in the images.
    
    Return a JSON object with an array of 2 strings under the key "prompts".
  `;

  const userPrompt = `
    ARTICLE TEXT: ${truncatedText}
    USER GUIDE COMMENTS: ${guide || "No specific guide provided."}
    
    Generate 2 prompts based on the above.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: userPrompt,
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

export const generateImage = async (prompt: string, referenceImageData?: { data: string, mimeType: string }): Promise<string | null> => {
  const ai = getClient();
  
  try {
    const parts: any[] = [{ text: prompt }];
    
    if (referenceImageData) {
      parts.push({
        inlineData: {
          data: referenceImageData.data,
          mimeType: referenceImageData.mimeType
        }
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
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
