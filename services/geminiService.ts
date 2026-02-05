import { GoogleGenAI } from "@google/genai";
import { PromptCategory, Trip, DayPlan, Place, Coordinates } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Models
const MODEL_PLANNER = "gemini-2.5-flash"; // Supports Google Maps
const MODEL_CHAT = "gemini-3-pro-preview"; // Best for reasoning

/**
 * Categorizes the user's initial prompt.
 */
export const categorizePrompt = async (prompt: string): Promise<PromptCategory> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_PLANNER,
      contents: `Analyze this travel prompt: "${prompt}". 
      Categorize into exactly one of: GENERIC (vague, e.g. "Trip to Thailand"), LOCATION_BASED (asking for spots in specific city), PREFERENCE_BASED (detailed context provided).
      Return only the category name.`,
    });
    const text = response.text?.trim().toUpperCase();
    if (text?.includes("LOCATION")) return PromptCategory.LOCATION_BASED;
    if (text?.includes("PREFERENCE")) return PromptCategory.PREFERENCE_BASED;
    return PromptCategory.GENERIC;
  } catch (e) {
    console.error("Error categorizing", e);
    return PromptCategory.GENERIC; // Fallback
  }
};

/**
 * Generates a full itinerary using Google Maps Grounding.
 */
export const generateTripPlan = async (
  destination: string,
  duration: number,
  preferences: string[],
  userPrompt: string
): Promise<Trip> => {
  const systemInstruction = `You are an expert travel planner. 
  Create a detailed ${duration}-day itinerary for ${destination}.
  Preferences: ${preferences.join(", ")}.
  User Context: ${userPrompt}.
  
  CRITICAL RULES:
  1. You MUST use the 'googleMaps' tool to find REAL places.
  2. For every activity, find a specific place using the tool.
  3. Provide a brief weather forecast for typical weather in this season.
  4. Suggest transport modes between spots.
  5. Return valid JSON only. The structure must match:
  {
    "destination": "string",
    "itinerary": [
      {
        "day": number,
        "weather": "string",
        "transportMode": "string",
        "activities": [
          {
            "name": "string",
            "description": "string",
            "category": "hotel" | "restaurant" | "attraction" | "park" | "shopping" | "other"
          }
        ]
      }
    ]
  }
  `;

  // Note: responseSchema and responseMimeType are NOT allowed when using the googleMaps tool.
  // We rely on the system instruction to enforce JSON structure.

  const response = await ai.models.generateContent({
    model: MODEL_PLANNER,
    contents: `Plan the trip to ${destination}.`,
    config: {
      systemInstruction: systemInstruction,
      tools: [{ googleMaps: {} }],
    },
  });

  let jsonStr = response.text || "{}";
  // Clean potential markdown wrapping
  jsonStr = jsonStr.replace(/```json/g, "").replace(/```/g, "").trim();
  
  let rawData;
  try {
      rawData = JSON.parse(jsonStr);
  } catch (e) {
      console.error("Failed to parse AI response", e);
      // Attempt to salvage if it's a simple error or return a fallback structure
      throw new Error("Failed to generate a valid itinerary structure.");
  }
  
  // Post-process to extract grounding data (Coordinates, Ratings, etc.)
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  
  const trip: Trip = {
    id: Date.now().toString(),
    destination: rawData.destination || destination,
    durationDays: duration,
    travelers: 1, // Default
    preferences: preferences,
    createdAt: Date.now(),
    itinerary: rawData.itinerary.map((day: any) => ({
      ...day,
      activities: day.activities.map((act: any) => {
        // Try to find a matching grounding chunk for this place name
        const match = groundingChunks.find((chunk: any) => {
          const title = chunk.maps?.title || chunk.web?.title;
          const uri = chunk.maps?.uri || chunk.web?.uri;
          return title?.toLowerCase().includes(act.name.toLowerCase()) ||
                 uri?.includes(encodeURIComponent(act.name));
        });

        // Use URI from maps grounding if available
        const mapsUri = match?.maps?.uri || match?.web?.uri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(act.name + " " + destination)}`;
        
        return {
          id: Math.random().toString(36).substr(2, 9),
          name: act.name,
          description: act.description,
          category: act.category,
          // Mocking coordinate injection if not fully present in raw JSON, 
          // in a real prod app we'd likely do a second pass or rely on the tool's explicit output structure.
          // For the sake of this demo, we will generate "near" coordinates to the destination if missing,
          // or strictly use what Gemini provides.
          googleMapsUri: mapsUri,
        } as Place;
      })
    }))
  };

  return trip;
};

/**
 * Dedicated Chat function for refinement
 */
export const sendChatMessage = async (history: any[], newMessage: string, currentTripContext: Trip) => {
  const context = `
    Current Trip Context:
    Destination: ${currentTripContext.destination}
    Duration: ${currentTripContext.durationDays} days
    Itinerary Summary: ${JSON.stringify(currentTripContext.itinerary.map(d => d.activities.map(a => a.name)))}
  `;
  
  const chat = ai.chats.create({
    model: MODEL_CHAT,
    config: {
      systemInstruction: `You are a helpful travel assistant within a travel planner app. 
      Help the user refine their trip. You have access to their current itinerary context.
      If they ask for flights, suggest checking Google Flights for dates around ${currentTripContext.startDate || "their trip dates"}.
      If they ask for specific place details, provide them.
      Keep answers concise and helpful.`,
    },
    history: history
  });

  const result = await chat.sendMessage({ message: context + "\nUser Question: " + newMessage });
  return result.text;
}

/**
 * Helper to get approximate lat/lng for a city name (for map centering)
 * using the AI since we don't have a geocoding API key.
 */
export const getCityCoordinates = async (city: string): Promise<Coordinates> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Return the latitude and longitude of ${city} in JSON format: {"lat": number, "lng": number}. Only JSON.`,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || '{"lat": 13.7563, "lng": 100.5018}'); // Default to Bangkok if fail
  } catch {
    return { lat: 13.7563, lng: 100.5018 };
  }
}