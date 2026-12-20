const { get, all, run } = require('../database/db');
const Product = require('./entities/Product');
const PetType = require('./entities/PetType');
const Category = require('./entities/Category');

class ProductCatalogModel {
  static async getPetTypes() {
    const rows = await all('SELECT * FROM PetTypes ORDER BY petTypeId ASC');
    return rows.map((r) => new PetType(r));
  }

  static async getCategories() {
    const rows = await all('SELECT * FROM Categories ORDER BY categoryId ASC');
    return rows.map((r) => new Category(r));
  }

  static async findProducts({ petTypeId, categoryId, search, minPrice, maxPrice, customizableOnly } = {}) {
    let sql = `
      SELECT p.*, pt.name AS petTypeName, c.name AS categoryName
      FROM Products p
      JOIN PetTypes pt ON p.petTypeId = pt.petTypeId
      JOIN Categories c ON p.categoryId = c.categoryId
      WHERE 1=1
    `;
    const params = [];

    if (petTypeId) {
      sql += ' AND p.petTypeId = ?';
      params.push(Number(petTypeId));
    }
    if (categoryId) {
      sql += ' AND p.categoryId = ?';
      params.push(Number(categoryId));
    }
    if (search) {
      sql += ' AND (LOWER(p.name) LIKE LOWER(?) OR LOWER(p.description) LIKE LOWER(?) OR LOWER(c.name) LIKE LOWER(?))';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }
    if (minPrice !== undefined && minPrice !== '') {
      sql += ' AND p.price >= ?';
      params.push(Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      sql += ' AND p.price <= ?';
      params.push(Number(maxPrice));
    }
    if (customizableOnly === 'true' || customizableOnly === true) {
      sql += ' AND p.isCustomizable = 1';
    }

    sql += ' ORDER BY p.productId ASC';
    const rows = await all(sql, params);
    return rows.map((r) => new Product(r));
  }

  static async findById(productId) {
    const row = await get(
      `SELECT p.*, pt.name AS petTypeName, c.name AS categoryName
       FROM Products p
       JOIN PetTypes pt ON p.petTypeId = pt.petTypeId
       JOIN Categories c ON p.categoryId = c.categoryId
       WHERE p.productId = ?`,
      [productId]
    );
    return row ? new Product(row) : null;
  }

  static async addProduct(data) {
    const res = await run(
      `INSERT INTO Products (name, description, price, stock, isCustomizable, availableSizes, petTypeId, categoryId, baseShape, imageEmoji, materials)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name,
        data.description || '',
        Number(data.price),
        Number(data.stock || 0),
        data.isCustomizable ? 1 : 0,
        data.availableSizes || 'Standard',
        Number(data.petTypeId || 1),
        Number(data.categoryId || 1),
        data.baseShape || 'none',
        data.imageEmoji || '🐾',
        data.materials || 'Pet-safe materials'
      ]
    );
    return this.findById(res.lastID);
  }

  static async editProduct(productId, data) {
    await run(
      `UPDATE Products
       SET name = ?, description = ?, price = ?, stock = ?, isCustomizable = ?, availableSizes = ?,
           petTypeId = ?, categoryId = ?, baseShape = ?, imageEmoji = ?, materials = ?
       WHERE productId = ?`,
      [
        data.name,
        data.description || '',
        Number(data.price),
        Number(data.stock),
        data.isCustomizable ? 1 : 0,
        data.availableSizes || 'Standard',
        Number(data.petTypeId),
        Number(data.categoryId),
        data.baseShape || 'none',
        data.imageEmoji || '🐾',
        data.materials || 'Pet-safe materials',
        productId
      ]
    );
    return this.findById(productId);
  }

  static async deleteProduct(productId) {
    const res = await run('DELETE FROM Products WHERE productId = ?', [productId]);
    return res.changes > 0;
  }

  static async adjustStock(productId, delta) {
    const product = await this.findById(productId);
    if (!product) throw new Error('Product not found');
    product.updateStock(delta);
    await run('UPDATE Products SET stock = ? WHERE productId = ?', [product.stock, productId]);
    return product;
  }

  static async getStockReport() {
    return all(
      `SELECT p.productId, p.name, pt.name AS petType, c.name AS category, p.price, p.stock, p.isCustomizable
       FROM Products p
       JOIN PetTypes pt ON p.petTypeId = pt.petTypeId
       JOIN Categories c ON p.categoryId = c.categoryId
       ORDER BY p.stock ASC`
    );
  }
}

module.exports = ProductCatalogModel;
