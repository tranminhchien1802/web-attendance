// Cypress settings for Exercise 5. Run: npx cypress run (or npx cypress open).
const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: false,
  },
});
