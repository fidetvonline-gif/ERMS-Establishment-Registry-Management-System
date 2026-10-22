import { GoogleGenAI } from "@google/genai";

let genAIInstance: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  const apiKey = 
    (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || 
    (import.meta as any).env?.VITE_GEMINI_API_KEY || 
    '';
    
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  
  if (!genAIInstance) {
    try {
      genAIInstance = new GoogleGenAI({ apiKey });
    } catch (e) {
      console.warn("Failed to initialize GoogleGenAI client:", e);
      return null;
    }
  }
  return genAIInstance;
}

export async function analyzeDocumentCompliance(content: string) {
  try {
    const ai = getGenAI();
    if (!ai) {
      return "Automated compliance check is currently inactive (GEMINI_API_KEY is not configured in environment variables).";
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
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

