import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createTestContext } from './helpers/testContext.js';

describe('API de Equipos (/api/equipos)', () => {
  let ctx;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.close();
  });

  it('lista los equipos del seed ordenados por código', async () => {
    const res = await ctx.api.get('/api/equipos');

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 6);
    assert.deepEqual(
      res.body.map((e) => e.codigo),
      [
        'IMP-ADM-01',
        'OTR-SAL-01',
        'PC-INF-01',
        'POR-DIR-01',
        'POR-RRH-01',
        'RED-PL1-01'
      ]
    );
  });

  it('devuelve un equipo existente por su id', async () => {
    const res = await ctx.api.get('/api/equipos/1');

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.codigo, 'PC-INF-01');
    assert.equal(res.body.nombre, 'Ordenador Dell OptiPlex 7010');
    assert.equal(res.body.tipo, 'sobremesa');
    assert.equal(res.body.ubicacion, 'Aula 101');
    assert.ok(res.body.creado_en);
  });

  it('devuelve 404 al consultar un equipo inexistente y 400 si el id es inválido', async () => {
    const notFound = await ctx.api.get('/api/equipos/999');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error, 'Equipo no encontrado');

    const badId = await ctx.api.get('/api/equipos/0');
    assert.equal(badId.status, 400);
    assert.deepEqual(badId.body.details, [
      {
        campo: 'id',
        mensaje: 'El parámetro id debe ser un número entero positivo'
      }
    ]);
  });

  it('crea un equipo válido con código único y tipo permitido', async () => {
    const res = await ctx.api.post('/api/equipos').send({
      codigo: '  PC-INF-02  ',
      nombre: 'Ordenador HP EliteDesk',
      tipo: 'sobremesa',
      ubicacion: 'Aula 102'
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.id, 7);
    assert.equal(res.body.codigo, 'PC-INF-02');
    assert.equal(res.body.nombre, 'Ordenador HP EliteDesk');
    assert.equal(res.body.tipo, 'sobremesa');
    assert.equal(res.body.ubicacion, 'Aula 102');
  });

  it('devuelve 409 al crear un equipo con código repetido', async () => {
    const res = await ctx.api.post('/api/equipos').send({
      codigo: 'pc-inf-01',
      nombre: 'Equipo repetido',
      tipo: 'sobremesa',
      ubicacion: 'Aula 105'
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.error, 'Ya existe un equipo con ese código');
    assert.deepEqual(res.body.details, [
      { campo: 'codigo', mensaje: 'El código ya está registrado' }
    ]);
  });

  it('devuelve 400 acumulando todos los errores si hay campos vacíos o tipo no permitido', async () => {
    const res = await ctx.api.post('/api/equipos').send({
      codigo: '',
      nombre: '   ',
      tipo: 'tablet',
      ubicacion: ''
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Datos de entrada inválidos');
    assert.deepEqual(res.body.details, [
      { campo: 'codigo', mensaje: 'El campo código es obligatorio' },
      { campo: 'nombre', mensaje: 'El campo nombre es obligatorio' },
      {
        campo: 'tipo',
        mensaje: 'El campo tipo debe ser uno de: sobremesa, portatil, impresora, red, otro'
      },
      { campo: 'ubicacion', mensaje: 'El campo ubicación es obligatorio' }
    ]);
  });

  it('edita un equipo completo con PUT manteniendo id y creado_en', async () => {
    const antes = await ctx.api.get('/api/equipos/3');

    const res = await ctx.api.put('/api/equipos/3').send({
      codigo: 'IMP-ADM-01',
      nombre: 'Impresora HP LaserJet Actualizada',
      tipo: 'impresora',
      ubicacion: 'Secretaría Planta 2'
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 3);
    assert.equal(res.body.nombre, 'Impresora HP LaserJet Actualizada');
    assert.equal(res.body.ubicacion, 'Secretaría Planta 2');
    assert.equal(res.body.creado_en, antes.body.creado_en);
  });

  it('devuelve 409 al editar un equipo con el código de otro equipo y 404 si no existe', async () => {
    const conflict = await ctx.api.put('/api/equipos/2').send({
      codigo: 'PC-INF-01',
      nombre: 'Portátil Lenovo',
      tipo: 'portatil',
      ubicacion: 'Dirección'
    });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.body.error, 'Ya existe otro equipo con ese código');

    const notFound = await ctx.api.put('/api/equipos/999').send({
      codigo: 'NUEVO-01',
      nombre: 'No existe',
      tipo: 'otro',
      ubicacion: 'Almacén'
    });
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error, 'Equipo no encontrado');
  });

  it('elimina un equipo sin incidencias asociadas y luego devuelve 404', async () => {
    const delRes = await ctx.api.delete('/api/equipos/6');

    assert.equal(delRes.status, 204);
    assert.equal(delRes.text, '');

    const getRes = await ctx.api.get('/api/equipos/6');
    assert.equal(getRes.status, 404);
  });

  it('devuelve 409 indicando cuántas incidencias tiene al intentar borrar un equipo con incidencias', async () => {
    const res = await ctx.api.delete('/api/equipos/1');

    assert.equal(res.status, 409);
    assert.equal(
      res.body.error,
      'No se puede eliminar el equipo porque tiene 2 incidencias asociadas'
    );
    assert.deepEqual(res.body.details, []);

    const sigueExistiendo = await ctx.api.get('/api/equipos/1');
    assert.equal(sigueExistiendo.status, 200);
  });

  it('devuelve 404 al intentar borrar un equipo que no existe', async () => {
    const res = await ctx.api.delete('/api/equipos/999');

    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Equipo no encontrado');
  });
});
