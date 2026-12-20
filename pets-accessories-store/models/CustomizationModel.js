const { all, get, run } = require('../database/db');
const CustomizationOption = require('./entities/CustomizationOption');

class CustomizationModel {
  static async getAllOptions() {
    const rows = await all('SELECT * FROM CustomizationOptions ORDER BY optionId ASC');
    return rows.map((r) => new CustomizationOption({
      optionId: r.optionId,
      name: r.name,
      optionType: r.optionType,
      values: r.optionValues,
      extraPrice: r.extraPrice
    }));
  }

  static async getOptionCatalogMap() {
    const options = await this.getAllOptions();
    const map = { colors: [], patterns: [], stickers: [], materials: [], textConfig: { maxLength: 16, extraPrice: 4.0, fonts: ['Sans', 'Serif', 'Playful', 'Bold'] } };
    for (const opt of options) {
      if (opt.optionType === 'color') map.colors = opt.values;
      else if (opt.optionType === 'pattern') map.patterns = opt.values;
      else if (opt.optionType === 'sticker') map.stickers = opt.values;
      else if (opt.optionType === 'material') map.materials = opt.values;
      else if (opt.optionType === 'text') map.textConfig = opt.values;
    }
    return map;
  }

  static async updateOption(optionId, { name, values, extraPrice }) {
    await run(
      `UPDATE CustomizationOptions SET name = ?, optionValues = ?, extraPrice = ? WHERE optionId = ?`,
      [name, typeof values === 'string' ? values : JSON.stringify(values), Number(extraPrice || 0), optionId]
    );
    return get('SELECT * FROM CustomizationOptions WHERE optionId = ?', [optionId]);
  }

  static async saveDesign({ userId, productId, designName, selectedOptions, snapshotPath = '' }) {
    const res = await run(
      `INSERT INTO SavedDesigns (userId, productId, designName, selectedOptions, snapshotPath)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, productId, designName, JSON.stringify(selectedOptions), snapshotPath]
    );
    return get('SELECT * FROM SavedDesigns WHERE designId = ?', [res.lastID]);
  }

  static async getUserDesigns(userId) {
    return all(
      `SELECT d.*, p.name AS productName, p.baseShape, p.price AS basePrice
       FROM SavedDesigns d
       JOIN Products p ON d.productId = p.productId
       WHERE d.userId = ?
       ORDER BY d.createdAt DESC`,
      [userId]
    );
  }
}

module.exports = CustomizationModel;
