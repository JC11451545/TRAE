import OpenAI from 'openai';

const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY;

// DeepSeek Client Configuration
const openai = new OpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: DEEPSEEK_API_KEY,
  dangerouslyAllowBrowser: true // Allowed for demo purposes
});

export async function identifyFood(imageBase64: string) {
  if (!DEEPSEEK_API_KEY) throw new Error('DeepSeek API Key is missing');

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

  try {
    // Note: DeepSeek's main chat models (deepseek-chat) are text-only.
    // DeepSeek-VL is their vision model but might not be fully supported via the standard OpenAI SDK /v1/chat/completions endpoint for images yet.
    // However, we will try to send it using the standard GPT-4 Vision format which many providers adopt.
    
    const response = await openai.chat.completions.create({
      model: "deepseek-chat", // Or "deepseek-coder", check if they have a specific vision model alias like "deepseek-vl"
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      response_format: { type: "json_object" }, // If supported, otherwise parse text
    });

    const content = response.choices[0].message.content;
    
    if (!content) throw new Error('No content in response');

    console.log('DeepSeek Raw Response:', content);
    
    // Clean up markdown if present (though json_object mode should avoid this)
    const cleanText = content.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(cleanText);

  } catch (error: any) {
    console.error('Error identifying food with DeepSeek:', error);
    
    // Fallback error handling or specific DeepSeek error parsing
    if (error?.status === 400 && error?.error?.message?.includes('image')) {
        throw new Error('This DeepSeek model may not support image input. Please check model compatibility.');
    }
    
    throw error;
  }
}
