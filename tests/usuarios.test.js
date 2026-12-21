import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createTestContext } from './helpers/testContext.js';

describe('API de Usuarios (/api/usuarios)', () => {
  let ctx;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.close();
  });

  it('lista los usuarios del seed ordenados alfabéticamente por nombre', async () => {
    const res = await ctx.api.get('/api/usuarios');

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 5);
    assert.deepEqual(
      res.body.map((u) => u.nombre),
      [
        'Carlos Ruiz Navarro',
        'Elena Díaz Morales',
        'Javier López Serrano',
        'Laura Martín Gómez',
        'Sofía Herrera Blanco'
      ]
    );
    assert.deepEqual(Object.keys(res.body[0]).sort(), [
      'creado_en',
      'departamento',
      'email',
      'id',
      'nombre'
    ]);
  });

  it('devuelve un usuario existente por su id', async () => {
    const res = await ctx.api.get('/api/usuarios/1');

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.nombre, 'Laura Martín Gómez');
    assert.equal(res.body.email, 'laura.martin@centro.es');
    assert.equal(res.body.departamento, 'Informática');
    assert.ok(res.body.creado_en);
  });

  it('devuelve 404 al consultar un usuario que no existe', async () => {
    const res = await ctx.api.get('/api/usuarios/999');

    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Usuario no encontrado');
    assert.deepEqual(res.body.details, []);
  });

  it('devuelve 400 al consultar un usuario con un id inválido', async () => {
    const res = await ctx.api.get('/api/usuarios/abc');

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Datos de entrada inválidos');
    assert.deepEqual(res.body.details, [
      {
        campo: 'id',
        mensaje: 'El parámetro id debe ser un número entero positivo'
      }
    ]);
  });

  it('crea un usuario válido y normaliza espacios y email en minúsculas', async () => {
    const res = await ctx.api.post('/api/usuarios').send({
      nombre: '  Marta Sánchez Gil  ',
      email: '  Marta.Sanchez@Centro.ES ',
      departamento: '  Contabilidad  '
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.id, 6);
    assert.equal(res.body.nombre, 'Marta Sánchez Gil');
    assert.equal(res.body.email, 'marta.sanchez@centro.es');
    assert.equal(res.body.departamento, 'Contabilidad');
    assert.ok(res.body.creado_en);

    const listado = await ctx.api.get('/api/usuarios');
    assert.equal(listado.body.length, 6);
  });

  it('devuelve 409 al crear un usuario con un email ya registrado', async () => {
    const res = await ctx.api.post('/api/usuarios').send({
      nombre: 'Duplicado',
      email: 'LAURA.MARTIN@centro.es',
      departamento: 'Informática'
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.error, 'Ya existe un usuario con ese email');
    assert.deepEqual(res.body.details, [
      { campo: 'email', mensaje: 'El email ya está registrado' }
    ]);
  });

  it('devuelve 400 acumulando todos los errores cuando los campos son inválidos', async () => {
    const res = await ctx.api.post('/api/usuarios').send({
      nombre: '   ',
      email: 'correo-sin-arroba',
      departamento: ''
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Datos de entrada inválidos');
    assert.deepEqual(res.body.details, [
      { campo: 'nombre', mensaje: 'El campo nombre es obligatorio' },
      { campo: 'email', mensaje: 'El formato del email no es válido' },
      { campo: 'departamento', mensaje: 'El campo departamento es obligatorio' }
    ]);
  });

  it('edita un usuario completo con PUT manteniendo id y creado_en', async () => {
    const antes = await ctx.api.get('/api/usuarios/2');

    const res = await ctx.api.put('/api/usuarios/2').send({
      nombre: 'Carlos Ruiz Actualizado',
      email: 'carlos.ruiz@centro.es',
      departamento: 'Finanzas'
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 2);
    assert.equal(res.body.nombre, 'Carlos Ruiz Actualizado');
    assert.equal(res.body.email, 'carlos.ruiz@centro.es');
    assert.equal(res.body.departamento, 'Finanzas');
    assert.equal(res.body.creado_en, antes.body.creado_en);
  });

  it('devuelve 404 al editar un usuario que no existe', async () => {
    const res = await ctx.api.put('/api/usuarios/999').send({
      nombre: 'Inexistente',
      email: 'noexiste@centro.es',
      departamento: 'IT'
    });

    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Usuario no encontrado');
  });

  it('devuelve 409 al editar un usuario usando el email de otro usuario', async () => {
    const res = await ctx.api.put('/api/usuarios/2').send({
      nombre: 'Carlos Ruiz Navarro',
      email: 'laura.martin@centro.es',
      departamento: 'Administración'
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.error, 'Ya existe otro usuario con ese email');
    assert.deepEqual(res.body.details, [
      { campo: 'email', mensaje: 'El email ya está registrado por otro usuario' }
    ]);
  });

  it('elimina un usuario sin incidencias asociadas y luego devuelve 404 al consultarlo', async () => {
    const delRes = await ctx.api.delete('/api/usuarios/5');

    assert.equal(delRes.status, 204);
    assert.equal(delRes.text, '');

    const getRes = await ctx.api.get('/api/usuarios/5');
    assert.equal(getRes.status, 404);
  });

  it('devuelve 409 indicando cuántas incidencias tiene al intentar borrar un usuario con incidencias', async () => {
    const res = await ctx.api.delete('/api/usuarios/1');

    assert.equal(res.status, 409);
    assert.equal(
      res.body.error,
      'No se puede eliminar el usuario porque tiene 3 incidencias asociadas'
    );
    assert.deepEqual(res.body.details, []);

    const sigueExistiendo = await ctx.api.get('/api/usuarios/1');
    assert.equal(sigueExistiendo.status, 200);
  });

  it('devuelve 404 al intentar borrar un usuario que no existe', async () => {
    const res = await ctx.api.delete('/api/usuarios/999');

    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Usuario no encontrado');
  });
});
