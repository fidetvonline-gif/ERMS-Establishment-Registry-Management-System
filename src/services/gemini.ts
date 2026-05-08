import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function analyzeDocumentCompliance(content: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze the following institutional document metadata for governance compliance.
        Check for:
        1. Category alignment (Establishment vs Registry).
        2. Missing signatures or approvals (simulated).
        3. Potential classification errors.
        
        Document Metadata:
        ${content}
        
        Return a brief, professional assessment for the ERMS (Establishment & Registry Management System) dashboard.
      `,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Unable to perform automated compliance check at this time.";
  }
}
