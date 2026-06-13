// Login via API
Cypress.Commands.add('loginByApi', (email, password) => {
  cy.request({
    method: 'POST',
    url: 'http://localhost:3001/api/auth/login',
    body: { email, password },
    failOnStatusCode: false,
  }).then((res) => {
    if (res.status !== 200) {
      throw new Error(`Login falló: ${res.body.error}`);
    }
    window.localStorage.setItem('token', res.body.token);
    window.localStorage.setItem('user', JSON.stringify(res.body.user));
  });
});

// Escribe en un input de React correctamente
// Cypress usa .clear().type() pero a veces React no detecta el cambio.
// Este comando fuerza el evento nativeInputValueSetter para que React
// actualice su estado interno correctamente.
Cypress.Commands.add('typeReact', { prevSubject: 'element' }, (subject, text) => {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, 'value'
  ).set;
  cy.wrap(subject).then(($el) => {
    nativeInputValueSetter.call($el[0], text);
    $el[0].dispatchEvent(new Event('input', { bubbles: true }));
    $el[0].dispatchEvent(new Event('change', { bubbles: true }));
  });
  return cy.wrap(subject);
});

// Login via UI
Cypress.Commands.add('login', (email, password) => {
  cy.visit('/login');
  cy.get('input[name="email"]').type(email);
  cy.get('input[name="password"]').type(password);
  cy.get('button[type="submit"]').click();
  cy.url().should('include', '/tasks');
});

Cypress.Commands.add('register', (username, email, password) => {
  cy.visit('/register');
  cy.get('input[name="username"]').type(username);
  cy.get('input[name="email"]').type(email);
  cy.get('input[name="password"]').type(password);
  cy.get('input[name="confirmPassword"]').type(password);
  cy.get('button[type="submit"]').click();
  cy.url().should('include', '/tasks');
});

Cypress.Commands.add('createTask', (title, description = '', dueDate = '') => {
  cy.get('input[placeholder="Título de la tarea *"]').clear().type(title);
  if (description) {
    cy.get('input[placeholder="Descripción (opcional)"]').clear().type(description);
  }
  if (dueDate) {
    cy.get('input[type="date"]').first().type(dueDate);
  }
  cy.get('button').contains('Agregar').click();
});
