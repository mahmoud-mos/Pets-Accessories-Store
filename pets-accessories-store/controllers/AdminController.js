const ProductCatalogModel = require('../models/ProductCatalogModel');
const CustomizationModel = require('../models/CustomizationModel');
const CartAndOrderModel = require('../models/CartAndOrderModel');
const UserModel = require('../models/UserModel');

class AdminController {
  static async addProduct(req, res) {
    try {
      const { name, price, stock } = req.body;
      if (!name || price === undefined || Number(price) < 0 || Number(stock) < 0) {
        return res.status(400).json({ error: 'Valid product name, non-negative price, and stock are required.' });
      }
      const product = await ProductCatalogModel.addProduct(req.body);
      res.status(201).json({ product });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async editProduct(req, res) {
    try {
      const product = await ProductCatalogModel.editProduct(req.params.id, req.body);
      res.json({ product });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async deleteProduct(req, res) {
    try {
      const deleted = await ProductCatalogModel.deleteProduct(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Product not found' });
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async updateCustomizationOption(req, res) {
    try {
      const updated = await CustomizationModel.updateOption(req.params.id, req.body);
      res.json({ option: updated });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async listOrders(req, res) {
    try {
      const orders = await CartAndOrderModel.getAllOrders();
      res.json({ orders });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async updateOrderStatus(req, res) {
    try {
      const result = await CartAndOrderModel.updateOrderStatus(req.params.orderId, req.body.status);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async listUsers(req, res) {
    try {
      const users = await UserModel.listAllUsers();
      res.json({ users });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async updateUser(req, res) {
    try {
      const user = await UserModel.adminUpdateUser(req.params.userId, req.body);
      res.json({ user: user.toPublicJSON() });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async listRequests(req, res) {
    try {
      const requests = await CartAndOrderModel.getAllRequests();
      res.json({ requests });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static async resolveRequest(req, res) {
    try {
      const { reply } = req.body;
      if (!reply || !reply.trim()) return res.status(400).json({ error: 'Resolution reply is required.' });
      const updated = await CartAndOrderModel.resolveRequest(req.params.requestId, reply);
      res.json({ request: updated });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async getReports(req, res) {
    try {
      const { type = 'sales', startDate, endDate } = req.query;
      if (type === 'stock') {
        const stock = await ProductCatalogModel.getStockReport();
        return res.json({ type: 'stock', records: stock });
      }
      const sales = await CartAndOrderModel.getSalesReport(startDate, endDate);
      return res.json({ type: 'sales', ...sales });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = AdminController;
