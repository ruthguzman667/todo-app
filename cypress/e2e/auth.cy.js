/*
 * cypress/e2e/auth.cy.js
 *
 * Tests end-to-end de autenticación.
 *
 * ¿Qué es un test e2e?
 *   Cypress abre un browser real, navega tu app como lo haría
 *   un usuario, y verifica que todo funcione correctamente.
 *   A diferencia de los tests unitarios (que prueban funciones
 *   aisladas), los e2e prueban el flujo COMPLETO:
 *   frontend → backend → base de datos → respuesta → UI.
 *
 * Cubrimos:
 *   - Registro de usuario nuevo
 *   - Login con credenciales correctas
 *   - Login con credenciales incorrectas
 *   - Redirección a /login si no estás autenticado
 *   - Logout
 */

// Generamos un email único para cada corrida de tests
// para evitar conflictos con usuarios ya registrados
const timestamp = Date.now();
const testUser = {
  username: `testuser${timestamp}`,
  email: `test${timestamp}@example.com`,
  password: 'Password1',
};

describe('Autenticación', () => {

  // ─── Registro ──────────────────────────────────────────────
  describe('Registro', () => {
    it('redirige a /login si accedés a /tasks sin sesión', () => {
      cy.visit('/tasks');
      cy.url().should('include', '/login');
    });

    it('muestra el formulario de registro', () => {
      cy.visit('/register');
      cy.contains('Crear cuenta').should('be.visible');
      cy.get('input[name="username"]').should('be.visible');
      cy.get('input[name="email"]').should('be.visible');
      cy.get('input[name="password"]').should('be.visible');
      cy.get('input[name="confirmPassword"]').should('be.visible');
    });

    it('muestra error si las contraseñas no coinciden', () => {
      cy.visit('/register');
      cy.get('input[name="username"]').type('usuario123');
      cy.get('input[name="email"]').type('usuario@test.com');
      cy.get('input[name="password"]').type('Password1');
      cy.get('input[name="confirmPassword"]').type('Password2'); // diferente
      cy.get('button[type="submit"]').click();
      cy.contains('Las contraseñas no coinciden').should('be.visible');
    });

    it('registra un usuario nuevo y redirige a /tasks', () => {
      cy.register(testUser.username, testUser.email, testUser.password);
      cy.url().should('include', '/tasks');
      cy.contains(testUser.username).should('be.visible');
    });

    it('rechaza email ya registrado', () => {
      cy.visit('/register');
      cy.get('input[name="username"]').type('otrousername');
      cy.get('input[name="email"]').type(testUser.email); // email ya usado
      cy.get('input[name="password"]').type('Password1');
      cy.get('input[name="confirmPassword"]').type('Password1');
      cy.get('button[type="submit"]').click();
      cy.contains('ya registrado').should('be.visible');
    });
  });

  // ─── Login ─────────────────────────────────────────────────
  describe('Login', () => {
    it('muestra el formulario de login', () => {
      cy.visit('/login');
      cy.contains('Iniciar sesión').should('be.visible');
      cy.get('input[name="email"]').should('be.visible');
      cy.get('input[name="password"]').should('be.visible');
    });

    it('muestra error con credenciales incorrectas', () => {
      cy.visit('/login');
      cy.get('input[name="email"]').type('noexiste@test.com');
      cy.get('input[name="password"]').type('Password1');
      cy.get('button[type="submit"]').click();
      cy.contains('Credenciales inválidas').should('be.visible');
    });

    it('inicia sesión correctamente y redirige a /tasks', () => {
      cy.login(testUser.email, testUser.password);
      cy.url().should('include', '/tasks');
      cy.contains(testUser.username).should('be.visible');
    });

    it('tiene un link a registro desde el login', () => {
      cy.visit('/login');
      cy.contains('Registrate').click();
      cy.url().should('include', '/register');
    });
  });

  // ─── Logout ────────────────────────────────────────────────
  describe('Logout', () => {
    beforeEach(() => {
      cy.login(testUser.email, testUser.password);
    });

    it('cierra la sesión y redirige a /login', () => {
      cy.contains('Salir').click();
      cy.url().should('include', '/login');
    });

    it('después del logout no puede acceder a /tasks', () => {
      cy.contains('Salir').click();
      cy.visit('/tasks');
      cy.url().should('include', '/login');
    });
  });

});
