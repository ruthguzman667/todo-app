describe('Seguridad', () => {

  describe('Protección de rutas', () => {
    it('redirige a /login cuando no hay sesión activa', () => {
      cy.clearLocalStorage();
      cy.visit('/tasks');
      cy.url().should('include', '/login');
    });

    it('/ redirige a /login si no hay sesión', () => {
      cy.clearLocalStorage();
      cy.visit('/');
      cy.url().should('include', '/login');
    });

    it('redirige a /login si el token en localStorage es inválido', () => {
      cy.clearLocalStorage();
      cy.window().then((win) => {
        win.localStorage.setItem('token', 'token.invalido.falso');
        win.localStorage.setItem('user', JSON.stringify({ id: 1, username: 'hacker' }));
      });
      cy.visit('/tasks');
      // El backend rechaza el token → el frontend redirige a login
      cy.url().should('include', '/login');
    });
  });

  describe('Manejo de sesión', () => {
    // Usamos un usuario fijo ya registrado para evitar el rate limit
    // IMPORTANTE: registrá este usuario manualmente una vez antes de correr los tests
    // o cambiá las credenciales por las de tu usuario real
    const existingUser = {
      email: Cypress.env('TEST_EMAIL'),
      password: Cypress.env('TEST_PASSWORD'),
    };

    it('el token se guarda en localStorage al hacer login', () => {
      cy.visit('/login');
      cy.get('input[name="email"]').type(existingUser.email);
      cy.get('input[name="password"]').type(existingUser.password);
      cy.get('button[type="submit"]').click();
      // Si el login falla por credenciales, el test falla acá
      cy.url().should('include', '/tasks');
      cy.window().then((win) => {
        expect(win.localStorage.getItem('token')).to.not.be.null;
      });
    });

    it('el token se elimina de localStorage al hacer logout', () => {
      cy.visit('/login');
      cy.get('input[name="email"]').type(existingUser.email);
      cy.get('input[name="password"]').type(existingUser.password);
      cy.get('button[type="submit"]').click();
      cy.url().should('include', '/tasks');
      cy.contains('Salir').click();
      cy.window().then((win) => {
        expect(win.localStorage.getItem('token')).to.be.null;
        expect(win.localStorage.getItem('user')).to.be.null;
      });
    });
  });

  describe('Validaciones del servidor', () => {
    it('rechaza password corta en el registro (validación HTML5)', () => {
      cy.visit('/register');
      cy.get('input[name="username"]').type('validuser99');
      cy.get('input[name="email"]').type('valid99@test.com');
      cy.get('input[name="password"]').type('abc');
      cy.get('input[name="confirmPassword"]').type('abc');
      cy.get('button[type="submit"]').click();
      // El backend o el frontend deben mostrar algún error
      // Puede ser el error-banner del servidor o la validación del frontend
      cy.get('body').then(($body) => {
        const hasError = $body.find('.error-banner').length > 0 ||
                         $body.find('.field-error').length > 0;
        expect(hasError).to.be.true;
      });
    });

    it('el input de email usa validación nativa HTML5', () => {
      cy.visit('/login');
      // Escribimos un email sin @
      cy.get('input[name="email"]').type('noesunemail');
      cy.get('input[name="password"]').type('Password1');
      cy.get('button[type="submit"]').click();
      // El browser bloquea el submit con validación nativa (type="email")
      // Verificamos que seguimos en /login (no se pudo enviar)
      cy.url().should('include', '/login');
    });
  });

});
