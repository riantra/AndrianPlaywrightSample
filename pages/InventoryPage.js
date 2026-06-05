const { BasePage } = require('./BasePage');

/**
 * InventoryPage.js
 * Handles product listing, sorting, cart, burger menu, and navigation.
 */
class InventoryPage extends BasePage {
  constructor(page) {
    super(page);

    // --- Product ---
    this.inventoryContainer  = page.locator('[data-test="inventory-container"]');
    this.productSortContainer = page.locator('.product_sort_container');
    this.inventoryItems      = page.locator('.inventory_item');
    this.productNames        = page.locator('.inventory_item_name');
    this.productPrices       = page.locator('.inventory_item_price');
    this.productDescriptions = page.locator('.inventory_item_desc');

    // --- Cart ---
    this.addToCartButtons  = page.getByRole('button', { name: /add to cart/i });
    this.shoppingCartLink  = page.locator('.shopping_cart_link');
    this.shoppingCartBadge = page.locator('.shopping_cart_badge');

    // --- Burger menu ---
    this.burgerMenuButton  = page.locator('#react-burger-menu-btn');
    this.burgerMenuClose   = page.locator('#react-burger-cross-btn');
    this.sideMenu          = page.locator('.bm-menu-wrap');

    // --- Side-menu links ---
    this.allItemsLink      = page.locator('#inventory_sidebar_link');
    this.aboutLink         = page.locator('#about_sidebar_link');
    this.logoutLink        = page.locator('#logout_sidebar_link');
    this.resetAppStateLink = page.locator('#reset_sidebar_link');
  }

  // ─── Navigation ──────────────────────────────────────────────────────────

  async navigate() {
    await super.navigate('inventory.html');
  }

  // ─── Sorting ─────────────────────────────────────────────────────────────

  async selectSortOption(option) {
    await this.productSortContainer.waitFor({ state: 'visible' });
    await this.productSortContainer.selectOption(option);
  }

  // ─── Product data ─────────────────────────────────────────────────────────

  async getAllProductNames() {
    return await this.productNames.allTextContents();
  }

  /** Returns raw price strings, e.g. ["$29.99", "$9.99"] */
  async getAllProductPriceTexts() {
    return await this.productPrices.allTextContents();
  }

  /** Returns parsed floats, e.g. [29.99, 9.99] */
  async getAllProductPrices() {
    const prices = await this.productPrices.allTextContents();
    return prices.map(p => parseFloat(p.replace('$', '')));
  }

  async getAllProductDescriptions() {
    return await this.productDescriptions.allTextContents();
  }

  /** Returns the description text for a single product by name. */
  async getProductDescription(productName) {
    const item = this.inventoryItems.filter({ hasText: productName });
    return (await item.locator('.inventory_item_desc').textContent()) ?? '';
  }

  /** Clicks the product name link → navigates to its PDP. */
  async clickProductName(productName) {
    await this.productNames.filter({ hasText: productName }).click();
  }

  // ─── Cart ────────────────────────────────────────────────────────────────

  async addProductToCart(productName) {
    const item = this.inventoryItems.filter({ hasText: productName });
    await item.getByRole('button', { name: /add to cart/i }).click();
  }

  async removeProductFromCart(productName) {
    const item = this.inventoryItems.filter({ hasText: productName });
    await item.getByRole('button', { name: /remove/i }).click();
  }

  removeButton(productName) {
    const item = this.inventoryItems.filter({ hasText: productName });
    return item.getByRole('button', { name: /remove/i });
  }

  addToCartButton(productName) {
    const item = this.inventoryItems.filter({ hasText: productName });
    return item.getByRole('button', { name: /add to cart/i });
  }

  async isRemoveButtonVisible(productName) {
    return this.removeButton(productName);
  }

  async isAddToCartButtonVisible(productName) {
    return this.addToCartButton(productName);
  }

  async getCartBadgeCount() {
    if (await this.shoppingCartBadge.isVisible()) {
      return parseInt(await this.shoppingCartBadge.textContent());
    }
    return 0;
  }

  async goToCart() {
    await this.shoppingCartLink.click();
  }

  // ─── Burger menu ─────────────────────────────────────────────────────────

  async openBurgerMenu() {
    await this.burgerMenuButton.click();
    await this.allItemsLink.waitFor({ state: 'visible' });
  }

  async closeBurgerMenu() {
    await this.burgerMenuClose.click();
    await this.allItemsLink.waitFor({ state: 'hidden' });
  }

  async clickAllItems() {
    await this.allItemsLink.click();
  }

  async clickAbout() {
    await this.aboutLink.click();
  }

  async clickLogout() {
    await this.logoutLink.click();
  }

  async clickResetAppState() {
    await this.resetAppStateLink.click();
  }
}

module.exports = { InventoryPage };
