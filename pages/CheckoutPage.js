const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');
const { LoginPage } = require('./LoginPage');
const { InventoryPage } = require('./InventoryPage');
const { CartPage } = require('./CartPage');

/**
 * CheckoutPage.js
 * Handles all steps of the checkout process.
 */
class CheckoutPage extends BasePage {
  constructor(page) {
    super(page);
    
    // Step 1: Your Information
    this.firstNameInput = page.locator('[data-test="firstName"]');
    this.lastNameInput = page.locator('[data-test="lastName"]');
    this.postalCodeInput = page.locator('[data-test="postalCode"]');
    this.continueButton = page.locator('[data-test="continue"]');
    this.cancelButton = page.locator('[data-test="cancel"]');
    this.errorMessage = page.locator('[data-test="error"]');

    // Step 2: Overview
    this.finishButton = page.locator('[data-test="finish"]');
    this.summaryInfo = page.locator('.summary_info');
    this.summaryValueLabels = page.locator('.summary_value_label');
    this.subtotalLabel = page.locator('.summary_subtotal_label');
    this.taxLabel = page.locator('.summary_tax_label');
    this.inventoryItemNames = page.locator('.inventory_item_name');
    this.inventoryItemPrices = page.locator('.inventory_item_price');
    this.cartQuantities = page.locator('.cart_quantity');
    this.totalPriceLabel = page.locator('.summary_total_label');

    // Step 3: Complete
    this.completeHeader = page.locator('.complete-header');
    this.completeTitle = page.locator('.title');
    this.backHomeButton = page.locator('[data-test="back-to-products"]');
  }

  /**
   * Fill the checkout information form and submit (Step One → Step Two).
   */
  async fillInformation(firstName, lastName, postalCode) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
    await this.continueButton.click();
  }

  /**
   * Fill only the fields on the information form (no submit).
   */
  async fillInformationFields(firstName, lastName, postalCode) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  /**
   * Submit checkout information and report the outcome:
   * - returns "overview" when it reaches checkout-step-two.html
   * - returns "error" when an error banner is shown
   */
  async submitInformation(firstName, lastName, postalCode) {
    await this.fillInformationFields(firstName, lastName, postalCode);
    await this.continueButton.click();

    const result = await Promise.race([
      this.page
        .waitForURL(/checkout-step-two\.html/, { timeout: 5000 })
        .then(() => 'overview')
        .catch(() => null),
      this.errorMessage
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => 'error')
        .catch(() => null),
    ]);

    if (!result) {
      throw new Error('Checkout submission did not navigate to overview and did not show an error.');
    }

    return result;
  }

  /**
   * Click Continue button (Step One).
   */
  async clickContinue() {
    await this.continueButton.click();
  }

  /**
   * Click Cancel button (Step One or Step Two depending on current page).
   */
  async clickCancel() {
    await this.cancelButton.click();
  }

  /**
   * Return the visible error banner text (Step One).
   */
  async getErrorText() {
    return (await this.errorMessage.textContent()) ?? '';
  }

  /**
   * Return product names displayed in checkout overview (Step Two).
   */
  async getCheckoutProductNames() {
    return await this.inventoryItemNames.allTextContents();
  }

  /**
   * Return product price strings displayed in checkout overview (Step Two).
   */
  async getCheckoutProductPriceTexts() {
    return await this.inventoryItemPrices.allTextContents();
  }

  /**
   * Return quantities displayed in checkout overview (Step Two).
   */
  async getCheckoutQuantities() {
    const raw = await this.cartQuantities.allTextContents();
    return raw.map(v => parseInt(v.trim(), 10));
  }

  /**
   * Return payment method text displayed in checkout overview (Step Two).
   */
  async getPaymentInformation() {
    return (await this.summaryValueLabels.nth(0).textContent())?.trim() ?? '';
  }

  /**
   * Return shipping information text displayed in checkout overview (Step Two).
   */
  async getShippingInformation() {
    return (await this.summaryValueLabels.nth(1).textContent())?.trim() ?? '';
  }

  /**
   * Parse "Item total" value as number from overview (Step Two).
   */
  async getSubtotal() {
    const text = (await this.subtotalLabel.textContent()) ?? '';
    const match = text.match(/\$([\d.]+)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  /**
   * Parse "Tax" value as number from overview (Step Two).
   */
  async getTax() {
    const text = (await this.taxLabel.textContent()) ?? '';
    const match = text.match(/\$([\d.]+)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  /**
   * Parse "Total" value as number from overview (Step Two).
   */
  async getTotal() {
    const text = (await this.totalPriceLabel.textContent()) ?? '';
    const match = text.match(/\$([\d.]+)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  /**
   * Click Finish button on checkout overview (Step Two).
   */
  async finishCheckout() {
    await this.finishButton.click();
  }

  /**
   * Click Back Home button on checkout complete (Step Three).
   */
  async clickBackHome() {
    await this.backHomeButton.click();
  }

  /**
   * Return the main success header text on checkout complete (Step Three).
   */
  async getCompletionMessage() {
    return await this.completeHeader.textContent();
  }
}

/**
 * CheckoutContext
 * Small orchestrator around Page Objects to keep tests readable.
 * This is still OOP: it composes existing Page Objects rather than duplicating selectors in tests.
 */
class CheckoutContext {
  constructor(page, options = {}) {
    this.page = page;
    this.users = options.users;
    this.loginPage = new LoginPage(page);
    this.inventoryPage = new InventoryPage(page);
    this.cartPage = new CartPage(page);
    this.checkoutPage = new CheckoutPage(page);
  }

  async login(userKey = 'standard_user') {
    if (!this.users) {
      throw new Error('CheckoutContext requires users to be provided via new CheckoutContext(page, { users }).');
    }

    const credentials = this.users[userKey];
    if (!credentials) {
      throw new Error(`Unknown userKey "${userKey}" provided to CheckoutContext.login().`);
    }

    const { username, password } = credentials;
    await this.loginPage.navigate();
    await this.loginPage.loginAndWaitForInventory(username, password);
    return this.inventoryPage;
  }

  async addProductsToCart(productNames) {
    for (const name of productNames) {
      await this.inventoryPage.addProductToCart(name);
    }
  }

  async goToCart() {
    await this.inventoryPage.goToCart();
    await expect(this.page).toHaveURL(/cart\.html/);
    return this.cartPage;
  }

  async goToCheckoutStepOne() {
    await this.cartPage.clickCheckout();
    await expect(this.page).toHaveURL(/checkout-step-one\.html/);
    return this.checkoutPage;
  }

  async startCheckoutWithProducts(productNames, userKey = 'standard_user') {
    await this.login(userKey);
    await this.addProductsToCart(productNames);
    await this.goToCart();
    await this.goToCheckoutStepOne();
    return this.checkoutPage;
  }

  async startCheckoutWithoutProducts(userKey = 'standard_user') {
    await this.login(userKey);
    await this.goToCart();
    await this.goToCheckoutStepOne();
    return this.checkoutPage;
  }
}

module.exports = { CheckoutPage, CheckoutContext };
