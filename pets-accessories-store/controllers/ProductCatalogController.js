const ProductCatalogModel = require('../models/ProductCatalogModel');

class ProductCatalogController {
  static async getMeta(req, res) {
    try {
      const [petTypes, categories] = await Promise.all([
        ProductCatalogModel.getPetTypes(),
        ProductCatalogModel.getCategories()
      ]);
      res.json({ petTypes, categories });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async listProducts(req, res) {
    try {
      const { petTypeId, categoryId, search, minPrice, maxPrice, customizableOnly } = req.query;
      const products = await ProductCatalogModel.findProducts({
        petTypeId,
        categoryId,
        search,
        minPrice,
        maxPrice,
        customizableOnly
      });
      res.json({ products });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async getProductDetail(req, res) {
    try {
      const product = await ProductCatalogModel.findById(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });
      res.json({ product });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = ProductCatalogController;
