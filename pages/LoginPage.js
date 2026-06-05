const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('#login-button');
    this.errorMessage = page.locator('[data-test="error"]');
    this.logoutButton = page.locator('#logout_sidebar_link');
    this.menuButton = page.locator('#react-burger-menu-btn');;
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
  await expect(this.page).toHaveScreenshot('inventory-after-login.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
  });
}

  
}

module.exports = { LoginPage };
