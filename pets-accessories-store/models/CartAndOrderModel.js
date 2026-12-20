const { all, get, run, runInTransaction } = require('../database/db');
const { OrderStatus, CANCELLABLE_STATUSES } = require('./entities/OrderStatus');
const ProductCatalogModel = require('./ProductCatalogModel');
const PaymentService = require('../services/PaymentService');
const ShippingService = require('../services/ShippingService');
const EmailService = require('../services/EmailService');
const AssetStorageService = require('../services/AssetStorageService');

class CartAndOrderModel {
  // --- Mixed Cart Operations ---
  static async getCart(userId) {
    const rows = await all(
      `SELECT ci.*, p.name, p.stock, p.isCustomizable, p.imageEmoji, p.baseShape
       FROM CartItems ci
       JOIN Products p ON ci.productId = p.productId
       WHERE ci.userId = ?
       ORDER BY ci.cartItemId ASC`,
      [userId]
    );
    const items = rows.map((r) => ({
      ...r,
      selectedOptions: JSON.parse(r.selectedOptions || '{}'),
      subtotal: Number((r.unitPrice * r.quantity).toFixed(2))
    }));
    const total = Number(items.reduce((sum, i) => sum + i.subtotal, 0).toFixed(2));
    return { items, total };
  }

  static async addToCart({ userId, productId, quantity = 1, selectedOptions = {}, unitPrice, previewImage = '' }) {
    const product = await ProductCatalogModel.findById(productId);
    if (!product) throw new Error('Product not found');
    if (!product.isAvailable(quantity)) throw new Error(`Only ${product.stock} left in stock for ${product.name}`);

    const optsJson = JSON.stringify(selectedOptions || {});
    if (!product.isCustomizable) {
      const existing = await get(
        `SELECT * FROM CartItems WHERE userId = ? AND productId = ? AND selectedOptions = ?`,
        [userId, productId, optsJson]
      );
      if (existing) {
        const newQty = existing.quantity + Number(quantity);
        if (!product.isAvailable(newQty)) throw new Error(`Insufficient stock. Max available: ${product.stock}`);
        await run('UPDATE CartItems SET quantity = ? WHERE cartItemId = ?', [newQty, existing.cartItemId]);
        return this.getCart(userId);
      }
    }

    await run(
      `INSERT INTO CartItems (userId, productId, quantity, selectedOptions, unitPrice, previewImage)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, productId, Number(quantity), optsJson, Number(unitPrice), previewImage]
    );
    return this.getCart(userId);
  }

  static async updateCartQuantity(userId, cartItemId, quantity) {
    const item = await get('SELECT * FROM CartItems WHERE cartItemId = ? AND userId = ?', [cartItemId, userId]);
    if (!item) throw new Error('Cart item not found');
    if (quantity <= 0) {
      await run('DELETE FROM CartItems WHERE cartItemId = ?', [cartItemId]);
      return this.getCart(userId);
    }
    const product = await ProductCatalogModel.findById(item.productId);
    if (!product.isAvailable(quantity)) throw new Error(`Insufficient stock. Max available: ${product.stock}`);
    await run('UPDATE CartItems SET quantity = ? WHERE cartItemId = ?', [Number(quantity), cartItemId]);
    return this.getCart(userId);
  }

  static async removeCartItem(userId, cartItemId) {
    await run('DELETE FROM CartItems WHERE cartItemId = ? AND userId = ?', [cartItemId, userId]);
    return this.getCart(userId);
  }

  // --- Checkout, Order Splitting & Database Rollback ---
  static async checkout({ user, deliveryAddress, paymentMethod, paymentToken, simulateFailure = false }) {
    const cart = await this.getCart(user.userId);
    if (!cart.items.length) throw new Error('Cart is empty');
    if (!deliveryAddress || !deliveryAddress.trim()) throw new Error('Delivery address is required');

    const orderResult = await runInTransaction(async () => {
      // 1. Verify & deduct inventory inside transaction (prevents ghost stock)
      let warehouseCount = 0;
      let manufacturingCount = 0;

      for (const item of cart.items) {
        const fresh = await ProductCatalogModel.findById(item.productId);
        if (!fresh || !fresh.isAvailable(item.quantity)) {
          throw new Error(`Item out of stock: ${item.name}`);
        }
        await run('UPDATE Products SET stock = stock - ? WHERE productId = ?', [item.quantity, item.productId]);
        if (item.isCustomizable) manufacturingCount++;
        else warehouseCount++;
      }

      // 2. Process Payment (Tokenized Visa/Fawry/Stripe or COD)
      const payment = PaymentService.processPayment({
        amount: cart.total,
        method: paymentMethod,
        token: paymentToken,
        simulateFailure
      });

      if (!payment.success) {
        // Throwing inside runInTransaction automatically triggers SQLite ROLLBACK!
        throw new Error(`Payment failed (${payment.reason}). Inventory rolled back safely — retry or switch to COD.`);
      }

      // 3. Create Shipping Tracking & Order Record
      const shipment = ShippingService.createShipment({ address: deliveryAddress });
      const initialStatus = OrderStatus.CONFIRMED;
      const splitInfo = { warehouseItems: warehouseCount, manufacturingItems: manufacturingCount };

      const ordRes = await run(
        `INSERT INTO Orders (userId, status, totalPrice, deliveryAddress, paymentMethod, paymentStatus, trackingCode, fulfillmentSplit)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.userId,
          initialStatus,
          cart.total,
          deliveryAddress.trim(),
          paymentMethod,
          payment.paymentStatus,
          shipment.trackingCode,
          JSON.stringify(splitInfo)
        ]
      );

      // 4. Split Order Items into WAREHOUSE vs MANUFACTURING + generate JSON coordinate maps
      for (const item of cart.items) {
        const queue = item.isCustomizable ? 'MANUFACTURING' : 'WAREHOUSE';
        let mfgMap = '';
        if (item.isCustomizable) {
          mfgMap = JSON.stringify(
            AssetStorageService.compileManufacturingOutput({
              productId: item.productId,
              baseShape: item.baseShape,
              selectedOptions: item.selectedOptions,
              previewImage: item.previewImage
            })
          );
        }
        await run(
          `INSERT INTO OrderItems (orderId, productId, quantity, customization, unitPrice, fulfillmentQueue, manufacturingMap)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            ordRes.lastID,
            item.productId,
            item.quantity,
            JSON.stringify(item.selectedOptions),
            item.unitPrice,
            queue,
            mfgMap
          ]
        );
      }

      // 5. Clear cart
      await run('DELETE FROM CartItems WHERE userId = ?', [user.userId]);

      return {
        orderId: ordRes.lastID,
        status: initialStatus,
        paymentStatus: payment.paymentStatus,
        trackingCode: shipment.trackingCode,
        totalPrice: cart.total,
        fulfillmentSplit: splitInfo
      };
    });

    EmailService.sendOrderConfirmation(user.email, orderResult);
    return orderResult;
  }

  // --- Order Tracking & Cancellation ---
  static async getOrdersByUser(userId) {
    const orders = await all('SELECT * FROM Orders WHERE userId = ? ORDER BY orderId DESC', [userId]);
    for (const o of orders) {
      o.fulfillmentSplit = JSON.parse(o.fulfillmentSplit || '{}');
      o.items = await all(
        `SELECT oi.*, p.name, p.imageEmoji, p.isCustomizable
         FROM OrderItems oi
         JOIN Products p ON oi.productId = p.productId
         WHERE oi.orderId = ?`,
        [o.orderId]
      );
      o.items.forEach((i) => {
        i.customization = JSON.parse(i.customization || '{}');
      });
    }
    return orders;
  }

  static async getAllOrders() {
    const orders = await all(
      `SELECT o.*, u.name AS customerName, u.email AS customerEmail
       FROM Orders o
       JOIN Users u ON o.userId = u.userId
       ORDER BY o.orderId DESC`
    );
    for (const o of orders) {
      o.fulfillmentSplit = JSON.parse(o.fulfillmentSplit || '{}');
      o.items = await all(
        `SELECT oi.*, p.name, p.imageEmoji, p.isCustomizable
         FROM OrderItems oi
         JOIN Products p ON oi.productId = p.productId
         WHERE oi.orderId = ?`,
        [o.orderId]
      );
    }
    return orders;
  }

  static async cancelOrder(userId, orderId) {
    return runInTransaction(async () => {
      const order = await get('SELECT * FROM Orders WHERE orderId = ? AND userId = ?', [orderId, userId]);
      if (!order) throw new Error('Order not found');
      if (!CANCELLABLE_STATUSES.includes(order.status)) {
        throw new Error(`Order cannot be cancelled once it is ${order.status}`);
      }

      const items = await all('SELECT * FROM OrderItems WHERE orderId = ?', [orderId]);
      for (const item of items) {
        await run('UPDATE Products SET stock = stock + ? WHERE productId = ?', [item.quantity, item.productId]);
      }

      await run('UPDATE Orders SET status = ? WHERE orderId = ?', [OrderStatus.CANCELLED, orderId]);
      return { orderId, status: OrderStatus.CANCELLED, stockRestored: true };
    });
  }

  static async updateOrderStatus(orderId, newStatus) {
    if (!Object.values(OrderStatus).includes(newStatus)) {
      throw new Error(`Invalid OrderStatus: ${newStatus}`);
    }
    const order = await get(
      `SELECT o.*, u.email FROM Orders o JOIN Users u ON o.userId = u.userId WHERE o.orderId = ?`,
      [orderId]
    );
    if (!order) throw new Error('Order not found');

    await run('UPDATE Orders SET status = ? WHERE orderId = ?', [newStatus, orderId]);
    if (newStatus === OrderStatus.SHIPPED) {
      ShippingService.syncStatus(order.trackingCode, 'IN_TRANSIT');
    }
    EmailService.sendStatusUpdate(order.email, orderId, newStatus);
    return { orderId, status: newStatus };
  }

  // --- Customer Support Requests ---
  static async createRequest({ userId, orderId = null, subject, message }) {
    const res = await run(
      `INSERT INTO CustomerRequests (userId, orderId, subject, message, status)
       VALUES (?, ?, ?, ?, 'OPEN')`,
      [userId, orderId || null, subject.trim(), message.trim()]
    );
    return get('SELECT * FROM CustomerRequests WHERE requestId = ?', [res.lastID]);
  }

  static async getUserRequests(userId) {
    return all('SELECT * FROM CustomerRequests WHERE userId = ? ORDER BY requestId DESC', [userId]);
  }

  static async getAllRequests() {
    return all(
      `SELECT cr.*, u.name AS customerName, u.email AS customerEmail
       FROM CustomerRequests cr
       JOIN Users u ON cr.userId = u.userId
       ORDER BY cr.requestId DESC`
    );
  }

  static async resolveRequest(requestId, reply) {
    await run(
      `UPDATE CustomerRequests SET status = 'RESOLVED', adminReply = ? WHERE requestId = ?`,
      [reply.trim(), requestId]
    );
    return get('SELECT * FROM CustomerRequests WHERE requestId = ?', [requestId]);
  }

  // --- Sales Report (Admin) ---
  static async getSalesReport(startDate, endDate) {
    let sql = `
      SELECT o.orderId, o.orderDate, o.status, o.totalPrice, o.paymentMethod, o.paymentStatus, u.name AS customerName
      FROM Orders o
      JOIN Users u ON o.userId = u.userId
      WHERE o.status != 'CANCELLED'
    `;
    const params = [];
    if (startDate) {
      sql += ' AND date(o.orderDate) >= date(?)';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND date(o.orderDate) <= date(?)';
      params.push(endDate);
    }
    sql += ' ORDER BY o.orderDate DESC';
    const orders = await all(sql, params);
    const totalRevenue = Number(orders.reduce((s, o) => s + Number(o.totalPrice), 0).toFixed(2));
    return { totalOrders: orders.length, totalRevenue, orders };
  }
}

module.exports = CartAndOrderModel;
