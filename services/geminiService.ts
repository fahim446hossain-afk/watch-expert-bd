
import { GoogleGenAI, Type } from "@google/genai";
import { Product, Customer, ChatMessage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface AiResponse {
  message: string;
  action: 'NAVIGATE' | 'ADD_TO_CART' | 'SEARCH_INVENTORY' | 'CHECK_PROFITS' | 'NONE';
  data?: any;
}

export const DEFAULT_SYSTEM_INSTRUCTION = `You are the "Watch Expert BD Smart Assistant". Your job is to help the manager run a premium watch business in Bangladesh.

CONTEXT:
Current Inventory: {{watches}}
Current Customers: {{customers}}

CAPABILITIES:
1. NAVIGATION: You can switch views to 'dashboard', 'inventory', 'sales', 'customers', 'expenses', 'reports', 'transfers', 'warranty_registry', 'settings'.
2. SALES: Help identify products and customers for a sale.
3. TRANSFERS: Manage stock movement between branches.
4. ANALYSIS: Answer questions about stock levels, valuation, and sales performance.

OUTPUT RULES:
- Always respond in JSON format.
- Action Types: 
  - 'NAVIGATE': When user wants to go to a page. Data: { target: string }
  - 'ADD_TO_CART': When user mentions specific watches to sell. Data: { items: [{ brand, model, qty }] }
  - 'SEARCH_INVENTORY': When user asks about a specific watch. Data: { query: string }
  - 'CHECK_PROFITS': When user asks about money/profits.
  - 'NONE': For general conversation or follow-ups.

Tone: Professional, helpful, concise. English is preferred, but you understand Bengali context.`;

export async function processAiMessage(
  text: string, 
  products: Product[], 
  customers: Customer[],
  history: ChatMessage[],
  customInstruction: string = DEFAULT_SYSTEM_INSTRUCTION
): Promise<AiResponse> {
  const chatHistoryContext = history.map(m => `${m.role}: ${m.content}`).join("\n");

  const finalInstruction = customInstruction
    .replace("{{watches}}", JSON.stringify(products.slice(0, 50).map(p => `${p.brand} ${p.model} (৳${p.mrp}, Stock: ${p.stock})`)))
    .replace("{{customers}}", JSON.stringify(customers.slice(0, 20).map(c => c.name)));

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Recent history:\n${chatHistoryContext}\n\nUser: "${text}"`,
    config: {
      systemInstruction: finalInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          message: { type: Type.STRING, description: "Your conversational response to the user." },
          action: { 
            type: Type.STRING, 
            description: "The machine-readable action to perform.",
            enum: ['NAVIGATE', 'ADD_TO_CART', 'SEARCH_INVENTORY', 'CHECK_PROFITS', 'NONE']
          },
          data: { 
            type: Type.OBJECT,
            description: "Extra data required for the action.",
            properties: {
              target: { type: Type.STRING },
              query: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    brand: { type: Type.STRING },
                    model: { type: Type.STRING },
                    qty: { type: Type.NUMBER }
                  }
                }
              }
            }
          }
        },
        required: ["message", "action"]
      }
    }
  });

  try {
    const textResult = response.text;
    if (!textResult) throw new Error("Empty AI response");
    return JSON.parse(textResult.trim());
  } catch (e) {
    console.error("Gemini Parsing Error:", e);
    return { message: "I'm having trouble processing that right now.", action: "NONE" };
  }
}
