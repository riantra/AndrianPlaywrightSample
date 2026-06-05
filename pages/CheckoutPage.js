const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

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

    // Step 2: Overview
    this.finishButton = page.locator('[data-test="finish"]');
    this.inventoryItemNames = page.locator('.inventory_item_name');
    this.totalPriceLabel = page.locator('.summary_total_label');

    // Step 3: Complete
    this.completeHeader = page.locator('.complete-header');
    this.backHomeButton = page.locator('[data-test="back-to-products"]');
  }

  async fillInformation(firstName, lastName, postalCode) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
    await this.continueButton.click();
  }

  async getCheckoutProductNames() {
    return await this.inventoryItemNames.allTextContents();
  }

  async finishCheckout() {
    await this.finishButton.click();
  }

  async getCompletionMessage() {
    return await this.completeHeader.textContent();
  }
}

module.exports = { CheckoutPage };
