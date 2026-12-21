import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createTestContext } from './helpers/testContext.js';

describe('Comportamiento general de la API', () => {
  let ctx;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.close();
  });

  it('devuelve 400 cuando el cuerpo de la petición contiene un JSON mal escrito', async () => {
    const res = await ctx.api
      .post('/api/usuarios')
      .set('Content-Type', 'application/json')
      .send('{"nombre": "Ana", ');

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'El cuerpo de la petición no contiene un JSON válido');
    assert.deepEqual(res.body.details, [
      { campo: 'body', mensaje: 'JSON malformado' }
    ]);
  });

  it('devuelve 404 en formato JSON al consultar una ruta /api que no existe', async () => {
    const res = await ctx.api.get('/api/ruta-inexistente');

    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Ruta de API no encontrada');
    assert.deepEqual(res.body.details, []);
  });
});
