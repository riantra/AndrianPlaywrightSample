const { test, expect } = require('@playwright/test');
const { LoginPage }    = require('../../pages/LoginPage');
const { InventoryPage } = require('../../pages/InventoryPage');
const users = require('../../data/users.json');
const itemData = require('../../data/item.json');

const EXPECTED_PRODUCTS = Object.entries(itemData['product-names'] ?? {})
  .sort(([a], [b]) => parseInt(a.split('-')[1], 10) - parseInt(b.split('-')[1], 10))
  .map(([, product]) => product);

// ─────────────────────────────────────────────────────────────────────────────
// Existing: Login-related visual checks
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Visual Checks', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.navigate();
  });

  test('TS-006 Verify login and UI issues', async ({ page }) => {
    const { username, password } = users.problem_user;
    await loginPage.login(username, password);
    await loginPage.verifyInventoryPage();
    await loginPage.captureInventorySnapshot({ shouldMatch: false });
  });

  test('TS-008 Verify login and Visual issues', async ({ page }) => {
    const { username, password } = users.visual_user;
    await loginPage.login(username, password);
    await loginPage.verifyInventoryPage();
    await loginPage.captureInventorySnapshot({ shouldMatch: false });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// New: Inventory Page functional tests (standard_user)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Inventory Page', () => {
  let inventoryPage;

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    const { username, password } = users.standard_user;
    await loginPage.loginAndWaitForInventory(username, password);
    inventoryPage = new InventoryPage(page);
  });

  // ── Product Data ─────────────────────────────────────────────────────────

  test('TS-010 Verify the name of each product has a correct name', async () => {
    const names = await inventoryPage.getAllProductNames();

    expect(names).toHaveLength(EXPECTED_PRODUCTS.length);
    for (const product of EXPECTED_PRODUCTS) {
      expect(names).toContain(product.name);
    }
  });

  test('TS-011 Verify the price of each product has a correct price format', async () => {
    const prices = await inventoryPage.getAllProductPriceTexts();

    for (const price of prices) {
      // Must match format: $XX.XX (e.g. $9.99, $29.99)
      expect(price).toMatch(/^\$\d+\.\d{2}$/);
    }
    // Also assert each expected price exists in the list
    for (const product of EXPECTED_PRODUCTS) {
      expect(prices).toContain(product.price);
    }
  });

  test('TS-012 Verify the description of each product has correct details', async () => {
    for (const product of EXPECTED_PRODUCTS) {
      const description = await inventoryPage.getProductDescription(product.name);
      expect(description.trim()).toBe(product.description);
    }
  });

  // ── Sorting ───────────────────────────────────────────────────────────────

  test('TS-013 Verify Name (A to Z) sorting', async () => {
    await inventoryPage.selectSortOption('az');
    const names  = await inventoryPage.getAllProductNames();
    const sorted = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(sorted);
  });

  test('TS-014 Verify Name (Z to A) sorting', async () => {
    await inventoryPage.selectSortOption('za');
    const names  = await inventoryPage.getAllProductNames();
    const sorted = [...names].sort((a, b) => b.localeCompare(a));
    expect(names).toEqual(sorted);
  });

  test('TS-015 Verify Price (low to high) sorting', async () => {
    await inventoryPage.selectSortOption('lohi');
    const prices = await inventoryPage.getAllProductPrices();
    for (let i = 0; i < prices.length - 1; i++) {
      expect(prices[i]).toBeLessThanOrEqual(prices[i + 1]);
    }
  });

  test('TS-016 Verify Price (high to low) sorting', async () => {
    await inventoryPage.selectSortOption('hilo');
    const prices = await inventoryPage.getAllProductPrices();
    for (let i = 0; i < prices.length - 1; i++) {
      expect(prices[i]).toBeGreaterThanOrEqual(prices[i + 1]);
    }
  });

  test('TS-017 Verify sorting persists on page refresh', async ({ page }) => {
    await inventoryPage.selectSortOption('za');
    const namesBefore = await inventoryPage.getAllProductNames();

    await page.reload();
    await inventoryPage.inventoryContainer.waitFor({ state: 'visible' });

    const namesAfter = await inventoryPage.getAllProductNames();
    const sortedAZ = [...namesAfter].sort((a, b) => a.localeCompare(b));
    expect(namesAfter).toEqual(sortedAZ);
    expect(namesAfter).not.toEqual(namesBefore);
  });

  // ── Navigation → PDP ─────────────────────────────────────────────────────

  test('TS-018 Verify the user is redirected to the PDP of each product', async ({ page }) => {
    for (const product of EXPECTED_PRODUCTS) {
      await inventoryPage.clickProductName(product.name);

      await expect(page).toHaveURL(/inventory-item\.html/);
      await expect(page.locator('.inventory_details_name')).toHaveText(product.name);

      await page.goBack();
      await inventoryPage.inventoryContainer.waitFor({ state: 'visible' });
    }
  });

  // ── Cart ─────────────────────────────────────────────────────────────────

  test('TS-019 Verify the functionality of add to cart button', async () => {
    const productName = EXPECTED_PRODUCTS[0].name;

    expect(await inventoryPage.getCartBadgeCount()).toBe(0);

    await inventoryPage.addProductToCart(productName);

    expect(await inventoryPage.getCartBadgeCount()).toBe(1);
    await expect(await inventoryPage.isRemoveButtonVisible(productName)).toBeVisible();
  });

  test('TS-020 Verify the functionality of Remove button after adding a product to the cart', async () => {
    const productName = EXPECTED_PRODUCTS[0].name;

    await inventoryPage.addProductToCart(productName);
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);

    await inventoryPage.removeProductFromCart(productName);

    expect(await inventoryPage.getCartBadgeCount()).toBe(0);
    await expect(await inventoryPage.isAddToCartButtonVisible(productName)).toBeVisible();
  });

  // ── Burger Menu ───────────────────────────────────────────────────────────

  test('TS-021 Verify the burger menu functionality', async () => {
    // Open
    await inventoryPage.openBurgerMenu();
    await expect(inventoryPage.allItemsLink).toBeVisible();
    await expect(inventoryPage.aboutLink).toBeVisible();
    await expect(inventoryPage.logoutLink).toBeVisible();
    await expect(inventoryPage.resetAppStateLink).toBeVisible();

    // Close
    await inventoryPage.closeBurgerMenu();
    await expect(inventoryPage.allItemsLink).not.toBeVisible();
  });

  test('TS-022 Verify functionality of side menu label "All Items"', async ({ page }) => {
    await inventoryPage.openBurgerMenu();
    await inventoryPage.clickAllItems();

    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.inventoryContainer).toBeVisible();
  });

  test('TS-023 Verify functionality of side menu label "About"', async ({ page }) => {
    await inventoryPage.openBurgerMenu();
    await inventoryPage.clickAbout();

    await expect(page).toHaveURL(/saucelabs\.com/);
  });

  test('TS-024 Verify functionality of side menu label "Logout"', async ({ page }) => {
    await inventoryPage.openBurgerMenu();
    await inventoryPage.clickLogout();

    await expect(page.locator('#login-button')).toBeVisible();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TS-025 Verify functionality of side menu label "Reset App State"', async ({ page }) => {
    // Add two products to cart
    await inventoryPage.addProductToCart(EXPECTED_PRODUCTS[0].name);
    await inventoryPage.addProductToCart(EXPECTED_PRODUCTS[1].name);
    expect(await inventoryPage.getCartBadgeCount()).toBe(2);

    // Reset via side menu
    await inventoryPage.openBurgerMenu();
    await inventoryPage.clickResetAppState();
    await inventoryPage.closeBurgerMenu();
    await page.reload();
    await inventoryPage.inventoryContainer.waitFor({ state: 'visible' });

    // Cart badge should be gone and Add to Cart buttons restored
    expect(await inventoryPage.getCartBadgeCount()).toBe(0);
    await expect(await inventoryPage.isAddToCartButtonVisible(EXPECTED_PRODUCTS[0].name)).toBeVisible();
    await expect(await inventoryPage.isAddToCartButtonVisible(EXPECTED_PRODUCTS[1].name)).toBeVisible();
  });

  // ── Cart Icon ────────────────────────────────────────────────────────────

  test('TS-026 Verify functionality of the cart icon', async ({ page }) => {
    await inventoryPage.goToCart();
    await expect(page).toHaveURL(/cart\.html/);
  });
});
