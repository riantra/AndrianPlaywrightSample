/**
 * BasePage.js
 * Contains shared methods and locators for all pages.
 */
class BasePage {
  constructor(page) {
    this.page = page;
    this.baseUrl = 'https://qa-challenge.codesubmit.io';
  }

  async navigate(path = '') {
    const normalizedPath = path ? `/${path}` : '/';
    await this.page.goto(`${this.baseUrl}${normalizedPath}`);
  }

  async getTitle() {
    return await this.page.title();
  }
}

module.exports = { BasePage };
