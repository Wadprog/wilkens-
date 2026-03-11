import OpenAI from "openai";

console.log("OpenAI library version:", OpenAI.OPENAI_API_KEY);
const openai = new OpenAI({ apiKey: "" });

/**
 * Send image to OpenAI Vision to identify objects, then build marketplace search links.
 * @param {string} base64Image - base64-encoded image (with or without data URI prefix)
 * @returns {Promise<Array>} identified products with purchase links
 */
export async function identifyObjects(base64Image) {
  // Ensure proper data URI format
  const imageUrl = base64Image.startsWith("data:")
    ? base64Image
    : `data:image/jpeg;base64,${base64Image}`;

  // Step 1: Ask OpenAI Vision to identify objects in the image
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Identify all distinct products or objects in this image. For each object, provide:
- name: a specific product name (e.g. "DeWalt 20V Cordless Drill" not just "drill")
- category: product category
- brand: brand if visible, otherwise "Unknown"
- estimated_price: your best guess at retail price in USD

Respond ONLY with a JSON array. Example:
[{"name": "DeWalt 20V Cordless Drill", "category": "Power Tools", "brand": "DeWalt", "estimated_price": 119.99}]`,
          },
          {
            type: "image_url",
            image_url: { url: imageUrl, detail: "high" },
          },
        ],
      },
    ],
    max_tokens: 1000,
  });

  const content = response.choices[0].message.content.trim();
  console.log("Raw OpenAI response mess:", response.choices[0].message.);
  console.log("OpenAI response content:", content);

  // Parse the JSON from OpenAI's response
  let objects;
  try {
    // Handle cases where the model wraps JSON in markdown code blocks
    const jsonStr = content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    objects = JSON.parse(jsonStr);
  } catch {
    console.error("Failed to parse OpenAI response:", content);
    throw new Error("Could not parse identification results");
  }

  // Step 2: Build marketplace search links for each identified object
  const results = objects.map((obj) => ({
    label: obj.name,
    category: obj.category,
    brand: obj.brand,
    estimated_price: obj.estimated_price,
    marketplaces: buildMarketplaceLinks(obj.name),
  }));

  return results;
}

/**
 * Generate search URLs for a product across multiple marketplaces.
 * @param {string} productName
 * @returns {Array} marketplace objects with name, icon, and search URL
 */
function buildMarketplaceLinks(productName) {
  const query = encodeURIComponent(productName);

  return [
    {
      name: "Amazon",
      icon: "🛒",
      url: `https://www.amazon.com/s?k=${query}`,
    },
    {
      name: "eBay",
      icon: "🏷️",
      url: `https://www.ebay.com/sch/i.html?_nkw=${query}`,
    },
    {
      name: "TikTok Shop",
      icon: "🎵",
      url: `https://www.tiktok.com/search?q=${query}`,
    },
    {
      name: "Walmart",
      icon: "🏬",
      url: `https://www.walmart.com/search?q=${query}`,
    },
    {
      name: "Home Depot",
      icon: "🔨",
      url: `https://www.homedepot.com/s/${query}`,
    },
  ];
}
