const UserModel = require('../models/UserModel');

class AuthController {
  // RBAC Middleware: require any logged-in user
  static requireAuth(req, res, next) {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    next();
  }

  // RBAC Middleware: require Admin role
  static requireAdmin(req, res, next) {
    if (!req.session || !req.session.user || req.session.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Administrator privileges required.' });
    }
    next();
  }

  static async register(req, res) {
    try {
      const { name, email, password, phone, deliveryAddress } = req.body;
      if (!name || !email || !password || password.length < 6) {
        return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
      }
      const customer = await UserModel.createCustomer({ name, email, password, phone, deliveryAddress });
      req.session.user = customer.toPublicJSON();
      res.status(201).json({ user: req.session.user });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;
      const user = await UserModel.verifyCredentials(email || '', password || '');
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      req.session.user = user.toPublicJSON();
      res.json({ user: req.session.user });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  static logout(req, res) {
    req.session.destroy(() => {
      res.json({ message: 'Logged out successfully.' });
    });
  }

  static me(req, res) {
    res.json({ user: req.session?.user || null });
  }

  static async updateProfile(req, res) {
    try {
      const updated = await UserModel.updateProfile(req.session.user.userId, req.body);
      req.session.user = updated.toPublicJSON();
      res.json({ user: req.session.user });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = AuthController;
