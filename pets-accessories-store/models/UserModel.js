const bcrypt = require('bcryptjs');
const { get, all, run } = require('../database/db');
const { Customer, Admin } = require('./entities/User');

class UserModel {
  static _hydrate(row) {
    if (!row) return null;
    return row.role === 'ADMIN' ? new Admin(row) : new Customer(row);
  }

  static async findByEmail(email) {
    const row = await get('SELECT * FROM Users WHERE LOWER(email) = LOWER(?)', [email]);
    return this._hydrate(row);
  }

  static async findById(userId) {
    const row = await get('SELECT * FROM Users WHERE userId = ?', [userId]);
    return this._hydrate(row);
  }

  static async createCustomer({ name, email, password, phone = '', deliveryAddress = '' }) {
    const existing = await this.findByEmail(email);
    if (existing) throw new Error('Email already exists');

    const passwordHash = await bcrypt.hash(password, 10);
    const customer = new Customer({ name, email, passwordHash, phone, deliveryAddress });
    if (!customer.register()) throw new Error('Invalid registration details');

    const res = await run(
      `INSERT INTO Users (name, email, passwordHash, phone, role, deliveryAddress)
       VALUES (?, ?, ?, ?, 'CUSTOMER', ?)`,
      [customer.name, customer.email, customer.passwordHash, customer.phone, customer.deliveryAddress]
    );
    customer.userId = res.lastID;
    return customer;
  }

  static async verifyCredentials(email, password) {
    const user = await this.findByEmail(email);
    if (!user) return null;
    const valid = await bcrypt.compare(password, user.passwordHash);
    return valid ? user : null;
  }

  static async updateProfile(userId, { name, phone, deliveryAddress }) {
    const user = await this.findById(userId);
    if (!user) throw new Error('User not found');
    user.updateProfile(name, phone);
    await run(
      `UPDATE Users SET name = ?, phone = ?, deliveryAddress = ? WHERE userId = ?`,
      [user.name, user.phone, deliveryAddress ?? user.deliveryAddress ?? '', userId]
    );
    return this.findById(userId);
  }

  static async listAllUsers() {
    const rows = await all('SELECT userId, name, email, phone, role, deliveryAddress FROM Users ORDER BY userId ASC');
    return rows.map((r) => this._hydrate(r).toPublicJSON());
  }

  static async adminUpdateUser(userId, { name, phone, deliveryAddress, role }) {
    await run(
      `UPDATE Users SET name = ?, phone = ?, deliveryAddress = ?, role = ? WHERE userId = ?`,
      [name, phone || '', deliveryAddress || '', role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER', userId]
    );
    return this.findById(userId);
  }
}

module.exports = UserModel;
