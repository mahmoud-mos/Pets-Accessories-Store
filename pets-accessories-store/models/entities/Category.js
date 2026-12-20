class Category {
  constructor({ categoryId = null, name, products = [] }) {
    this.categoryId = categoryId;
    this.name = name;
    this._products = products;
  }

  getProducts() {
    return this._products;
  }
}

module.exports = Category;
