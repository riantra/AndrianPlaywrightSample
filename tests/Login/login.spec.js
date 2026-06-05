const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const users = require('../../data/users.json');

test.describe('Login Page', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.navigate();
  });

  test('TS-001 Verify login with valid credentials.', async ({ page }) => {
    const { username, password } = users.standard_user;
    await loginPage.login(username, password);
    await loginPage.savePerformanceBaseline();
    await loginPage.verifyInventoryPage();
    await loginPage.captureInventorySnapshot();
    
  });

  test('TS-002 Verify login with incorrect password', async ({ page }) => {
    const { username, password } = users.standard_user;
    await loginPage.login(username, 'wrong_password');
    await loginPage.verifyInvalidCredentialsMessage();
  });



  test('TS-003 Verify logout functionality', async ({ page }) => {
    const { username, password } = users.standard_user;
    await loginPage.login(username, password);
    await loginPage.logout();
  });

  test('TS-004 Error message with locked_out_user', async ({ page }) => {
    const { username, password } = users.locked_out_user;
    await loginPage.login(username, password);
    await loginPage.verifyLockedOutMessage();
  });

  test('TS-005 Error message with invalid credentials', async ({ page }) => {
    await loginPage.login('invalid_user', 'wrong_password');
    await loginPage.verifyErrorMessage('Epic sadface: Username and password do not match any user in this service');
  });

    test('TS-006 Verify login and UI issues (problem_user)', async ({ page }) => {
    const { username, password } = users.problem_user;
    await loginPage.login(username, password);
    await loginPage.verifyInventoryPage();
    await loginPage.captureInventorySnapshot();
  });

  test('TS-007 Verify login with performance glitch user', async ({ page }) => {
    const { username, password } = users.performance_glitch_user;
    await loginPage.login(username, password);
    await loginPage.verifyLoginPerformance();
    await loginPage.verifyInventoryPage();
   
  });




});
