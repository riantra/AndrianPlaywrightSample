const itemData = require('./item.json');

module.exports = Object.entries(itemData['product-names'] ?? {})
  .sort(([a], [b]) => parseInt(a.split('-')[1], 10) - parseInt(b.split('-')[1], 10))
  .map(([, product]) => product);

