const { OrderStatus, CANCELLABLE_STATUSES } = require('./OrderStatus');

class Order {
  constructor({
    orderId = null,
    userId = null,
    orderDate = new Date().toISOString(),
    status = OrderStatus.PENDING_PAYMENT,
    totalPrice = 0,
    deliveryAddress = '',
    paymentMethod = 'COD',
    paymentStatus = 'PENDING',
    trackingCode = '',
    items = []
  }) {
    this.orderId = orderId;
    this.userId = userId;
    this.orderDate = orderDate;
    this.status = status;
    this.totalPrice = Number(totalPrice);
    this.deliveryAddress = deliveryAddress;
    this.paymentMethod = paymentMethod;
    this.paymentStatus = paymentStatus;
    this.trackingCode = trackingCode;
    this.items = items;
  }

  calculateTotal() {
    this.totalPrice = Number(
      this.items.reduce((sum, item) => sum + item.getSubtotal(), 0).toFixed(2)
    );
    return this.totalPrice;
  }

  cancel() {
    if (!CANCELLABLE_STATUSES.includes(this.status)) {
      return false;
    }
    this.status = OrderStatus.CANCELLED;
    return true;
  }

  updateStatus(newStatus) {
    if (!Object.values(OrderStatus).includes(newStatus)) {
      throw new Error(`Invalid OrderStatus: ${newStatus}`);
    }
    this.status = newStatus;
    return true;
  }
}

module.exports = Order;
