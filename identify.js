import dotenv from "dotenv";
dotenv.config();

import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Send image to OpenAI Vision to identify objects and get direct product URLs.
 * @param {string} base64Image - base64-encoded image (with or without data URI prefix)
 * @returns {Promise<Array>} identified products with direct purchase URLs
 */
export async function identifyObjects(base64Image) {
  // Ensure proper data URI format
  const imageUrl = base64Image.startsWith("data:")
    ? base64Image
    : `data:image/jpeg;base64,${base64Image}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Identify all distinct products or objects in this image. For each object, provide:
- name: the specific product name (e.g. "DeWalt 20V MAX XR Cordless Drill DCD791D2" not just "drill")
- category: product category
- brand: brand if visible, otherwise "Unknown"
- estimated_price: your best guess at retail price in USD
- product_url: the most likely direct product page URL where this exact item can be purchased (use the real product page URL on the manufacturer's site or a major retailer like Amazon, Home Depot, Walmart, etc.). Construct a real, specific product URL — not a search page. If you cannot determine an exact product URL, use the best matching product search URL.

Verify that the product you are identifying matches what is shown in the image before providing the URL.

Respond ONLY with a JSON array. Example:
[{"name": "DeWalt 20V MAX XR Cordless Drill DCD791D2", "category": "Power Tools", "brand": "DeWalt", "estimated_price": 119.99, "product_url": "https://www.amazon.com/dp/B08V55M4PQ"}]`,
          },
          {
            type: "image_url",
            image_url: { url: imageUrl, detail: "high" },
          },
        ],
      },
    ],
    max_tokens: 1500,
  });

  const content = response.choices[0].message.content.trim();
  console.log("OpenAI response content:", content);

  // Parse the JSON from OpenAI's response
  let objects;
  try {
    const jsonStr = content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    objects = JSON.parse(jsonStr);
  } catch {
    console.error("Failed to parse OpenAI response:", content);
    throw new Error("Could not parse identification results");
  }

  const results = objects.map((obj) => ({
    label: obj.name,
    category: obj.category,
    brand: obj.brand,
    estimated_price: obj.estimated_price,
    product_url: obj.product_url,
  }));

  return results;
}
