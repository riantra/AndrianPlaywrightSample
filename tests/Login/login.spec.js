const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const users = require('../../data/users.json');

/**
 * Login spec
 * Focused on authentication, negative cases, logout, and performance-glitch behavior.
 */
test.describe('Login Page', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.navigate();
  });

  test('TS-001 Verify login with valid credentials.', async ({ page }) => {
    const { username, password } = users.standard_user;
    await loginPage.login(username, password);
    await loginPage.verifyInventoryPage();
    await loginPage.captureInventorySnapshot();
    
  });

  test('TS-002 Verify login with incorrect password', async ({ page }) => {
    const { username, password } = users.standard_user;
    await loginPage.login(username, 'wrong_password');
    await loginPage.verifyLoginError('invalidCredentials');
  });

  test('TS-003 Verify logout functionality', async ({ page }) => {
    const { username, password } = users.standard_user;
    await loginPage.login(username, password);
    await loginPage.logout();
  });

  test('TS-004 Error message with locked_out_user', async ({ page }) => {
    const { username, password } = users.locked_out_user;
    await loginPage.login(username, password);
    await loginPage.verifyLoginError('lockedOut');
  });

  test('TS-005 Error message with invalid credentials', async ({ page }) => {
    await loginPage.login('invalid_user', 'wrong_password');
    await loginPage.verifyLoginError('invalidCredentials');
  });

  test('TS-006 Verify login with performance glitch user', async ({ page }) => {
    const { username, password } = users.performance_glitch_user;
    await loginPage.loginWithPerformanceCheck(username,password,1000);
  });

  test('TS-007 Verify error when username is empty', async () => {
    await loginPage.login('', 'secret_sauce');
    await loginPage.verifyLoginError('requiredUsername');
  });


  test('TS-008 Verify error when password is empty', async () => {
    const { username } = users.standard_user;
    await loginPage.login(username, '');
    await loginPage.verifyLoginError('requiredPassword');
  });




});
