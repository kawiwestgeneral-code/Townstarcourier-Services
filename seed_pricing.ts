import db from "./src/db";
import { v4 as uuidv4 } from "uuid";

const pricingData = [
  // Copperbelt
  { province: "Copperbelt", town: "Ndola", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Kitwe", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Mufulira", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Luanshya", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Chingola", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Chililabombwe", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Chambishi", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Kalulushi", small: 40, medium: 50, large: 60, fragile: 20, eta: "24-48 Hours" },
  { province: "Copperbelt", town: "Mpongwe", small: 70, medium: 100, large: 130, fragile: 25, eta: "48-72 Hours" },
  { province: "Copperbelt", town: "Kasumbalesa", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Copperbelt", town: "Mukambo", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },

  // Central
  { province: "Central", town: "Kabwe", small: 40, medium: 50, large: 60, fragile: 15, eta: "24 Hours" },
  { province: "Central", town: "Kapiri Mposhi", small: 40, medium: 50, large: 60, fragile: 15, eta: "24 Hours" },
  { province: "Central", town: "Serenje", small: 70, medium: 90, large: 120, fragile: 20, eta: "48 Hours" },
  { province: "Central", town: "Mkushi", small: 70, medium: 90, large: 120, fragile: 20, eta: "48 Hours" },

  // Muchinga
  { province: "Muchinga", town: "Mpika", small: 70, medium: 90, large: 120, fragile: 25, eta: "48-72 Hours" },
  { province: "Muchinga", town: "Chilonga", small: 70, medium: 90, large: 120, fragile: 25, eta: "48-72 Hours" },
  { province: "Muchinga", town: "Mukando", small: 70, medium: 90, large: 120, fragile: 25, eta: "48-72 Hours" },
  { province: "Muchinga", town: "Chinsali", small: 130, medium: 150, large: 200, fragile: 35, eta: "3-5 Days" },
  { province: "Muchinga", town: "Nakonde", small: 130, medium: 150, large: 200, fragile: 35, eta: "3-5 Days" },
  { province: "Muchinga", town: "Isoka", small: 130, medium: 150, large: 200, fragile: 35, eta: "3-5 Days" },

  // Northern
  { province: "Northern", town: "Kasama", small: 70, medium: 90, large: 130, fragile: 25, eta: "48-72 Hours" },
  { province: "Northern", town: "Mpulungu", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "Northern", town: "Mporokoso", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "Northern", town: "Mbala", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },

  // Southern
  { province: "Southern", town: "Kafue", small: 40, medium: 50, large: 70, fragile: 15, eta: "24 Hours" },
  { province: "Southern", town: "Mazabuka", small: 40, medium: 50, large: 70, fragile: 15, eta: "24 Hours" },
  { province: "Southern", town: "Monze", small: 40, medium: 50, large: 70, fragile: 15, eta: "24 Hours" },
  { province: "Southern", town: "Choma", small: 40, medium: 50, large: 70, fragile: 15, eta: "24 Hours" },
  { province: "Southern", town: "Kalomo", small: 40, medium: 50, large: 70, fragile: 15, eta: "24 Hours" },
  { province: "Southern", town: "Livingstone", small: 40, medium: 50, large: 70, fragile: 15, eta: "24-48 Hours" },
  { province: "Southern", town: "Kazungula", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },

  // Eastern
  { province: "Eastern", town: "Nyimba", small: 70, medium: 90, large: 120, fragile: 25, eta: "48 Hours" },
  { province: "Eastern", town: "Petauke", small: 70, medium: 90, large: 120, fragile: 25, eta: "48 Hours" },
  { province: "Eastern", town: "Katete", small: 70, medium: 90, large: 120, fragile: 25, eta: "48 Hours" },
  { province: "Eastern", town: "Sinda", small: 70, medium: 90, large: 120, fragile: 25, eta: "48 Hours" },
  { province: "Eastern", town: "Chipata", small: 70, medium: 90, large: 120, fragile: 25, eta: "48-72 Hours" },
  { province: "Eastern", town: "Lundazi", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "Eastern", town: "Mfuwe", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },

  // North Western
  { province: "North Western", town: "Solwezi", small: 70, medium: 90, large: 120, fragile: 25, eta: "48-72 Hours" },
  { province: "North Western", town: "Manyama", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "North Western", town: "Kasempa", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "North Western", town: "Mwinilunga", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "North Western", town: "Kisasa", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },

  // Western
  { province: "Western", town: "Mongu", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Western", town: "Kaoma", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Western", town: "TBZ", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Western", town: "Kalabo", small: 100, medium: 130, large: 150, fragile: 30, eta: "3-5 Days" },
  { province: "Western", town: "Senanga", small: 100, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "Western", town: "Katima Mulilo", small: 100, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "Western", town: "Mwandi", small: 100, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
  { province: "Western", town: "Sesheke", small: 100, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },

  // Luapula
  { province: "Luapula", town: "Mansa", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Luapula", town: "Chembe", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Luapula", town: "Samfya", small: 100, medium: 130, large: 150, fragile: 30, eta: "48-72 Hours" },
  { province: "Luapula", town: "Luwingu", small: 130, medium: 150, large: 180, fragile: 35, eta: "3-5 Days" },
];

async function seedPricing() {
  console.log("🚛 Seeding Townstarcourier Services Pricing Data...");
  try {
    db.exec("DELETE FROM pricing");
    const stmt = db.prepare(`
      INSERT INTO pricing (id, province, town, small_price, medium_price, large_price, fragile_extra, estimated_days)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of pricingData) {
      stmt.run(uuidv4(), item.province, item.town, item.small, item.medium, item.large, item.fragile, item.eta);
    }

    console.log(`✅ Successfully seeded ${pricingData.length} pricing entries.`);
  } catch (err) {
    console.error("❌ Seeding failed:", err);
  }
}

seedPricing();
