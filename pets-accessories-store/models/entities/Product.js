class Product {
  constructor({
    productId = null,
    name,
    description = '',
    price = 0,
    stock = 0,
    isCustomizable = false,
    availableSizes = 'Standard',
    petTypeId = null,
    categoryId = null,
    petTypeName = '',
    categoryName = '',
    baseShape = 'none',
    imageEmoji = '🐾',
    materials = ''
  }) {
    this.productId = productId;
    this.name = name;
    this.description = description;
    this.price = Number(price);
    this.stock = Number(stock);
    this.isCustomizable = Boolean(isCustomizable);
    this.availableSizes = availableSizes;
    this.petTypeId = petTypeId;
    this.categoryId = categoryId;
    this.petTypeName = petTypeName;
    this.categoryName = categoryName;
    this.baseShape = baseShape;
    this.imageEmoji = imageEmoji;
    this.materials = materials;
  }

  updateStock(qtyDelta) {
    const next = this.stock + Number(qtyDelta);
    if (next < 0) throw new Error(`Insufficient stock for ${this.name}`);
    this.stock = next;
  }

  isAvailable(requestedQty = 1) {
    return this.stock >= Number(requestedQty);
  }

  /**
   * Calculates real-time dynamic price based on customization options (color, pattern, material, stickers, text)
   */
  calculatePrice(opts = {}, optionCatalog = null) {
    let total = Number(this.price);
    if (!this.isCustomizable || !opts) return Number(total.toFixed(2));

    const parsed = typeof opts === 'string' ? JSON.parse(opts || '{}') : opts;

    if (optionCatalog) {
      if (parsed.color) {
        const c = (optionCatalog.colors || []).find((x) => x.hex === parsed.color);
        if (c) total += Number(c.extraPrice || 0);
      }
      if (parsed.pattern) {
        const p = (optionCatalog.patterns || []).find((x) => x.id === parsed.pattern);
        if (p) total += Number(p.extraPrice || 0);
      }
      if (parsed.material) {
        const m = (optionCatalog.materials || []).find((x) => x.id === parsed.material);
        if (m) total += Number(m.extraPrice || 0);
      }
      if (Array.isArray(parsed.stickers)) {
        for (const sid of parsed.stickers) {
          const s = (optionCatalog.stickers || []).find((x) => x.id === sid);
          if (s) total += Number(s.extraPrice || 0);
        }
      }
      if (parsed.text && String(parsed.text).trim().length > 0) {
        total += Number(optionCatalog.textConfig?.extraPrice || 4.0);
      }
    } else if (parsed.extraCost) {
      total += Number(parsed.extraCost);
    }

    return Number(total.toFixed(2));
  }
}

module.exports = Product;
