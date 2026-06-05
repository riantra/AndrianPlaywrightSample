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

  async getErrorMessage() {
    return await this.errorMessage.textContent();
  }

  async verifyErrorMessage(expectedText) {
    await expect(this.errorMessage).toContainText(expectedText);
  }

  async verifyLockedOutMessage() {
    await expect(this.errorMessage).toContainText('Epic sadface: Sorry, this user has been locked out.');
  }

  async verifyInvalidCredentialsMessage() {
    await expect(this.errorMessage).toContainText('Epic sadface: Username and password do not match any user in this service');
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
    const start = Date.now();
    await this.page.waitForURL(/inventory.html/);
    const duration = Date.now() - start;
    fs.writeFileSync(BASELINE_FILE, JSON.stringify({ duration }));
    console.log(`✅ Baseline: ${duration}ms`);
  }

  async verifyLoginPerformance() {
    const { duration: baseline } = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf-8'));
    const start = Date.now();
    await this.page.waitForURL(/inventory.html/);
    const duration = Date.now() - start;
    console.log(`⏱ ${duration}ms vs baseline ${baseline}ms`);
    expect(duration, `Too slow: ${duration}ms > ${baseline * 2}ms`).toBeLessThanOrEqual(baseline * 2);
  }
}

module.exports = { LoginPage };