/**
 * Local / Cloudinary-style Asset Storage Service
 * Saves 2D design snapshots and compiles manufacturing JSON coordinate maps.
 */
const fs = require('fs');
const path = require('path');

const DESIGN_DIR = path.join(__dirname, '..', 'uploads', 'designs');

class AssetStorageService {
  static saveSnapshot(userId, base64Data) {
    if (!base64Data || !base64Data.startsWith('data:image/png;base64,')) return '';
    fs.mkdirSync(DESIGN_DIR, { recursive: true });
    const filename = `design_u${userId}_${Date.now()}.png`;
    const filePath = path.join(DESIGN_DIR, filename);
    const buffer = Buffer.from(base64Data.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(filePath, buffer);
    return `/uploads/designs/${filename}`;
  }

  static compileManufacturingOutput({ productId, baseShape, selectedOptions, previewImage }) {
    return {
      schemaVersion: '1.0',
      productId,
      baseShape,
      generatedAt: new Date().toISOString(),
      compositeSnapshot: previewImage ? 'attached_base64_png' : 'none',
      recipe: {
        size: selectedOptions.size || 'Standard',
        colorHex: selectedOptions.color || '#0EA5A4',
        pattern: selectedOptions.pattern || 'solid',
        material: selectedOptions.material || 'standard',
        engravedText: selectedOptions.text || '',
        font: selectedOptions.font || 'Sans'
      },
      coordinateMap: (selectedOptions.stickers || []).map((stickerId, idx) => ({
        assetId: stickerId,
        zone: idx % 2 === 0 ? 'front_left' : 'front_right',
        uv: { u: Number((0.25 + idx * 0.15).toFixed(2)), v: 0.5 }
      }))
    };
  }
}

module.exports = AssetStorageService;
