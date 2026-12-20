class CustomerRequest {
  constructor({ requestId = null, userId = null, orderId = null, subject, message, status = 'OPEN', adminReply = '', createdAt = new Date().toISOString() }) {
    this.requestId = requestId;
    this.userId = userId;
    this.orderId = orderId;
    this.subject = subject;
    this.message = message;
    this.status = status;
    this.adminReply = adminReply;
    this.createdAt = createdAt;
  }

  submit() {
    if (!this.subject || !this.message) return false;
    this.status = 'OPEN';
    return true;
  }

  resolve(reply) {
    this.adminReply = reply;
    this.status = 'RESOLVED';
  }
}

module.exports = CustomerRequest;
