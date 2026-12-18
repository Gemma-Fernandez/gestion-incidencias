-- Usuarios (el usuario id=5 queda sin incidencias asociadas para pruebas de borrado)
INSERT INTO usuarios (id, nombre, email, departamento, creado_en) VALUES
  (1, 'Laura Martín Gómez', 'laura.martin@centro.es', 'Informática', '2026-12-01 08:30:00'),
  (2, 'Carlos Ruiz Navarro', 'carlos.ruiz@centro.es', 'Administración', '2026-12-01 09:00:00'),
  (3, 'Elena Díaz Morales', 'elena.diaz@centro.es', 'Dirección', '2026-12-02 10:15:00'),
  (4, 'Javier López Serrano', 'javier.lopez@centro.es', 'Comercial', '2026-12-03 11:45:00'),
  (5, 'Sofía Herrera Blanco', 'sofia.herrera@centro.es', 'Recursos Humanos', '2026-12-04 12:00:00');

-- Equipos de todos los tipos (el equipo id=6 queda sin incidencias asociadas para pruebas de borrado)
INSERT INTO equipos (id, codigo, nombre, tipo, ubicacion, creado_en) VALUES
  (1, 'PC-INF-01', 'Ordenador Dell OptiPlex 7010', 'sobremesa', 'Aula 101', '2026-12-01 08:00:00'),
  (2, 'POR-DIR-01', 'Portátil Lenovo ThinkPad T14', 'portatil', 'Despacho Dirección', '2026-12-01 08:10:00'),
  (3, 'IMP-ADM-01', 'Impresora HP LaserJet Pro M404', 'impresora', 'Secretaría Planta 1', '2026-12-01 08:20:00'),
  (4, 'RED-PL1-01', 'Switch Cisco Catalyst 2960', 'red', 'Rack Planta 1', '2026-12-01 08:25:00'),
  (5, 'OTR-SAL-01', 'Proyector Epson EB-W49', 'otro', 'Salón de Actos', '2026-12-02 09:00:00'),
  (6, 'POR-RRH-01', 'Portátil HP ProBook 450 G10', 'portatil', 'Despacho RRHH', '2026-12-04 09:30:00');

-- Incidencias variadas en estado, prioridad y fechas (formato datetime('now') UTC)
INSERT INTO incidencias (id, titulo, descripcion, estado, prioridad, usuario_id, equipo_id, creado_en, actualizado_en) VALUES
  (1, 'El equipo no arranca tras corte de luz', 'Al pulsar el botón de encendido solo parpadea el LED frontal y no muestra señal en pantalla.', 'abierta', 'critica', 1, 1, '2026-12-10 09:30:00', '2026-12-10 09:30:00'),
  (2, 'Atasco continuo en bandeja de papel', 'La impresora marca atasco en la bandeja 2 aunque no queda ningún folio dentro.', 'en_proceso', 'alta', 2, 3, '2026-12-10 11:15:00', '2026-12-11 08:45:00'),
  (3, 'Cortes intermitentes de red en planta 1', 'Varios puestos pierden conexión cada 15 minutos durante las mañanas.', 'en_proceso', 'critica', 1, 4, '2026-12-11 10:00:00', '2026-12-12 09:20:00'),
  (4, 'Actualización pendiente de certificados', 'El navegador muestra advertencia de certificado caducado al acceder a la intranet.', 'resuelta', 'media', 3, 2, '2026-12-11 16:40:00', '2026-12-12 12:10:00'),
  (5, 'Lámpara del proyector con poco brillo', 'La imagen se ve tenue incluso con las persianas bajadas.', 'abierta', 'baja', 4, 5, '2026-12-12 09:05:00', '2026-12-12 09:05:00'),
  (6, 'Error de controlador al imprimir PDF', 'Los documentos con gráficos salen con caracteres ilegibles desde la última actualización.', 'cerrada', 'media', 2, 3, '2026-12-12 13:20:00', '2026-12-13 17:00:00'),
  (7, 'Ventilador muy ruidoso bajo carga', 'El equipo emite un zumbido constante al abrir varias aplicaciones.', 'abierta', 'baja', 1, 1, '2026-12-13 10:50:00', '2026-12-13 10:50:00'),
  (8, 'La batería no carga por encima del 20%', 'El indicador de carga se detiene al 20% aunque el cargador original esté conectado.', 'en_proceso', 'alta', 3, 2, '2026-12-14 08:30:00', '2026-12-15 10:00:00'),
  (9, 'Puerto HDMI sin señal de vídeo', 'Al conectar un portátil al proyector mediante HDMI indica sin señal.', 'resuelta', 'alta', 4, 5, '2026-12-15 12:15:00', '2026-12-16 09:45:00'),
  (10, 'Puerto 12 del switch sin enlace', 'El punto de red de la mesa central no enciende el LED de actividad.', 'abierta', 'media', 2, 4, '2026-12-16 14:25:00', '2026-12-16 14:25:00');
