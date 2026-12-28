Cypress.Commands.add("loginSuperAdmin", () => {
  cy.session("superadmin-session", () => {
    cy.visit("/mengabdi");
    cy.get("#username").clear().type("superadmin");
    cy.get("#password").clear().type("12345678");
    cy.get('button[type="submit"]').contains("Masuk").click();
    cy.url().should("include", "/super-admin");
  });
});
