/**
 * Mock Payment Gateway Adapter (Fawry / Stripe / Visa / COD)
 * PCI-DSS Compliant: never accepts or stores raw card numbers; only handles payment tokens.
 */
class PaymentService {
  static processPayment({ amount, method, token, simulateFailure = false }) {
    if (method === 'COD') {
      return { success: true, paymentStatus: 'COD_PENDING', transactionId: `COD-${Date.now()}` };
    }

    if (simulateFailure) {
      return { success: false, reason: 'Card declined by mock gateway' };
    }

    if (!token || !String(token).startsWith('tok_')) {
      return { success: false, reason: 'Invalid or missing tokenized payment credential' };
    }

    return {
      success: true,
      paymentStatus: 'PAID',
      gateway: method,
      transactionId: `TXN-${method}-${Date.now()}`,
      chargedAmount: amount
    };
  }
}

module.exports = PaymentService;
