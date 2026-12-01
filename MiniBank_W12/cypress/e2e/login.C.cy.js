// Thành viên C: Hồ Phan Quốc Vinh (24810135)
// TC-LG-02 in Cypress, REQ-01. Data: SRS Appendix B.
describe("Login - TC-LG-02", () => {
  it("TC-LG-02: wrong password case -> E001", () => {
    cy.visit("MiniBank.html");
    cy.get("#u").type("customer01");
    cy.get("#p").type("minibank01");
    cy.contains("button", "Log in").click();
    cy.get("#err-login").should(
      "have.text",
      "E001: Incorrect username or password."
    );
  });
});
