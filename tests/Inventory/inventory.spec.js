const { test, expect } = require('@playwright/test');
const { LoginPage }    = require('../../pages/LoginPage');
const { InventoryPage } = require('../../pages/InventoryPage');
const { CartPage } = require('../../pages/CartPage');
const users = require('../../data/users.json');
const EXPECTED_PRODUCTS = require('../../data/products');


const testUsers = ['visual_user', 'problem_user', 'standard_user'];

test.describe('Visual Checks', () => {

  for (const userKey of testUsers) {
    test.describe(`Testing with: ${userKey}`, () => {
      let loginPage;
      test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        await loginPage.navigate();
        const { username, password } = users[userKey];
        await loginPage.login(username, password);
      });

      // ── UI Issues ────────────────────────────────────────────────────────────

      test(`TS-009 Verify login and UI issues - ${userKey}`, async () => {
        await loginPage.verifyInventoryPage();
        await loginPage.captureInventorySnapshot();
      });
    });

  }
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

  test('TS-017 Verify sorting resets to default after page refresh', async ({ page }) => {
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

  test('TS-027 Verify cart badge updates correctly when adding multiple different products', async () => {
    const products = EXPECTED_PRODUCTS.slice(0, 3);

    expect(await inventoryPage.getCartBadgeCount()).toBe(0);
    for (let i = 0; i < products.length; i++) {
      await inventoryPage.addProductToCart(products[i].name);
      expect(await inventoryPage.getCartBadgeCount()).toBe(i + 1);
    }
  });

  test('TS-028 Verify cart badge disappears when all products are removed', async () => {
    const products = EXPECTED_PRODUCTS.slice(0, 2);

    await inventoryPage.addProductToCart(products[0].name);
    await inventoryPage.addProductToCart(products[1].name);
    expect(await inventoryPage.getCartBadgeCount()).toBe(2);

    await inventoryPage.removeProductFromCart(products[0].name);
    await inventoryPage.removeProductFromCart(products[1].name);
    expect(await inventoryPage.getCartBadgeCount()).toBe(0);
    await expect(inventoryPage.shoppingCartBadge).toBeHidden();
  });

  test('TS-029 Verify cart contains the correct products after navigating to cart page', async ({ page }) => {
    const products = EXPECTED_PRODUCTS.slice(0, 3);

    for (const product of products) {
      await inventoryPage.addProductToCart(product.name);
    }
    expect(await inventoryPage.getCartBadgeCount()).toBe(products.length);

    await inventoryPage.goToCart();
    await expect(page).toHaveURL(/cart\.html/);

    const cartPage = new CartPage(page);
    const cartProductNames = await cartPage.getCartProductNames();
    expect(cartProductNames).toHaveLength(products.length);
    for (const product of products) {
      expect(cartProductNames).toContain(product.name);
    }
  });

  test('TS-030 Verify REMOVE button state persists after changing sort order', async () => {
    const product = EXPECTED_PRODUCTS[0];

    await inventoryPage.addProductToCart(product.name);
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);
    await expect(await inventoryPage.isRemoveButtonVisible(product.name)).toBeVisible();

    await inventoryPage.selectSortOption('hilo');
    await expect(await inventoryPage.isRemoveButtonVisible(product.name)).toBeVisible();
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);
  });

  test('TS-031 Verify cart state persists after navigating to PDP and back', async ({ page }) => {
    const product = EXPECTED_PRODUCTS[0];

    await inventoryPage.addProductToCart(product.name);
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);

    await inventoryPage.clickProductName(product.name);
    await expect(page).toHaveURL(/inventory-item\.html/);
    await expect(page.getByRole('button', { name: /remove/i })).toBeVisible();
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');

    await page.locator('#back-to-products').click();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(await inventoryPage.isRemoveButtonVisible(product.name)).toBeVisible();
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);
  });

  test('TS-032 Verify cart state persists after navigating to cart page and back', async ({ page }) => {
    const product = EXPECTED_PRODUCTS[0];

    await inventoryPage.addProductToCart(product.name);
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);

    await inventoryPage.goToCart();
    await expect(page).toHaveURL(/cart\.html/);

    await page.locator('[data-test="continue-shopping"]').click();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(await inventoryPage.isRemoveButtonVisible(product.name)).toBeVisible();
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);
  });

  test('TS-033 Verify all 4 sort options are available in the dropdown', async () => {
    const optionValues = await inventoryPage.productSortContainer.locator('option').evaluateAll(options =>
      options.map(option => option.value)
    );
    expect(optionValues).toHaveLength(4);
    expect(optionValues).toEqual(expect.arrayContaining(['az', 'za', 'lohi', 'hilo']));
  });

  test('TS-034 Verify selected sort option is reflected correctly in the dropdown UI', async () => {
    await inventoryPage.selectSortOption('hilo');
    await expect(inventoryPage.productSortContainer).toHaveValue('hilo');
  });

  test('TS-035 Verify "Back to Products" button on PDP returns to inventory page', async ({ page }) => {
    const product = EXPECTED_PRODUCTS[0];

    await inventoryPage.clickProductName(product.name);
    await expect(page).toHaveURL(/inventory-item\.html/);

    await page.locator('#back-to-products').click();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.inventoryContainer).toBeVisible();
  });

  test('TS-036 Verify Add to Cart button on PDP works and updates cart badge', async ({ page }) => {
    const product = EXPECTED_PRODUCTS[0];

    await inventoryPage.clickProductName(product.name);
    await expect(page).toHaveURL(/inventory-item\.html/);

    await page.getByRole('button', { name: /add to cart/i }).click();
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');
    await expect(page.getByRole('button', { name: /remove/i })).toBeVisible();
  });

  test('TS-037 Verify product added to cart on PDP shows REMOVE button on inventory page', async ({ page }) => {
    const product = EXPECTED_PRODUCTS[0];

    await inventoryPage.clickProductName(product.name);
    await expect(page).toHaveURL(/inventory-item\.html/);

    await page.getByRole('button', { name: /add to cart/i }).click();
    await page.locator('#back-to-products').click();
    await expect(page).toHaveURL(/inventory\.html/);

    await expect(await inventoryPage.isRemoveButtonVisible(product.name)).toBeVisible();
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Performance checks — performance_glitch_user
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Performance - performance_glitch_user', () => {
  const { username, password } = users.performance_glitch_user;
  const INVENTORY_LOAD_THRESHOLD_MS = 1000;
  const SORT_RESPONSE_THRESHOLD_MS = 1000;

  test('TS-038 Verify inventory page loads within acceptable time', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    const start = Date.now();
    await loginPage.login(username, password);
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.inventoryContainer.waitFor({ state: 'visible' });
    const duration = Date.now() - start;

    expect(
      duration,
      `Inventory page load took ${duration}ms, exceeded threshold of ${INVENTORY_LOAD_THRESHOLD_MS}ms`
    ).toBeLessThanOrEqual(INVENTORY_LOAD_THRESHOLD_MS);
  });

  test('TS-039 Verify sort interaction responds within acceptable time', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.loginAndWaitForInventory(username, password);

    const inventoryPage = new InventoryPage(page);

    const start = Date.now();
    await inventoryPage.selectSortOption('hilo');
    await inventoryPage.inventoryContainer.waitFor({ state: 'visible' });
    const duration = Date.now() - start;

    expect(
      duration,
      `Sort interaction took ${duration}ms, exceeded threshold of ${SORT_RESPONSE_THRESHOLD_MS}ms`
    ).toBeLessThanOrEqual(SORT_RESPONSE_THRESHOLD_MS);
  });
});