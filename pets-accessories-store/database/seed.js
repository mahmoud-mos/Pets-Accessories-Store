const bcrypt = require('bcryptjs');
const { initSchema, get, run } = require('./db');

async function seedDatabase() {
  await initSchema();

  const existing = await get('SELECT COUNT(*) as count FROM Products');
  if (existing && existing.count > 0) {
    return;
  }

  // 1. Seed Users (Customer + Admin matching Phase 2 Class Diagram)
  const adminHash = await bcrypt.hash('admin123', 10);
  const custHash = await bcrypt.hash('customer123', 10);

  await run(
    `INSERT INTO Users (name, email, passwordHash, phone, role, deliveryAddress)
     VALUES (?, ?, ?, ?, ?, ?)`,
    ['Store Admin', 'admin@petstore.com', adminHash, '+201000000001', 'ADMIN', 'HQ Warehouse, Cairo']
  );
  await run(
    `INSERT INTO Users (name, email, passwordHash, phone, role, deliveryAddress)
     VALUES (?, ?, ?, ?, ?, ?)`,
    ['Youmna Customer', 'customer@petstore.com', custHash, '+201000000002', 'CUSTOMER', '15 Corniche Rd, Alexandria']
  );
  await run(
    `INSERT INTO Users (name, email, passwordHash, phone, role, deliveryAddress)
     VALUES (?, ?, ?, ?, ?, ?)`,
    ['Mahmoud PetLover', 'mahmoud@petstore.com', custHash, '+201000000003', 'CUSTOMER', '42 Maadi St, Cairo']
  );

  // 2. Seed PetTypes (Cat, Dog)
  await run(`INSERT INTO PetTypes (name) VALUES ('Cat')`);
  await run(`INSERT INTO PetTypes (name) VALUES ('Dog')`);

  // 3. Seed Categories (Food, Toys, Leashes, Bowls, Boxes)
  const categories = ['Food', 'Toys', 'Leashes', 'Bowls', 'Boxes'];
  for (const c of categories) {
    await run(`INSERT INTO Categories (name) VALUES (?)`, [c]);
  }

  // IDs: PetTypes -> 1: Cat, 2: Dog
  // Categories -> 1: Food, 2: Toys, 3: Leashes, 4: Bowls, 5: Boxes

  // 4. Seed 30 Mock Products (10 Cat Retail, 10 Dog Retail, 10 Customizable Base Products)
  const products = [
    // --- 10 Cat Standard Retail Products ---
    ['Salmon Crunch Cat Kibble', 'Grain-free Atlantic salmon dry kibble with Omega-3 for glossy coats.', 18.50, 40, 0, '1kg,2kg,5kg', 1, 1, 'none', '🐟', 'Salmon, sweet potato, peas, taurine'],
    ['Tuna & Shrimp Wet Pouches (12-Pack)', 'Savory gourmet wet food pouches rich in hydration and protein.', 22.00, 35, 0, '12x85g', 1, 1, 'none', '🥫', 'Tuna fillet, shrimp, fish broth'],
    ['Kitten Growth Formula', 'DHA-enriched complete nutrition tailored for kittens up to 12 months.', 16.00, 28, 0, '1.5kg', 1, 1, 'none', '🥛', 'Chicken meal, brown rice, fish oil'],
    ['Hairball Control Chicken Bites', 'Crunchy treats with natural fiber to reduce hairballs.', 9.50, 60, 0, '200g', 1, 1, 'none', '🍗', 'Chicken, oat fiber, vitamins'],
    ['Organic Catnip Dental Treats', 'Mint and catnip infused chews that help clean teeth.', 8.00, 55, 0, '150g', 1, 1, 'none', '🌿', 'Catnip, peppermint, chicken liver'],
    ['Interactive Feather Teaser Wand', 'Retractable carbon-fiber wand with 3 replaceable natural feather lures.', 11.00, 45, 0, 'Standard', 1, 2, 'none', '🪶', 'Carbon rod, natural feathers, bell'],
    ['Laser Chase Smart Turret', 'Auto-rotating quiet laser toy with 3 speed modes and 15-min timer.', 24.99, 20, 0, 'Standard', 1, 2, 'none', '🔴', 'ABS plastic, Class-1 pet-safe laser'],
    ['Plush Catnip Mice Trio', 'Soft felt mice stuffed with organic North American catnip.', 7.50, 75, 0, 'Set of 3', 1, 2, 'none', '🐭', 'Organic cotton felt, catnip'],
    ['3-Tier Track Ball Tower', 'Sturdy circular tower with spinning rattle balls for solo play.', 15.00, 30, 0, 'Standard', 1, 2, 'none', '🟡', 'BPA-free polypropylene'],
    ['Sisal Scratching Lounger Pad', 'Wave-shaped corrugated sisal scratcher with catnip packet.', 19.00, 25, 0, 'Medium', 1, 2, 'none', '🧶', 'Natural sisal, recycled cardboard'],

    // --- 10 Dog Standard Retail Products ---
    ['Grass-Fed Beef Dog Kibble', 'High-protein balanced formula with glucosamine for joint health.', 32.00, 38, 0, '3kg,7kg,12kg', 2, 1, 'none', '🥩', 'Beef, barley, flaxseed, glucosamine'],
    ['Roasted Lamb & Rice Stew', 'Slow-cooked canned wet food for sensitive stomachs.', 26.50, 30, 0, '6x400g', 2, 1, 'none', '🍖', 'Lamb, brown rice, carrots, broth'],
    ['Puppy Starter Soft Bites', 'Tender training treats packed with calcium and DHA.', 12.00, 50, 0, '300g', 2, 1, 'none', '🦴', 'Turkey, sweet potato, pumpkin'],
    ['Peanut Butter Biscuit Jar', 'Oven-baked crunchy dog biscuits with zero added sugar.', 14.00, 42, 0, '500g', 2, 1, 'none', '🥜', 'Whole wheat, natural peanut butter'],
    ['Dental Mint Chew Sticks', 'Ridged daily chews that fight tartar and freshen breath.', 15.50, 65, 0, '14-Pack', 2, 1, 'none', '🦷', 'Rice flour, mint, parsley'],
    ['Heavy-Duty Cotton Rope Tug', 'Triple-knotted tug-of-war rope built for aggressive chewers.', 13.00, 48, 0, 'Large', 2, 2, 'none', '🪢', '100% natural braided cotton'],
    ['Squeaky Rubber Fetch Ball', 'High-bounce natural rubber ball with puncture-resistant squeaker.', 10.50, 70, 0, 'M,L', 2, 2, 'none', '🎾', 'Non-toxic natural rubber'],
    ['Treat-Dispensing Puzzle Ball', 'Adjustable difficulty slow-feeder toy to beat boredom.', 17.50, 33, 0, 'Standard', 2, 2, 'none', '🧩', 'Food-grade TPR rubber'],
    ['Plush Crinkle Duck Toy', 'Reinforced stitched duck with crinkle wings and soft squeaker.', 12.50, 40, 0, 'Medium', 2, 2, 'none', '🦆', 'Polyester plush, crinkle foil'],
    ['Flying Silicone Disc', 'Soft-edge aerodynamic frisbee gentle on dog gums and teeth.', 11.50, 52, 0, '22cm', 2, 2, 'none', '🥏', 'Flexible food-grade silicone'],

    // --- 10 Customizable Base Products (Leashes, Bowls, Boxes for Cat & Dog) ---
    ['Custom Classic Dog Leash', 'Personalize strap color, pattern, hardware, stickers, and engraved pet name.', 24.00, 30, 1, 'S (120cm),M (150cm),L (180cm)', 2, 3, 'leash', '🦮', 'Reinforced nylon or vegan leather, zinc alloy clasp'],
    ['Custom Reflective Trail Leash', 'Weatherproof adventure leash with 3D color/pattern & name tag studio.', 28.00, 22, 1, 'M (150cm),L (200cm)', 2, 3, 'leash', '⛓️', 'Reflective weave nylon, padded handle'],
    ['Custom Cat Harness Leash', 'Lightweight escape-proof cat walking leash with custom decals & text.', 21.00, 26, 1, 'XS (100cm),S (120cm)', 1, 3, 'leash', '🎀', 'Soft breathable nylon, breakaway buckle'],
    ['Custom Ceramic Dog Bowl', 'Heavyweight customizable ceramic bowl with 360° 3D color, pattern & name.', 26.00, 35, 1, 'S (400ml),M (800ml),L (1400ml)', 2, 4, 'bowl', '🥣', 'Lead-free glazed ceramic, non-slip silicone base'],
    ['Custom Elevated Cat Bowl', 'Whisker-friendly tilted cat bowl customizable with decals and pet name.', 23.00, 28, 1, 'XS (250ml),S (400ml)', 1, 4, 'bowl', '🍽️', 'Matte ceramic & bamboo stand'],
    ['Custom Double Diner Bowl', 'Twin food & water station customizable with matching colors & patterns.', 34.00, 18, 1, 'M (2x500ml),L (2x900ml)', 2, 4, 'bowl', '🍲', 'Stainless steel inserts, powder-coated frame'],
    ['Custom Travel Silicone Bowl', 'Collapsible clip-on pet bowl with custom lid print and name engraving.', 19.00, 40, 1, 'S (350ml),M (650ml)', 1, 4, 'bowl', '🏕️', 'Food-grade matte silicone'],
    ['Custom Dog Toy & Treat Box', 'Sturdy personalized storage box for dog toys, leashes, and treats.', 38.00, 20, 1, 'M (30x20cm),L (42x30cm)', 2, 5, 'box', '📦', 'Birch wood / matte composite, pet-safe lacquer'],
    ['Custom Cat Keepsake Gift Box', 'Personalized cat accessory & treat box with custom lid pattern & decals.', 35.00, 24, 1, 'S (24x18cm),M (32x24cm)', 1, 5, 'box', '🎁', 'Eco-hardboard & smooth matte finish'],
    ['Custom Luxury Pet Travel Crate Box', 'Ventilated modular carry box with custom trim colors, icons, and name.', 49.00, 14, 1, 'M (40x28cm),L (52x36cm)', 2, 5, 'box', '🧳', 'Impact-resistant matte polymer']
  ];

  for (const p of products) {
    await run(
      `INSERT INTO Products (name, description, price, stock, isCustomizable, availableSizes, petTypeId, categoryId, baseShape, imageEmoji, materials)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p
    );
  }

  // 5. Seed CustomizationOptions (10 Colors, 10 Patterns, 10 Stickers/Decals, 4 Materials, 4 Fonts)
  const options = [
    ['Colors', 'color', JSON.stringify([
      { label: 'Coral Sunset', hex: '#FF6B6B', extraPrice: 0 },
      { label: 'Ocean Teal', hex: '#0EA5A4', extraPrice: 0 },
      { label: 'Midnight Navy', hex: '#1E293B', extraPrice: 0 },
      { label: 'Sunny Amber', hex: '#F59E0B', extraPrice: 0 },
      { label: 'Sage Meadow', hex: '#10B981', extraPrice: 0 },
      { label: 'Lavender Pop', hex: '#8B5CF6', extraPrice: 1.5 },
      { label: 'Blush Rose', hex: '#EC4899', extraPrice: 1.5 },
      { label: 'Sandstone Cream', hex: '#E7D7C1', extraPrice: 0 },
      { label: 'Crimson Berry', hex: '#DC2626', extraPrice: 2.0 },
      { label: 'Metallic Gold', hex: '#D4AF37', extraPrice: 4.0 }
    ]), 0.0],
    ['Patterns', 'pattern', JSON.stringify([
      { id: 'solid', label: 'Solid Matte', extraPrice: 0 },
      { id: 'polka', label: 'Polka Dots', extraPrice: 2.5 },
      { id: 'stripes', label: 'Classic Stripes', extraPrice: 2.5 },
      { id: 'paws', label: 'Paw Prints', extraPrice: 3.5 },
      { id: 'bones', label: 'Bone Silhouettes', extraPrice: 3.5 },
      { id: 'checkered', label: 'Checkered Grid', extraPrice: 3.0 },
      { id: 'stars', label: 'Starry Night', extraPrice: 3.5 },
      { id: 'camo', label: 'Forest Camo', extraPrice: 4.0 },
      { id: 'hearts', label: 'Sweet Hearts', extraPrice: 3.0 },
      { id: 'zigzag', label: 'Chevron Zigzag', extraPrice: 3.5 }
    ]), 2.5],
    ['Stickers & Decals', 'sticker', JSON.stringify([
      { id: 'paw', label: 'Golden Paw', icon: '🐾', extraPrice: 2.0 },
      { id: 'bone', label: 'Lucky Bone', icon: '🦴', extraPrice: 2.0 },
      { id: 'crown', label: 'Royal Crown', icon: '👑', extraPrice: 3.0 },
      { id: 'heart', label: 'Ruby Heart', icon: '❤️', extraPrice: 2.0 },
      { id: 'star', label: 'Sparkle Star', icon: '⭐', extraPrice: 2.0 },
      { id: 'fish', label: 'Happy Fish', icon: '🐟', extraPrice: 2.0 },
      { id: 'bolt', label: 'Turbo Bolt', icon: '⚡', extraPrice: 2.5 },
      { id: 'flower', label: 'Daisy Bloom', icon: '🌼', extraPrice: 2.0 },
      { id: 'gem', label: 'Crystal Gem', icon: '💎', extraPrice: 4.5 },
      { id: 'rocket', label: 'Space Rocket', icon: '🚀', extraPrice: 3.0 }
    ]), 2.0],
    ['Materials', 'material', JSON.stringify([
      { id: 'standard', label: 'Standard Matte', extraPrice: 0 },
      { id: 'ceramic', label: 'Glazed Ceramic / Woven Nylon', extraPrice: 3.0 },
      { id: 'leather', label: 'Premium Vegan Leather / Hardwood', extraPrice: 6.0 },
      { id: 'metallic', label: 'Brushed Metallic Trim', extraPrice: 8.0 }
    ]), 3.0],
    ['Engraving Text', 'text', JSON.stringify({ maxLength: 16, extraPrice: 4.0, fonts: ['Sans', 'Serif', 'Playful', 'Bold'] }), 4.0]
  ];

  for (const o of options) {
    await run(
      `INSERT INTO CustomizationOptions (name, optionType, optionValues, extraPrice) VALUES (?, ?, ?, ?)`,
      o
    );
  }

  // 6. Seed 2 Sample Orders & 1 Sample Customer Request for Admin Dashboard demo
  const order1 = await run(
    `INSERT INTO Orders (userId, status, totalPrice, deliveryAddress, paymentMethod, paymentStatus, trackingCode, fulfillmentSplit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      2,
      'CONFIRMED',
      50.50,
      '15 Corniche Rd, Alexandria',
      'VISA',
      'PAID',
      'BOSTA-884120',
      JSON.stringify({ warehouseItems: 1, manufacturingItems: 1 })
    ]
  );
  await run(
    `INSERT INTO OrderItems (orderId, productId, quantity, customization, unitPrice, fulfillmentQueue, manufacturingMap)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [order1.lastID, 1, 1, '{}', 18.50, 'WAREHOUSE', '']
  );
  await run(
    `INSERT INTO OrderItems (orderId, productId, quantity, customization, unitPrice, fulfillmentQueue, manufacturingMap)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      order1.lastID,
      21,
      1,
      JSON.stringify({ color: '#0EA5A4', pattern: 'paws', material: 'standard', text: 'Milo', size: 'M (150cm)', stickers: ['paw'] }),
      32.00,
      'MANUFACTURING',
      JSON.stringify({ baseShape: 'leash', zones: [{ type: 'text', value: 'Milo', u: 0.5, v: 0.5 }, { type: 'sticker', id: 'paw', u: 0.25, v: 0.5 }] })
    ]
  );

  await run(
    `INSERT INTO CustomerRequests (userId, orderId, subject, message, status)
     VALUES (?, ?, ?, ?, ?)`,
    [2, order1.lastID, 'Engraving font check', 'Can you confirm the engraved text Milo will be centered on the leash?', 'OPEN']
  );

  console.log('Database seeded with 30 products, 10+ customization options per group, users, sample orders, and requests.');
}

if (require.main === module) {
  seedDatabase().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { seedDatabase };
