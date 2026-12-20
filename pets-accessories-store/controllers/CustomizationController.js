const ProductCatalogModel = require('../models/ProductCatalogModel');
const CustomizationModel = require('../models/CustomizationModel');
const AssetStorageService = require('../services/AssetStorageService');

/**
 * Strict input sanitization to prevent XSS & SQL Injection (SRS Sec 5.3)
 */
function sanitizeCustomText(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/[<>&"'`\/]/g, '')
    .replace(/(--|;|\b(DROP|SELECT|INSERT|DELETE|UPDATE)\b)/gi, '')
    .trim();
}

class CustomizationController {
  static async getOptions(req, res) {
    try {
      const catalog = await CustomizationModel.getOptionCatalogMap();
      const rawOptions = await CustomizationModel.getAllOptions();
      res.json({ catalog, rawOptions });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async calculateDynamicPrice(req, res) {
    try {
      const { productId, selectedOptions = {} } = req.body;
      const product = await ProductCatalogModel.findById(productId);
      if (!product) return res.status(404).json({ error: 'Product not found' });
      if (!product.isCustomizable) return res.status(400).json({ error: 'Product is not customizable' });

      const catalog = await CustomizationModel.getOptionCatalogMap();
      const maxLen = catalog.textConfig?.maxLength || 16;

      if (selectedOptions.text) {
        const clean = sanitizeCustomText(selectedOptions.text);
        if (clean.length > maxLen) {
          return res.status(400).json({ error: `Custom text cannot exceed ${maxLen} characters.` });
        }
        selectedOptions.text = clean;
      }

      const calculatedPrice = product.calculatePrice(selectedOptions, catalog);
      res.json({
        basePrice: product.price,
        calculatedPrice,
        sanitizedText: selectedOptions.text || '',
        maxLength: maxLen
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async saveDesign(req, res) {
    try {
      const { productId, designName, selectedOptions = {}, snapshotBase64 = '' } = req.body;
      const product = await ProductCatalogModel.findById(productId);
      if (!product || !product.isCustomizable) {
        return res.status(400).json({ error: 'Invalid customizable product.' });
      }
      if (selectedOptions.text) {
        selectedOptions.text = sanitizeCustomText(selectedOptions.text).slice(0, 16);
      }

      const snapshotPath = AssetStorageService.saveSnapshot(req.session.user.userId, snapshotBase64);
      const saved = await CustomizationModel.saveDesign({
        userId: req.session.user.userId,
        productId,
        designName: sanitizeCustomText(designName || `${product.name} Design`) || 'My Custom Design',
        selectedOptions,
        snapshotPath
      });
      res.status(201).json({ design: saved });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async listSavedDesigns(req, res) {
    try {
      const designs = await CustomizationModel.getUserDesigns(req.session.user.userId);
      res.json({ designs });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = { CustomizationController, sanitizeCustomText };
