/**
 * Base User Class + Customer & Admin Subclasses (Phase 2 Class Diagram)
 */
class User {
  constructor({ userId = null, name, email, passwordHash = '', phone = '', role = 'CUSTOMER' }) {
    this.userId = userId;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
    this.phone = phone;
    this.role = role;
  }

  login(email, pwd, verifierFn) {
    return this.email === email && verifierFn(pwd, this.passwordHash);
  }

  logout(session) {
    if (session) session.destroy();
  }

  updateProfile(name, phone) {
    if (!name || !name.trim()) return false;
    this.name = name.trim();
    if (phone !== undefined) this.phone = phone;
    return true;
  }

  toPublicJSON() {
    return {
      userId: this.userId,
      name: this.name,
      email: this.email,
      phone: this.phone,
      role: this.role
    };
  }
}

class Customer extends User {
  constructor(props) {
    super({ ...props, role: 'CUSTOMER' });
    this.deliveryAddress = props.deliveryAddress || '';
  }

  register() {
    return Boolean(this.name && this.email && this.passwordHash);
  }

  addToCart(product, qty = 1, selectedOptions = {}) {
    if (!product || !product.isAvailable(qty)) return null;
    const CartItem = require('./CartItem');
    return new CartItem({
      productId: product.productId,
      quantity: qty,
      selectedOptions,
      unitPrice: product.calculatePrice(selectedOptions)
    });
  }

  placeOrder(method, items, deliveryAddress) {
    const Order = require('./Order');
    const order = new Order({
      userId: this.userId,
      deliveryAddress: deliveryAddress || this.deliveryAddress,
      paymentMethod: method,
      items
    });
    order.calculateTotal();
    return order;
  }

  cancelOrder(order) {
    return order.cancel();
  }

  trackOrder(order) {
    return order;
  }

  submitRequest(subject, msg, orderId = null) {
    const CustomerRequest = require('./CustomerRequest');
    const req = new CustomerRequest({ userId: this.userId, orderId, subject, message: msg });
    req.submit();
    return req;
  }

  saveDesign(opts) {
    return Boolean(opts && typeof opts === 'object');
  }

  toPublicJSON() {
    return { ...super.toPublicJSON(), deliveryAddress: this.deliveryAddress };
  }
}

class Admin extends User {
  constructor(props) {
    super({ ...props, role: 'ADMIN' });
  }

  addProduct(product) {
    return Boolean(product && product.name && product.price >= 0);
  }

  editProduct(product) {
    return Boolean(product && product.productId);
  }

  deleteProduct(id) {
    return Boolean(id);
  }

  updateOrderStatus(order, status) {
    return order.updateStatus(status);
  }

  resolveRequest(request, reply) {
    request.resolve(reply);
    return true;
  }
}

module.exports = { User, Customer, Admin };
