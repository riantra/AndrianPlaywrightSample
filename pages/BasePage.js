/**
 * BasePage.js
 * Contains shared methods and locators for all pages.
 */
class BasePage {
  constructor(page) {
    this.page = page;
    this.baseUrl = 'https://qa-challenge.codesubmit.io';
  }

  /**
   * Navigate to a path relative to the baseUrl.
   * Example: navigate('inventory.html') → https://.../inventory.html
   */
  async navigate(path = '') {
    const normalizedPath = path ? `/${path}` : '/';
    await this.page.goto(`${this.baseUrl}${normalizedPath}`);
  }

  /**
   * Returns the current document title.
   */
  async getTitle() {
    return await this.page.title();
  }
}

module.exports = { BasePage };
