import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeVoiceDistress(audioBase64: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            mimeType: "audio/wav",
            data: audioBase64
          }
        },
        {
          text: "Analyze this audio clip from an e-hailing driver's cabin. Detect distress keywords (e.g., 'help', 'stop', 'no', 'police') or aggressive patterns. Return JSON: { distressDetected: boolean, confidence: number, reason: string, suggestedAction: string }"
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });
    
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Voice analysis failed:", error);
    return { distressDetected: false };
  }
}

export async function analyzeTripSafety(telemetry: any) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this e-hailing trip telemetry for safety incidents. 
      Telemetry: ${JSON.stringify(telemetry)}
      Return a JSON object with:
      - incidentDetected (boolean)
      - severity (low, medium, high)
      - message (string)
      - recommendations (array of strings)`,
      config: {
        responseMimeType: "application/json"
      }
    });
    
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Safety analysis failed:", error);
    return { incidentDetected: false, message: "Safety monitoring active" };
  }
}
