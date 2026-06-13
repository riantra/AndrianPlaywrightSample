const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

/**
 * LoginPage
 * Page Object Model for the Swag Labs login flow and login-related assertions.
 */
class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('#login-button');
    this.errorMessage = page.locator('[data-test="error"]');
    this.logoutButton = page.locator('#logout_sidebar_link');
    this.menuButton = page.locator('#react-burger-menu-btn');
  }

  async loginAs(userKey, usersData, options = {}) {
    const { waitForInventory = false } = options;

    if (!usersData) {
      throw new Error('loginAs() requires usersData to be provided.');
    }

    const credentials = usersData[userKey];
    if (!credentials) {
      throw new Error(`Unknown userKey "${userKey}" provided to loginAs().`);
    }

    const { username, password } = credentials;
    if (waitForInventory) {
      await this.loginAndWaitForInventory(username, password);
    } else {
      await this.login(username, password);
    }
  }

  /**
   * Perform login by submitting credentials (does not assert navigation).
   */
  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /**
   * Login and wait until Inventory page is visible.
   */
  async loginAndWaitForInventory(username, password) {
    await this.login(username, password);
    await this.verifyInventoryPage();
  }

  /**
   * Logout via burger menu and assert user returns to login page.
   */
  async logout() {
    await this.menuButton.click();
    await this.logoutButton.click();
    await expect(this.page).toHaveURL(/\/(index\.html)?$/);
    await expect(this.loginButton).toBeVisible();
  }
  
  /**
   * Assert correct error message is displayed on login failure.
   * Supported errorType: "lockedOut" | "invalidCredentials"
   */
  async verifyLoginError(errorType) {
    const errorMessages = {
      lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
      invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
      requiredPassword: 'Epic sadface: Password is required',
      requiredUsername: 'Epic sadface: Username is required'
    };
    
    const expectedText = errorMessages[errorType];
    if (!expectedText) {
      throw new Error(`Invalid error type: ${errorType}. Supported types: ${Object.keys(errorMessages).join(', ')}`);
    }
    
    await expect(this.errorMessage).toContainText(expectedText);
  }

  /**
   * Assert user is on the Inventory page after successful login.
   */
  async verifyInventoryPage() {
    await expect(this.page).toHaveURL(/inventory.html/);
    await expect(this.page.locator('.title')).toHaveText('Products');
  }

  /**
   * Visual assertion helper for Inventory page.
   * Use shouldMatch=false for users known to have UI differences (problem_user/visual_user).
   */
  async captureInventorySnapshot(options = {}) {
    const {
      snapshotName = 'inventory-after-login.png',
      shouldMatch = true,
    } = options;
    await this.page.setViewportSize({ width: 1920, height: 1080 });
    await this.page.waitForTimeout(300);
    const expectation = shouldMatch ? expect(this.page) : expect(this.page).not;
    await expectation.toHaveScreenshot(snapshotName, {
      fullPage: true,
    });
  }

  /**
   * Login and return the measured duration (ms) until Inventory page is reached.
   */
  async loginAndMeasureDuration(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    const startTime = Date.now();
    await this.loginButton.click();
    await expect(this.page).toHaveURL(/inventory.html/);
    return Date.now() - startTime;
  }

  /**
   * Assert login completes within a maximum duration (ms).
   */
  async loginWithPerformanceCheck(username, password, maxDurationMs = 2000) {
    const duration = await this.loginAndMeasureDuration(username, password);
    expect(
      duration,
      `Login took ${duration} ms which exceeds threshold of ${maxDurationMs} ms`
    ).toBeLessThanOrEqual(maxDurationMs);
    return duration;
  }
}

module.exports = { LoginPage };
