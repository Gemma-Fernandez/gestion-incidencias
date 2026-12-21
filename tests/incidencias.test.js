import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createTestContext } from './helpers/testContext.js';

describe('API de Incidencias (/api/incidencias)', () => {
  let ctx;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.close();
  });

  it('lista las incidencias ordenadas de más nuevas a más antiguas con datos de usuario y equipo', async () => {
    const res = await ctx.api.get('/api/incidencias');

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 10);
    assert.deepEqual(
      res.body.map((i) => i.id),
      [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
    );

    const primera = res.body[0];
    assert.equal(primera.usuario_nombre, 'Carlos Ruiz Navarro');
    assert.equal(primera.equipo_codigo, 'RED-PL1-01');
    assert.equal(primera.equipo_nombre, 'Switch Cisco Catalyst 2960');
  });

  it('filtra incidencias por un único parámetro manteniendo el orden descendente', async () => {
    const res = await ctx.api.get('/api/incidencias?estado=en_proceso');

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 3);
    assert.deepEqual(
      res.body.map((i) => i.id),
      [8, 3, 2]
    );
    assert.ok(res.body.every((i) => i.estado === 'en_proceso'));
  });

  it('filtra incidencias individualmente por prioridad, usuario_id y equipo_id', async () => {
    const resPrioridad = await ctx.api.get('/api/incidencias?prioridad=alta');
    assert.equal(resPrioridad.status, 200);
    assert.deepEqual(
      resPrioridad.body.map((i) => i.id),
      [9, 8, 2]
    );

    const resUsuario = await ctx.api.get('/api/incidencias?usuario_id=1');
    assert.equal(resUsuario.status, 200);
    assert.deepEqual(
      resUsuario.body.map((i) => i.id),
      [7, 3, 1]
    );

    const resEquipo = await ctx.api.get('/api/incidencias?equipo_id=4');
    assert.equal(resEquipo.status, 200);
    assert.deepEqual(
      resEquipo.body.map((i) => i.id),
      [10, 3]
    );

    const resUsuarioEquipo = await ctx.api.get('/api/incidencias?usuario_id=1&equipo_id=4');
    assert.equal(resUsuarioEquipo.status, 200);
    assert.deepEqual(
      resUsuarioEquipo.body.map((i) => i.id),
      [3]
    );
  });

  it('combina varios filtros a la vez (estado, prioridad, usuario_id y equipo_id)', async () => {
    const resCombo = await ctx.api.get(
      '/api/incidencias?estado=abierta&prioridad=critica'
    );
    assert.equal(resCombo.status, 200);
    assert.equal(resCombo.body.length, 1);
    assert.equal(resCombo.body[0].id, 1);

    const resCuatro = await ctx.api.get(
      '/api/incidencias?estado=resuelta&prioridad=alta&usuario_id=4&equipo_id=5'
    );
    assert.equal(resCuatro.status, 200);
    assert.equal(resCuatro.body.length, 1);
    assert.equal(resCuatro.body[0].id, 9);

    const resVacio = await ctx.api.get(
      '/api/incidencias?estado=cerrada&prioridad=critica'
    );
    assert.equal(resVacio.status, 200);
    assert.deepEqual(resVacio.body, []);
  });

  it('devuelve 400 cuando se pasan filtros con valores inválidos', async () => {
    const res = await ctx.api.get(
      '/api/incidencias?estado=inventado&prioridad=extrema&usuario_id=abc&equipo_id=0'
    );

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Datos de entrada inválidos');
    assert.deepEqual(res.body.details, [
      {
        campo: 'estado',
        mensaje: 'El campo estado debe ser uno de: abierta, en_proceso, resuelta, cerrada'
      },
      {
        campo: 'prioridad',
        mensaje: 'El campo prioridad debe ser uno de: baja, media, alta, critica'
      },
      {
        campo: 'usuario_id',
        mensaje: 'El filtro usuario_id debe ser un número entero positivo'
      },
      {
        campo: 'equipo_id',
        mensaje: 'El filtro equipo_id debe ser un número entero positivo'
      }
    ]);
  });

  it('devuelve una incidencia existente por id con nombre de usuario y código/nombre de equipo', async () => {
    const res = await ctx.api.get('/api/incidencias/1');

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.titulo, 'El equipo no arranca tras corte de luz');
    assert.equal(res.body.usuario_nombre, 'Laura Martín Gómez');
    assert.equal(res.body.equipo_codigo, 'PC-INF-01');
    assert.equal(res.body.equipo_nombre, 'Ordenador Dell OptiPlex 7010');
  });

  it('devuelve 404 al consultar una incidencia inexistente y 400 si el id es inválido', async () => {
    const notFound = await ctx.api.get('/api/incidencias/999');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error, 'Incidencia no encontrada');

    const badId = await ctx.api.get('/api/incidencias/no-num');
    assert.equal(badId.status, 400);
    assert.equal(badId.body.details[0].campo, 'id');
  });

  it('crea una incidencia válida aplicando estado abierta y prioridad media por defecto', async () => {
    const res = await ctx.api.post('/api/incidencias').send({
      titulo: 'Ratón inalámbrico sin respuesta',
      descripcion: 'No responde aunque se han cambiado las pilas.',
      usuario_id: 5,
      equipo_id: 6
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.id, 11);
    assert.equal(res.body.estado, 'abierta');
    assert.equal(res.body.prioridad, 'media');
    assert.equal(res.body.usuario_nombre, 'Sofía Herrera Blanco');
    assert.equal(res.body.equipo_codigo, 'POR-RRH-01');
    assert.equal(res.body.equipo_nombre, 'Portátil HP ProBook 450 G10');
    assert.ok(res.body.creado_en);
    assert.ok(res.body.actualizado_en);
  });

  it('crea una incidencia respetando estado y prioridad explícitos cuando se envían', async () => {
    const res = await ctx.api.post('/api/incidencias').send({
      titulo: 'Fallo eléctrico en proyector',
      descripcion: 'Se apaga a los dos minutos de encenderse.',
      estado: 'en_proceso',
      prioridad: 'critica',
      usuario_id: 2,
      equipo_id: 5
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.estado, 'en_proceso');
    assert.equal(res.body.prioridad, 'critica');
  });

  it('devuelve 400 indicando qué campo falla cuando usuario_id o equipo_id no existen al crear', async () => {
    const resUsuario = await ctx.api.post('/api/incidencias').send({
      titulo: 'Fallo de prueba',
      descripcion: 'Descripción de prueba',
      usuario_id: 999,
      equipo_id: 1
    });
    assert.equal(resUsuario.status, 400);
    assert.equal(resUsuario.body.error, 'No existe ningún usuario con id 999');
    assert.deepEqual(resUsuario.body.details, [
      { campo: 'usuario_id', mensaje: 'No existe ningún usuario con id 999' }
    ]);

    const resEquipo = await ctx.api.post('/api/incidencias').send({
      titulo: 'Fallo de prueba',
      descripcion: 'Descripción de prueba',
      usuario_id: 1,
      equipo_id: 888
    });
    assert.equal(resEquipo.status, 400);
    assert.equal(resEquipo.body.error, 'No existe ningún equipo con id 888');
    assert.deepEqual(resEquipo.body.details, [
      { campo: 'equipo_id', mensaje: 'No existe ningún equipo con id 888' }
    ]);

    const resAmbos = await ctx.api.post('/api/incidencias').send({
      titulo: 'Fallo de prueba',
      descripcion: 'Descripción de prueba',
      usuario_id: 999,
      equipo_id: 888
    });
    assert.equal(resAmbos.status, 400);
    assert.equal(resAmbos.body.error, 'El usuario y el equipo indicados no existen');
    assert.deepEqual(resAmbos.body.details, [
      { campo: 'usuario_id', mensaje: 'No existe ningún usuario con id 999' },
      { campo: 'equipo_id', mensaje: 'No existe ningún equipo con id 888' }
    ]);
  });

  it('devuelve 400 con todos los errores cuando faltan campos o estado/prioridad son inválidos', async () => {
    const res = await ctx.api.post('/api/incidencias').send({
      titulo: '',
      descripcion: '  ',
      estado: 'pendiente',
      prioridad: 'urgente',
      usuario_id: 'uno',
      equipo_id: -3
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Datos de entrada inválidos');
    assert.deepEqual(res.body.details, [
      { campo: 'titulo', mensaje: 'El campo título es obligatorio' },
      { campo: 'descripcion', mensaje: 'El campo descripción es obligatorio' },
      {
        campo: 'estado',
        mensaje: 'El campo estado debe ser uno de: abierta, en_proceso, resuelta, cerrada'
      },
      {
        campo: 'prioridad',
        mensaje: 'El campo prioridad debe ser uno de: baja, media, alta, critica'
      },
      {
        campo: 'usuario_id',
        mensaje: 'El campo usuario_id debe ser un número entero positivo'
      },
      {
        campo: 'equipo_id',
        mensaje: 'El campo equipo_id debe ser un número entero positivo'
      }
    ]);
  });

  it('edita una incidencia completa con PUT cambiando actualizado_en pero no creado_en', async () => {
    const antes = await ctx.api.get('/api/incidencias/6');
    assert.equal(antes.body.estado, 'cerrada');

    const res = await ctx.api.put('/api/incidencias/6').send({
      titulo: 'Error de controlador reabierto',
      descripcion: 'Vuelve a reproducirse el fallo al imprimir desde LibreOffice.',
      estado: 'abierta',
      prioridad: 'alta',
      usuario_id: 5,
      equipo_id: 6
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 6);
    assert.equal(res.body.titulo, 'Error de controlador reabierto');
    assert.equal(res.body.estado, 'abierta');
    assert.equal(res.body.prioridad, 'alta');
    assert.equal(res.body.usuario_id, 5);
    assert.equal(res.body.usuario_nombre, 'Sofía Herrera Blanco');
    assert.equal(res.body.equipo_id, 6);
    assert.equal(res.body.equipo_codigo, 'POR-RRH-01');
    assert.equal(res.body.creado_en, antes.body.creado_en);
    assert.notEqual(res.body.actualizado_en, antes.body.actualizado_en);
  });

  it('devuelve 400 al editar si faltan estado/prioridad o si usuario_id/equipo_id no existen, y 404 si no existe', async () => {
    const faltaEstado = await ctx.api.put('/api/incidencias/1').send({
      titulo: 'Título válido',
      descripcion: 'Descripción válida',
      usuario_id: 1,
      equipo_id: 1
    });
    assert.equal(faltaEstado.status, 400);
    assert.deepEqual(
      faltaEstado.body.details.map((d) => d.campo),
      ['estado', 'prioridad']
    );

    const fkInexistente = await ctx.api.put('/api/incidencias/1').send({
      titulo: 'Título válido',
      descripcion: 'Descripción válida',
      estado: 'en_proceso',
      prioridad: 'alta',
      usuario_id: 999,
      equipo_id: 1
    });
    assert.equal(fkInexistente.status, 400);
    assert.deepEqual(fkInexistente.body.details, [
      { campo: 'usuario_id', mensaje: 'No existe ningún usuario con id 999' }
    ]);

    const notFound = await ctx.api.put('/api/incidencias/999').send({
      titulo: 'No existe',
      descripcion: 'No existe',
      estado: 'abierta',
      prioridad: 'media',
      usuario_id: 1,
      equipo_id: 1
    });
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error, 'Incidencia no encontrada');
  });

  it('elimina una incidencia existente y luego devuelve 404 al consultarla', async () => {
    const delRes = await ctx.api.delete('/api/incidencias/1');

    assert.equal(delRes.status, 204);
    assert.equal(delRes.text, '');

    const getRes = await ctx.api.get('/api/incidencias/1');
    assert.equal(getRes.status, 404);
    assert.equal(getRes.body.error, 'Incidencia no encontrada');
  });

  it('devuelve 404 al intentar borrar una incidencia que no existe', async () => {
    const res = await ctx.api.delete('/api/incidencias/999');

    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Incidencia no encontrada');
  });
});
