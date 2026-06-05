const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');
const fs = require('fs');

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

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async loginAndWaitForInventory(username, password) {
    await this.login(username, password);
    await this.verifyInventoryPage();
  }

  async logout() {
    await this.menuButton.click();
    await this.logoutButton.click();
    await expect(this.page).toHaveURL(/\/(index\.html)?$/);
    await expect(this.loginButton).toBeVisible();
  }
  
  async verifyLoginError(errorType) {
    const errorMessages = {
      lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
      invalidCredentials: 'Epic sadface: Username and password do not match any user in this service'
    };
    
    const expectedText = errorMessages[errorType];
    if (!expectedText) {
      throw new Error(`Invalid error type: ${errorType}. Supported types: ${Object.keys(errorMessages).join(', ')}`);
    }
    
    await expect(this.errorMessage).toContainText(expectedText);
  }

  async verifyInventoryPage() {
    await expect(this.page).toHaveURL(/inventory.html/);
    await expect(this.page.locator('.title')).toHaveText('Products');
  }

  async captureInventorySnapshot(options = {}) {
    const { snapshotName = 'inventory-after-login.png', shouldMatch = true } = options;
    await this.page.setViewportSize({ width: 1920, height: 1080 });
    await this.page.waitForTimeout(300);
    const expectation = shouldMatch ? expect(this.page) : expect(this.page).not;
    await expectation.toHaveScreenshot(snapshotName, {
      fullPage: true,
    });
  }

  async loginWithPerformanceCheck(username, password, maxDurationMs = 2000) {
  await this.usernameInput.fill(username);
  await this.passwordInput.fill(password);
  const startTime = Date.now();
  await this.loginButton.click();
  await expect(this.page).toHaveURL(/inventory.html/);
  const duration = Date.now() - startTime;
  console.log(`Login duration: ${duration} ms`);
  expect(
    duration,
    `Login took ${duration} ms which exceeds threshold of ${maxDurationMs} ms`
  ).toBeLessThanOrEqual(maxDurationMs);
  return duration;
}

  
}

module.exports = { LoginPage };
