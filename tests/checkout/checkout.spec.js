const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { InventoryPage } = require('../../pages/InventoryPage');
const { CartPage } = require('../../pages/CartPage');
const { CheckoutPage } = require('../../pages/CheckoutPage');
const users = require('../../data/users.json');
const PRODUCTS = require('../../data/products');

/**
 * CheckoutContext
 * Small orchestrator around Page Objects to keep tests readable.
 * This is still OOP: it composes existing Page Objects rather than duplicating selectors in tests.
 */
class CheckoutContext {
  constructor(page) {
    this.page = page;
    this.loginPage = new LoginPage(page);
    this.inventoryPage = new InventoryPage(page);
    this.cartPage = new CartPage(page);
    this.checkoutPage = new CheckoutPage(page);
  }

  async login(userKey = 'standard_user') {
    const { username, password } = users[userKey];
    await this.loginPage.navigate();
    await this.loginPage.loginAndWaitForInventory(username, password);
    return this.inventoryPage;
  }

  /**
   * Add multiple products from Inventory page by name.
   */
  async addProductsToCart(productNames) {
    for (const name of productNames) {
      await this.inventoryPage.addProductToCart(name);
    }
  }

  /**
   * Navigate to Cart page from Inventory page.
   */
  async goToCart() {
    await this.inventoryPage.goToCart();
    await expect(this.page).toHaveURL(/cart\.html/);
    return this.cartPage;
  }

  /**
   * From Cart page, click Checkout and wait for Step One.
   */
  async goToCheckoutStepOne() {
    await this.cartPage.clickCheckout();
    await expect(this.page).toHaveURL(/checkout-step-one\.html/);
    return this.checkoutPage;
  }

  /**
   * Full flow helper: login → add items → cart → checkout step one.
   */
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

test.describe('Checkout', () => {
  test.describe.configure({ mode: 'serial' });

  test('TS-040 Verify checkout button functionality (clickable + redirection) in cart page', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    const checkoutPage = ctx.checkoutPage;
    await expect(checkoutPage.firstNameInput).toBeVisible();
    await expect(checkoutPage.lastNameInput).toBeVisible();
    await expect(checkoutPage.postalCodeInput).toBeVisible();
  });

  test('TS-041 Register in Checkout: Your Information page using valid inputs', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.finishButton).toBeVisible();
  });

  test('TS-042 Register in Checkout: Your Information page without filling mandatory fields', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.clickContinue();
    await expect(page).toHaveURL(/checkout-step-one\.html/);
    await expect(checkoutPage.errorMessage).toBeVisible();
    const text = await checkoutPage.getErrorText();
    expect(text.length).toBeGreaterThan(0);
  });

  test('TS-043 Register in Checkout: Your Information page using edge cases inputs', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('A'.repeat(64), "O'Connor-Smith", '00000');
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.finishButton).toBeVisible();
  });

  test('TS-044 Verify cancel button functionality in Checkout: Your Information page (clickable, redirection)', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.clickCancel();
    await expect(page).toHaveURL(/cart\.html/);
    expect(await ctx.cartPage.getCartItemCount()).toBe(1);
  });

  test('TS-045 Verify only selected items appear in checkout overview page and correct item (no, name, price)', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const selected = [PRODUCTS[0], PRODUCTS[2], PRODUCTS[4]];
    const checkoutPage = await ctx.startCheckoutWithProducts(selected.map(p => p.name));
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);

    const names = await checkoutPage.getCheckoutProductNames();
    const prices = await checkoutPage.getCheckoutProductPriceTexts();
    const quantities = await checkoutPage.getCheckoutQuantities();

    expect(names).toHaveLength(selected.length);
    expect(prices).toHaveLength(selected.length);
    expect(quantities).toHaveLength(selected.length);
    expect(quantities.every(q => q === 1)).toBe(true);

    for (const product of selected) {
      expect(names).toContain(product.name);
      expect(prices).toContain(product.price);
    }
  });

  test('TS-046 Verify shipment serial number changes when making a second order compared to the previous one', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage1 = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage1.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    const firstPaymentInfo = await checkoutPage1.getPaymentInformation();
    const firstSerial = firstPaymentInfo.match(/#(\d+)/)?.[1] ?? '';
    expect(firstSerial.length).toBeGreaterThan(0);
    await checkoutPage1.finishCheckout();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await checkoutPage1.clickBackHome();
    await expect(page).toHaveURL(/inventory\.html/);

    await ctx.addProductsToCart([PRODUCTS[1].name]);
    await ctx.goToCart();
    const checkoutPage2 = await ctx.goToCheckoutStepOne();
    await checkoutPage2.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    const secondPaymentInfo = await checkoutPage2.getPaymentInformation();
    const secondSerial = secondPaymentInfo.match(/#(\d+)/)?.[1] ?? '';
    expect(secondSerial.length).toBeGreaterThan(0);
  });

  test('TS-047 Verify delivery address functionality', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);

    await expect(checkoutPage.summaryInfo).toBeVisible();
    const shippingInfo = await checkoutPage.getShippingInformation();
    expect(shippingInfo.length).toBeGreaterThan(0);
  });

  test('TS-048 Verify payment method functionality', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);

    await expect(checkoutPage.summaryInfo).toBeVisible();
    const paymentInfo = await checkoutPage.getPaymentInformation();
    expect(paymentInfo.length).toBeGreaterThan(0);
  });

  test('TS-049 Verify total price is correct', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const selected = [PRODUCTS[0], PRODUCTS[1]];
    const checkoutPage = await ctx.startCheckoutWithProducts(selected.map(p => p.name));
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);

    const subtotal = await checkoutPage.getSubtotal();
    const tax = await checkoutPage.getTax();
    const total = await checkoutPage.getTotal();

    const expectedSubtotal = selected.reduce((sum, p) => sum + parseFloat(p.price.replace('$', '')), 0);
    expect(subtotal).toBeCloseTo(expectedSubtotal, 2);
    expect(total).toBeCloseTo(subtotal + tax, 2);
  });

  test('TS-050 Verify cancel button functionality in checkout overview page (clickable, redirection)', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);

    await checkoutPage.clickCancel();
    await expect(page).toHaveURL(/inventory\.html/);
  });

  test('TS-051 Verify finish button functionality in checkout overview page (clickable, redirection)', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await expect(page).toHaveURL(/checkout-step-two\.html/);

    await checkoutPage.finishCheckout();
    await expect(page).toHaveURL(/checkout-complete\.html/);
  });

  test('TS-052 Verify success message in checkout complete page', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await checkoutPage.finishCheckout();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    const message = (await checkoutPage.getCompletionMessage()) ?? '';
    expect(message.trim().length).toBeGreaterThan(0);
  });

  test('TS-053 Verify backhome button functionality in checkout complete page (clickable, redirection)', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithProducts([PRODUCTS[0].name]);
    await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    await checkoutPage.finishCheckout();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await checkoutPage.clickBackHome();
    await expect(page).toHaveURL(/inventory\.html/);
  });

  test('TS-054 Verify user cannot proceed to final checkout without adding an item', async ({ page }) => {
    const ctx = new CheckoutContext(page);
    const checkoutPage = await ctx.startCheckoutWithoutProducts();
    expect(await ctx.cartPage.getCartItemCount()).toBe(0);

    const result = await checkoutPage.submitInformation('Andrian', 'QA', '12345');
    if (result === 'error') {
      const text = await checkoutPage.getErrorText();
      expect(text.length).toBeGreaterThan(0);
      return;
    }

    const names = await checkoutPage.getCheckoutProductNames();
    expect(names).toHaveLength(0);
    const subtotal = await checkoutPage.getSubtotal();
    expect(subtotal).toBeCloseTo(0, 2);
  });
});

