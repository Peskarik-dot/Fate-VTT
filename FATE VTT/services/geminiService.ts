
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getGMAssistance = async (prompt: string, context: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: `You are an AI assistant for a FATE RPG Game Master. 
        Current context of the table: ${context}. 
        Keep responses concise, flavored for tabletop roleplaying, and helpful regarding FATE rules (Aspects, Skills, Stunts, Stress).`,
      },
    });
    return response.text || "Sorry, I couldn't process that.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The spirits of the loom are silent. (AI Error)";
  }
};
