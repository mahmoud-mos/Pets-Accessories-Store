/**
 * Mock Transactional Email Service (SMTP / Resend)
 */
class EmailService {
  static sendOrderConfirmation(email, order) {
    console.log(`[EmailService] Sent Order #${order.orderId} confirmation ($${order.totalPrice}) to ${email}`);
  }

  static sendStatusUpdate(email, orderId, status) {
    console.log(`[EmailService] Sent status update (${status}) for Order #${orderId} to ${email}`);
  }
}

module.exports = EmailService;
