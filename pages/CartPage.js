const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

/**
 * CartPage.js
 * Handles actions on the shopping cart page.
 */
class CartPage extends BasePage {
  constructor(page) {
    super(page);
    this.cartItems = page.locator('.cart_item');
    this.productNames = page.locator('.inventory_item_name');
    this.checkoutButton = page.locator('[data-test="checkout"]');
    this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
  }

  async navigate() {
    await super.navigate('cart.html');
  }

  async getCartProductNames() {
    return await this.productNames.allTextContents();
  }

  async clickCheckout() {
    await this.checkoutButton.click();
  }

  async clickContinueShopping() {
    await this.continueShoppingButton.click();
  }

  async getCartItemCount() {
    return await this.cartItems.count();
  }
}

module.exports = { CartPage };
