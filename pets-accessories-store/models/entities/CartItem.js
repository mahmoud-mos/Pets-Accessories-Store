class CartItem {
  constructor({ cartItemId = null, userId = null, productId, quantity = 1, selectedOptions = '{}', unitPrice = 0, previewImage = '' }) {
    this.cartItemId = cartItemId;
    this.userId = userId;
    this.productId = productId;
    this.quantity = Number(quantity);
    this.selectedOptions = typeof selectedOptions === 'string' ? selectedOptions : JSON.stringify(selectedOptions);
    this.unitPrice = Number(unitPrice);
    this.previewImage = previewImage;
  }

  updateQuantity(qty) {
    if (qty < 1) throw new Error('Quantity must be at least 1');
    this.quantity = Number(qty);
  }

  getSubtotal() {
    return Number((this.unitPrice * this.quantity).toFixed(2));
  }
}

module.exports = CartItem;
