class OrderItem {
  constructor({ orderItemId = null, orderId = null, productId, quantity = 1, customization = '{}', unitPrice = 0, fulfillmentQueue = 'WAREHOUSE', manufacturingMap = '' }) {
    this.orderItemId = orderItemId;
    this.orderId = orderId;
    this.productId = productId;
    this.quantity = Number(quantity);
    this.customization = typeof customization === 'string' ? customization : JSON.stringify(customization);
    this.unitPrice = Number(unitPrice);
    this.fulfillmentQueue = fulfillmentQueue;
    this.manufacturingMap = manufacturingMap;
  }

  getSubtotal() {
    return Number((this.unitPrice * this.quantity).toFixed(2));
  }
}

module.exports = OrderItem;
