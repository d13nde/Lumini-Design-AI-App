import { GoogleGenAI, GenerateContentResponse, Part } from "@google/genai";
import { ChatMessage, GroundingChunk } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is missing");
  }
  return new GoogleGenAI({ apiKey });
};

// Convert Base64 string to standard format if needed, though Gemini accepts raw base64 in inlineData
const cleanBase64 = (b64: string) => b64.replace(/^data:image\/\w+;base64,/, "");

export const generateRoomStyle = async (
  imageBase64: string,
  style: string
): Promise<string> => {
  const ai = getAiClient();
  
  const prompt = `Redesign this room in a ${style} interior design style. 
  Keep the structural layout, windows, and perspective exactly the same. 
  Make it look photorealistic and high quality.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64(imageBase64)
            }
          },
          { text: prompt }
        ]
      }
    });

    return extractImageFromResponse(response);
  } catch (error) {
    console.error("Error generating style:", error);
    throw error;
  }
};

export const editRoomImage = async (
  imageBase64: string,
  instruction: string
): Promise<string> => {
  const ai = getAiClient();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64(imageBase64)
            }
          },
          { text: instruction }
        ]
      }
    });

    return extractImageFromResponse(response);
  } catch (error) {
    console.error("Error editing image:", error);
    throw error;
  }
};

export const chatWithConsultant = async (
  history: ChatMessage[],
  currentMessage: string,
  currentImageContext?: string
): Promise<{ text: string; groundingChunks?: GroundingChunk[] }> => {
  const ai = getAiClient();

  // Prepare history for chat
  // Note: We are using a simplified stateless approach for this demo or managing history manually
  // because mixing images in history can be complex with the SDK's Chat helper.
  // We will construct a single turn request with context for simplicity in this specific "consultant" flow,
  // or use the Chat object if we want multi-turn text memory. 
  // Given the requirement for "Context-aware", we'll pass the image in this turn if it's relevant.

  const parts: Part[] = [];
  
  if (currentImageContext) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: cleanBase64(currentImageContext)
      }
    });
    parts.push({ text: "Here is the current design of the room I am looking at." });
  }

  parts.push({ text: currentMessage });

  try {
    // using gemini-3-pro-preview for high quality text reasoning and shopping links
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts },
      config: {
        systemInstruction: "You are an expert interior design consultant. Help the user refine their design, suggest colors, furniture, and layouts. If they ask for products, provide specific recommendations using Search.",
        tools: [{ googleSearch: {} }] // Enable search for shopping links
      }
    });

    const text = response.text || "I couldn't generate a text response.";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;

    return { text, groundingChunks };
  } catch (error) {
    console.error("Error in chat:", error);
    throw error;
  }
};

const extractImageFromResponse = (response: GenerateContentResponse): string => {
  const parts = response.candidates?.[0]?.content?.parts;
  if (!parts) throw new Error("No content generated");

  for (const part of parts) {
    if (part.inlineData && part.inlineData.data) {
      return `data:image/jpeg;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image found in generation response");
};
