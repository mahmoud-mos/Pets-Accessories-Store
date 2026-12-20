const ProductCatalogModel = require('../models/ProductCatalogModel');
const CustomizationModel = require('../models/CustomizationModel');
const CartAndOrderModel = require('../models/CartAndOrderModel');
const { sanitizeCustomText } = require('./CustomizationController');

class CartAndOrderController {
  static async getCart(req, res) {
    try {
      const cart = await CartAndOrderModel.getCart(req.session.user.userId);
      res.json(cart);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async addToCart(req, res) {
    try {
      const { productId, quantity = 1, selectedOptions = {}, previewImage = '' } = req.body;
      const product = await ProductCatalogModel.findById(productId);
      if (!product) return res.status(404).json({ error: 'Product not found' });

      let unitPrice = product.price;
      if (product.isCustomizable) {
        const catalog = await CustomizationModel.getOptionCatalogMap();
        if (selectedOptions.text) {
          const clean = sanitizeCustomText(selectedOptions.text);
          if (clean.length > (catalog.textConfig?.maxLength || 16)) {
            return res.status(400).json({ error: 'Custom text exceeds maximum allowed length.' });
          }
          selectedOptions.text = clean;
        }
        unitPrice = product.calculatePrice(selectedOptions, catalog);
      }

      const cart = await CartAndOrderModel.addToCart({
        userId: req.session.user.userId,
        productId,
        quantity,
        selectedOptions,
        unitPrice,
        previewImage
      });
      res.status(201).json(cart);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async updateCartItem(req, res) {
    try {
      const cart = await CartAndOrderModel.updateCartQuantity(
        req.session.user.userId,
        req.params.cartItemId,
        req.body.quantity
      );
      res.json(cart);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async removeCartItem(req, res) {
    try {
      const cart = await CartAndOrderModel.removeCartItem(req.session.user.userId, req.params.cartItemId);
      res.json(cart);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async checkout(req, res) {
    try {
      const { deliveryAddress, paymentMethod = 'COD', paymentToken = '', simulateFailure = false } = req.body;
      const order = await CartAndOrderModel.checkout({
        user: req.session.user,
        deliveryAddress,
        paymentMethod,
        paymentToken,
        simulateFailure
      });
      res.status(201).json({ order });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async getMyOrders(req, res) {
    try {
      const orders = await CartAndOrderModel.getOrdersByUser(req.session.user.userId);
      res.json({ orders });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async cancelOrder(req, res) {
    try {
      const result = await CartAndOrderModel.cancelOrder(req.session.user.userId, req.params.orderId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async submitRequest(req, res) {
    try {
      const { orderId, subject, message } = req.body;
      if (!subject || !subject.trim() || !message || !message.trim()) {
        return res.status(400).json({ error: 'Subject and message are required.' });
      }
      const created = await CartAndOrderModel.createRequest({
        userId: req.session.user.userId,
        orderId,
        subject,
        message
      });
      res.status(201).json({ request: created });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async getMyRequests(req, res) {
    try {
      const requests = await CartAndOrderModel.getUserRequests(req.session.user.userId);
      res.json({ requests });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = CartAndOrderController;
