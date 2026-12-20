class CustomizationOption {
  constructor({ optionId = null, name, optionType, values, extraPrice = 0 }) {
    this.optionId = optionId;
    this.name = name;
    this.optionType = optionType;
    this.values = typeof values === 'string' ? JSON.parse(values) : values;
    this.extraPrice = Number(extraPrice);
  }
}

module.exports = CustomizationOption;
