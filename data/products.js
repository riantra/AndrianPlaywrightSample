const itemData = require('./item.json');

/**
 * Centralized product catalogue for tests.
 * Keeps product data in one place (data/item.json) and provides a stable array order.
 */
module.exports = Object.entries(itemData['product-names'] ?? {})
  .sort(([a], [b]) => parseInt(a.split('-')[1], 10) - parseInt(b.split('-')[1], 10))
  .map(([, product]) => product);
