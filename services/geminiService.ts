import { GoogleGenAI, Type } from "@google/genai";
import { Product, CartItem, Sale } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_NAME = "gemini-2.5-flash";

export const getSmartUpsellSuggestions = async (
  cartItems: CartItem[],
  inventory: Product[]
): Promise<string> => {
  if (cartItems.length === 0) return "Add items to cart to get recommendations.";

  const cartDescription = cartItems
    .map((item) => `${item.quantity}x ${item.name} (${item.color}, ${item.size})`)
    .join(", ");

  const inventoryDescription = inventory
    .slice(0, 50) // Limit context size if inventory is huge
    .map((p) => `${p.name} (${p.category}, ${p.color}, ${p.price})`)
    .join("; ");

  const prompt = `
    Context: I am at the POS of a clothing store.
    Current Cart: ${cartDescription}
    Available Inventory (subset): ${inventoryDescription}

    Task: Recommend 2 specific items from the inventory that would go well with the cart items to increase the sale value.
    Briefly explain why they match fashion-wise.
    Keep the response professional, friendly, and under 50 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });
    return response.text || "No recommendations available.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "System error. Please check connection.";
  }
};

export const generateDailyInsight = async (sales: Sale[]): Promise<string> => {
  if (sales.length === 0) return "Not enough data for analysis.";

  // Simplify data for the prompt
  const salesSummary = sales.map(s => ({
    total: s.total,
    items: s.items.map(i => i.name).join(", "),
    time: new Date(s.date).toLocaleTimeString()
  }));

  const prompt = `
    Analyze today's sales transactions:
    ${JSON.stringify(salesSummary)}

    Provide a brief, encouraging summary of today's performance.
    Mention any trending products or sales patterns.
    Keep it under 3 sentences.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });
    return response.text || "Analysis complete.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Could not analyze sales data.";
  }
};