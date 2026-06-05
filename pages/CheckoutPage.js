const { BasePage } = require('./BasePage');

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

  async fillInformation(firstName, lastName, postalCode) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
    await this.continueButton.click();
  }

  async fillInformationFields(firstName, lastName, postalCode) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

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

  async clickContinue() {
    await this.continueButton.click();
  }

  async clickCancel() {
    await this.cancelButton.click();
  }

  async getErrorText() {
    return (await this.errorMessage.textContent()) ?? '';
  }

  async getCheckoutProductNames() {
    return await this.inventoryItemNames.allTextContents();
  }

  async getCheckoutProductPriceTexts() {
    return await this.inventoryItemPrices.allTextContents();
  }

  async getCheckoutQuantities() {
    const raw = await this.cartQuantities.allTextContents();
    return raw.map(v => parseInt(v.trim(), 10));
  }

  async getPaymentInformation() {
    return (await this.summaryValueLabels.nth(0).textContent())?.trim() ?? '';
  }

  async getShippingInformation() {
    return (await this.summaryValueLabels.nth(1).textContent())?.trim() ?? '';
  }

  async getSubtotal() {
    const text = (await this.subtotalLabel.textContent()) ?? '';
    const match = text.match(/\$([\d.]+)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  async getTax() {
    const text = (await this.taxLabel.textContent()) ?? '';
    const match = text.match(/\$([\d.]+)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  async getTotal() {
    const text = (await this.totalPriceLabel.textContent()) ?? '';
    const match = text.match(/\$([\d.]+)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  async finishCheckout() {
    await this.finishButton.click();
  }

  async clickBackHome() {
    await this.backHomeButton.click();
  }

  async getCompletionMessage() {
    return await this.completeHeader.textContent();
  }
}

module.exports = { CheckoutPage };
