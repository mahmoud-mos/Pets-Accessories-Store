class PetType {
  constructor({ petTypeId = null, name, products = [] }) {
    this.petTypeId = petTypeId;
    this.name = name;
    this._products = products;
  }

  getProducts() {
    return this._products;
  }
}

module.exports = PetType;
