// Thành viên B: Trần Minh Chiến (24810106)
// TC-LG-01 in Cypress, REQ-01. Data: SRS Appendix B.
describe("Login - TC-LG-01", () => {
  it("TC-LG-01: C01 logs in -> Accounts", () => {
    cy.visit("MiniBank.html");
    cy.get("#u").type("customer01");
    cy.get("#p").type("MiniBank01");
    cy.contains("button", "Log in").click();
    cy.contains("h1", "Accounts").should("be.visible");
  });
});
