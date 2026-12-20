/**
 * <<enumeration>> OrderStatus (Phase 2 Class Diagram)
 */
const OrderStatus = Object.freeze({
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  CONFIRMED: 'CONFIRMED',
  IN_PRODUCTION: 'IN_PRODUCTION',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED'
});

const CANCELLABLE_STATUSES = [OrderStatus.PENDING_PAYMENT, OrderStatus.CONFIRMED];

module.exports = { OrderStatus, CANCELLABLE_STATUSES };
