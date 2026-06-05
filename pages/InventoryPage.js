const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

/**
 * InventoryPage.js
 * Handles product listing, sorting, and adding to cart.
 */
class InventoryPage extends BasePage {
  constructor(page) {
    super(page);
    this.inventoryContainer = page.locator('#inventory_container');
    this.productSortContainer = page.locator('[data-test="product_sort_container"]');
    this.inventoryItems = page.locator('.inventory_item');
    this.productNames = page.locator('.inventory_item_name');
    this.productPrices = page.locator('.inventory_item_price');
    this.addToCartButtons = page.getByRole('button', { name: 'ADD TO CART' });
    this.shoppingCartLink = page.locator('.shopping_cart_link');
    this.shoppingCartBadge = page.locator('.shopping_cart_badge');
  }

  async navigate() {
    await super.navigate('inventory.html');
  }

  async selectSortOption(option) {
    await this.productSortContainer.selectOption(option);
  }

  async getAllProductNames() {
    return await this.productNames.allTextContents();
  }

  async getAllProductPrices() {
    const prices = await this.productPrices.allTextContents();
    return prices.map(price => parseFloat(price.replace('$', '')));
  }

  async addProductToCart(productName) {
    const item = this.inventoryItems.filter({ hasText: productName });
    await item.getByRole('button', { name: 'ADD TO CART' }).click();
  }

  async getCartBadgeCount() {
    if (await this.shoppingCartBadge.isVisible()) {
      const count = await this.shoppingCartBadge.textContent();
      return parseInt(count);
    }
    return 0;
  }

  async goToCart() {
    await this.shoppingCartLink.click();
  }
}

module.exports = { InventoryPage };
