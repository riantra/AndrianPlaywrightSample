const { BasePage } = require('./BasePage');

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

  /**
   * Navigate directly to the cart page.
   */
  async navigate() {
    await super.navigate('cart.html');
  }

  /**
   * Return the list of product names displayed in the cart.
   */
  async getCartProductNames() {
    return await this.productNames.allTextContents();
  }

  /**
   * Click the Checkout button from cart page.
   */
  async clickCheckout() {
    await this.checkoutButton.click();
  }

  /**
   * Click Continue Shopping button from cart page.
   */
  async clickContinueShopping() {
    await this.continueShoppingButton.click();
  }

  /**
   * Return number of cart items rendered on the cart page.
   */
  async getCartItemCount() {
    return await this.cartItems.count();
  }
}

module.exports = { CartPage };
