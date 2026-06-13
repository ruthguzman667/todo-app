/*
 * tests/auth.test.js
 *
 * Tests de integración con supertest.
 * Supertest levanta el servidor Express en memoria y hace
 * requests HTTP reales sin necesitar un puerto abierto.
 *
 * Cubrimos:
 *   - Registro e inicio de sesión
 *   - Validaciones de inputs
 *   - Protección de rutas (JWT requerido)
 *   - IDOR: un usuario no puede ver/modificar tareas de otro
 */

import request from 'supertest';
import app from '../src/app.js';
import db from '../src/db/database.js';

// ─── Setup y teardown ────────────────────────────────────────
afterAll(() => {
  // Limpiamos la DB de test después de todos los tests
  db.exec('DELETE FROM tasks');
  db.exec('DELETE FROM users');
});

// ─── AUTH TESTS ──────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  test('registra un usuario con datos válidos', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'testuser',
      email: 'test@example.com',
      password: 'Password1',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    // La password NUNCA debe estar en la respuesta
    expect(res.body.user.password).toBeUndefined();
  });

  test('rechaza username demasiado corto', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'ab',
      email: 'otro@example.com',
      password: 'Password1',
    });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('username');
  });

  test('rechaza password sin mayúscula ni número', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'validuser',
      email: 'valid@example.com',
      password: 'soloMinusculas',
    });
    expect(res.status).toBe(400);
  });

  test('rechaza email duplicado', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'otrouser',
      email: 'test@example.com', // ya registrado arriba
      password: 'Password1',
    });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  test('devuelve token con credenciales correctas', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test@example.com',
      password: 'Password1',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rechaza password incorrecta', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test@example.com',
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
    // Mensaje genérico, no revela si el email existe o no
    expect(res.body.error).toBe('Credenciales inválidas');
  });

  test('rechaza email inexistente', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'noexiste@example.com',
      password: 'Password1',
    });
    expect(res.status).toBe(401);
    // MISMO mensaje que password incorrecta → no enumera usuarios
    expect(res.body.error).toBe('Credenciales inválidas');
  });
});

// ─── TASKS TESTS ─────────────────────────────────────────────
describe('Tasks API', () => {
  let tokenA, tokenB, taskIdA;

  beforeAll(async () => {
    // Registramos dos usuarios para probar aislamiento
    const resA = await request(app).post('/api/auth/register').send({
      username: 'usuarioA',
      email: 'userA@example.com',
      password: 'Password1',
    });
    tokenA = resA.body.token;

    const resB = await request(app).post('/api/auth/register').send({
      username: 'usuarioB',
      email: 'userB@example.com',
      password: 'Password1',
    });
    tokenB = resB.body.token;
  });

  test('rechaza acceso sin token', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  test('rechaza token inválido', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer token.falso.inventado');
    expect(res.status).toBe(403);
  });

  test('crea una tarea', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Tarea de usuario A', description: 'Descripción', due_date: '2025-12-31' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Tarea de usuario A');
    taskIdA = res.body.id;
  });

  test('lista solo las tareas del usuario autenticado', async () => {
    // Usuario B no debe ver las tareas de A
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(200);
    const ids = res.body.tasks.map(t => t.id);
    expect(ids).not.toContain(taskIdA);
  });

  test('IDOR: usuario B no puede eliminar tarea de usuario A', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${taskIdA}`)
      .set('Authorization', `Bearer ${tokenB}`);
    // Devuelve 404 (no la encuentra) en lugar de 403 (no autorizado)
    // Esto es intencional: no revelamos que la tarea existe
    expect(res.status).toBe(404);
  });

  test('IDOR: usuario B no puede actualizar tarea de usuario A', async () => {
    const res = await request(app)
      .put(`/api/tasks/${taskIdA}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Tarea hackeada' });
    expect(res.status).toBe(404);
  });

  test('sanitiza inputs con caracteres especiales', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: '<script>alert("xss")</script>' });
    expect(res.status).toBe(201);
    // El título debe estar escapado, no como HTML raw
    expect(res.body.title).not.toBe('<script>alert("xss")</script>');
    expect(res.body.title).toContain('&lt;script&gt;');
  });

  test('paginación devuelve estructura correcta', async () => {
    const res = await request(app)
      .get('/api/tasks?page=1')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.pagination).toMatchObject({
      page: 1,
      pageSize: 10,
    });
    expect(typeof res.body.pagination.total).toBe('number');
    expect(typeof res.body.pagination.totalPages).toBe('number');
  });
});
