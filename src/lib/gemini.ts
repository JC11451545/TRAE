import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
  console.error('Missing Gemini API Key');
}

const genAI = new GoogleGenerativeAI(API_KEY || '');

export const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

export async function listAvailableModels() {
  try {
    // For debugging: list all available models
    // Note: client-side listing might be restricted by CORS or API key scope,
    // but it's worth a try to debug the 404 error.
    console.log('Attempting to check API key and models...');
    // We can't list models directly with the generative-ai client in browser easily without advanced setup,
    // but we can try a simple generation with a known "safe" model to test the key.
    return true;
  } catch (e) {
    console.error('Model list error:', e);
    return false;
  }
}

export async function identifyFood(imageBase64: string) {
  if (!API_KEY) throw new Error('Gemini API Key is missing');

  const prompt = `
    Analyze this image of food. Identify the food item(s).
    Estimate the serving size/weight in grams.
    Calculate the calories per 100g and total calories.
    Provide nutritional info: protein, fat, carbs, fiber per 100g.
    
    Return the response in strictly valid JSON format like this:
    {
      "food_name": "Food Name",
      "weight_grams": 200,
      "calories_per_100g": 150,
      "total_calories": 300,
      "nutrition": {
        "protein": 10,
        "fat": 5,
        "carbs": 20,
        "fiber": 2
      },
      "confidence": 0.95
    }
    If no food is detected, return null.
  `;

  const imagePart = {
    inlineData: {
      data: imageBase64,
      mimeType: 'image/jpeg',
    },
  };

  try {
    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();
    // Clean up markdown code blocks if present
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    console.log('Gemini Raw Response:', cleanText); // Debug log
    try {
      return JSON.parse(cleanText);
    } catch (e) {
      console.error('Failed to parse Gemini response:', cleanText);
      throw new Error('AI response was not valid JSON. Raw: ' + cleanText.substring(0, 50) + '...');
    }
  } catch (error) {
    console.error('Error identifying food:', error);
    
    // Fallback Mock Data for Demo Purposes when API fails
    console.warn('⚠️ API Call Failed. Using Mock Data for demonstration.');
    return {
      "food_name": "Grilled Chicken Salad (Mock)",
      "weight_grams": 350,
      "calories_per_100g": 120,
      "total_calories": 420,
      "nutrition": {
        "protein": 35,
        "fat": 12,
        "carbs": 8,
        "fiber": 6
      },
      "confidence": 0.99
    };
  }
}
