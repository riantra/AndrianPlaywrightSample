# Playwright QA Automation Challenge

This repository contains a professional Playwright automation framework for the [Swag Labs](https://qa-challenge.codesubmit.io) application. It is designed with a focus on maintainability, scalability, and client support integration.

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16 or higher)
- [npm](https://www.npmjs.com/)

### Installation
```bash
npm install
npx playwright install
```

### Running Tests
- **All Tests**: `npx playwright test`
- **Smoke Suite**: `npx playwright test --grep @smoke`
- **Regression Suite**: `npx playwright test --grep @regression`
- **UI Mode**: `npx playwright test --ui`

---

## 📂 Repository Structure

- `pages/`: Page Object Model (POM) classes.
- `tests/`: Test suites categorized by functional domain.
- `docs/`: Strategic and support-focused documentation.
- `utils/`: Helper functions and data generators.
- `data/`: Test data and user credentials.

---

## 📄 Documentation Index

For a deep dive into the QA architecture and processes, please refer to:
- [Test Strategy](docs/TEST_STRATEGY.md)
- [Test Coverage Matrix](docs/TEST_COVERAGE.md)
- [Bug Reports](docs/BUG_REPORTS.md)
- [Client Support Scenarios](docs/CLIENT_SUPPORT_SCENARIOS.md)
- [Assumptions & Constraints](docs/ASSUMPTIONS.md)

---

## 🛠 Tech Stack
- **Framework**: Playwright
- **Language**: JavaScript
- **Pattern**: Page Object Model (POM)
- **CI/CD**: GitHub Actions
