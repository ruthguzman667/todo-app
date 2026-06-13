const testUser = {
  username: Cypress.env('TEST_USERNAME'),
  email: Cypress.env('TEST_EMAIL'),
  password: Cypress.env('TEST_PASSWORD'),
};

let authToken = null;

describe('Gestión de Tareas', () => {

  before(() => {
    cy.request({
      method: 'POST',
      url: 'http://localhost:3001/api/auth/login',
      body: { email: testUser.email, password: testUser.password },
    }).then((res) => {
      authToken = res.body.token;
    });
  });

  beforeEach(() => {
    cy.window().then((win) => {
      win.localStorage.setItem('token', authToken);
      win.localStorage.setItem('user', JSON.stringify({ username: testUser.username }));
    });
    cy.visit('/tasks');
    cy.contains('Lista de Tareas').should('be.visible');
  });

  // ─── Crear tareas via API helper ──────────────────────────
  const crearTareaApi = (titulo) => {
    return cy.request({
      method: 'POST',
      url: 'http://localhost:3001/api/tasks',
      headers: { Authorization: `Bearer ${authToken}` },
      body: { title: titulo },
    });
  };

  describe('Crear tareas', () => {
    it('crea una tarea con título, descripción y fecha', () => {
      // Este test usa el formulario UI
      const titulo = `UI-desc-${Date.now()}`;
      cy.get('input[placeholder="Título de la tarea *"]').clear().type(titulo);
      cy.get('input[placeholder="Descripción (opcional)"]').clear().type('Mi descripcion');
      cy.get('input[type="date"]').first().type('2026-12-31');
      cy.get('button').contains('Agregar').click();
      cy.contains(titulo).should('be.visible');
      cy.contains('Mi descripcion').should('be.visible');
    });

    it('no permite crear tarea sin título', () => {
      cy.get('button').contains('Agregar').click();
      cy.contains('El título es requerido').should('be.visible');
    });

    it('el formulario se limpia después de crear via API y recargar', () => {
      crearTareaApi(`Form-limpiar-${Date.now()}`);
      cy.reload();
      cy.get('input[placeholder="Título de la tarea *"]').should('have.value', '');
    });
  });

  describe('Completar tareas', () => {
    it('marca una tarea como completada', () => {
      const titulo = `Completar-${Date.now()}`;
      crearTareaApi(titulo);
      cy.reload();
      cy.contains(titulo)
        .parents('li')
        .find('button[aria-label="Marcar completada"]')
        .first().click();
      cy.contains(titulo).should('have.class', 'strikethrough');
    });
  });

  describe('Editar tareas', () => {
    it('edita el título de una tarea', () => {
      const original = `Editar-${Date.now()}`;
      crearTareaApi(original);
      cy.reload();
      cy.contains(original)
        .parents('li')
        .find('button[aria-label="Editar tarea"]')
        .click();
      cy.get('.edit-form input').first().clear().type('Tarea editada nueva');
      cy.wait(300);
      cy.contains('💾 Guardar').click();
      cy.contains('Tarea editada nueva').should('be.visible');
      cy.contains(original).should('not.exist');
    });

    it('cancela la edición sin guardar cambios', () => {
      const titulo = `Cancelar-${Date.now()}`;
      crearTareaApi(titulo);
      cy.reload();
      cy.contains(titulo)
        .parents('li')
        .find('button[aria-label="Editar tarea"]')
        .click();
      cy.contains('Cancelar').click();
      cy.contains(titulo).should('be.visible');
    });
  });

  describe('Eliminar tareas', () => {
    it('elimina una tarea con confirmación', () => {
      const titulo = `Eliminar-${Date.now()}`;
      crearTareaApi(titulo);
      cy.reload();
      cy.on('window:confirm', () => true);
      cy.contains(titulo)
        .parents('li')
        .find('button[aria-label="Eliminar tarea"]')
        .click();
      cy.contains(titulo).should('not.exist');
    });

    it('no elimina si se cancela la confirmación', () => {
      const titulo = `NoEliminar-${Date.now()}`;
      crearTareaApi(titulo);
      cy.reload();
      cy.on('window:confirm', () => false);
      cy.contains(titulo)
        .parents('li')
        .find('button[aria-label="Eliminar tarea"]')
        .click();
      cy.contains(titulo).should('be.visible');
    });
  });

  describe('Filtros', () => {
    it('filtra tareas completadas', () => {
      const titulo = `FC-${Date.now()}`;
      crearTareaApi(titulo).then((res) => {
        cy.request({
          method: 'PATCH',
          url: `http://localhost:3001/api/tasks/${res.body.id}/toggle`,
          headers: { Authorization: `Bearer ${authToken}` },
        });
      });
      cy.reload();
      cy.contains('Completadas').click();
      cy.contains(titulo).should('be.visible');
    });

    it('filtra tareas pendientes', () => {
      const titulo = `FP-${Date.now()}`;
      crearTareaApi(titulo);
      cy.reload();
      cy.contains('Pendientes').click();
      cy.contains(titulo).should('be.visible');
    });

    it('el filtro Todas muestra tareas', () => {
      cy.contains('Todas').click();
      cy.get('.task-list li').should('have.length.greaterThan', 0);
    });
  });

});
