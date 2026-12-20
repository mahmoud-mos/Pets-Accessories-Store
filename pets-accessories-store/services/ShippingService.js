/**
 * Mock Shipping API Adapter (Bosta / Aramex)
 */
class ShippingService {
  static createShipment({ address }) {
    const carrier = Math.random() > 0.5 ? 'BOSTA' : 'ARAMEX';
    const code = `${carrier}-${Math.floor(100000 + Math.random() * 900000)}`;
    return { carrier, trackingCode: code, destination: address, status: 'LABEL_CREATED' };
  }

  static syncStatus(trackingCode, status) {
    console.log(`[ShippingService] Synced ${trackingCode} -> ${status}`);
    return { trackingCode, status, syncedAt: new Date().toISOString() };
  }
}

module.exports = ShippingService;
