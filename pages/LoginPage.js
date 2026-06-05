const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');
const fs = require('fs');

const BASELINE_FILE = 'performance-baseline.json';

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

  async getNavigationDurationMs() {
    const duration = await this.page.evaluate(() => {
      const navEntry = performance.getEntriesByType('navigation')[0];
      return navEntry ? navEntry.duration : null;
    });

    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
      return null;
    }

    return Math.round(duration);
  }

  async navigate() {
    await super.navigate('');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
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

  async captureInventorySnapshot() {
    await this.page.setViewportSize({ width: 1920, height: 1080 });
    await this.page.waitForTimeout(300);
    await expect(this.page).toHaveScreenshot('inventory-after-login.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.05,
    });
  }

  async savePerformanceBaseline() {
    const startedAt = Date.now();
    await this.page.waitForURL(/inventory.html/);
    const durationMs = (await this.getNavigationDurationMs()) ?? Date.now() - startedAt;
    fs.writeFileSync(BASELINE_FILE, JSON.stringify({ durationMs }));
    console.log(`✅ Baseline: ${durationMs}ms`);
  }

  async verifyLoginPerformance() {
    if (!fs.existsSync(BASELINE_FILE)) {
      throw new Error(`Baseline file not found: ${BASELINE_FILE}`);
    }

    const baselineJson = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf-8'));
    let baselineMs = baselineJson.durationMs ?? baselineJson.duration;

    if (typeof baselineMs !== 'number' || !Number.isFinite(baselineMs) || baselineMs <= 0) {
      throw new Error(`Invalid baseline value in ${BASELINE_FILE}`);
    }

    if (baselineMs <= 60) {
      baselineMs = baselineMs * 1000;
    }

    const startedAt = Date.now();
    await this.page.waitForURL(/inventory.html/);
    const durationMs = (await this.getNavigationDurationMs()) ?? Date.now() - startedAt;
    console.log(`⏱ ${durationMs}ms vs baseline ${baselineMs}ms`);
    expect(durationMs, `Too slow: ${durationMs}ms > baseline ${baselineMs}ms`).toBeLessThanOrEqual(baselineMs);
  }

  
}

module.exports = { LoginPage };
