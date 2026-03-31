/**
 * Logs in to the administration website and tests all navigation bar options to ensure they all still work
 * IMPORTANT: Before running this test, the tester must fill in credentials for logging in to the administration website.
 */

describe('Login Testing', () => {
  it('Visits the initial project page', () => {
    cy.visit('/') // Opens the localhost:4000 website

    // IMPORTANT: Fill in email for administration credentials
    cy.get('#email-input').type("INPUT CREDENTIALS") // Gets login page email input element, by the element's id which is 'email-input'
    
    // IMPORTANT: Fill in corresponding password for administration credentials
    cy.get('#password-input').type('INPUT CREDENTIALS'); // Gets login page password input element, by the element's id which is 'password-input'
    cy.get('#login-btn').click() // Clicks the login button

    cy.get('#file').should('exist') // Assertion that the login was authenticated and the user is logged in; the first element on the webpage is a File Upload
    // If the above assertion does NOT pass, the issue may be one of the following:
    //  - The backend is not running on the machine; remember to run node src/indexDev.js in backend. Further instructions in the Githun README
    //  - The credentials on the above #email-input and #password-input have not been filled in
    //  - The credentials filled in are incorrect

  })
})
