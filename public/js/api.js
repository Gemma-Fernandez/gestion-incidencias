/**
 * Cliente HTTP centralizado: único punto de la aplicación que llama a fetch().
 */
async function request(url, options = {}) {
  const config = {
    method: options.method || 'GET',
    headers: {}
  };

  if (options.body !== undefined) {
    config.headers['Content-Type'] = 'application/json';
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    const networkError = new Error('No se pudo conectar con el servidor');
    networkError.status = 0;
    networkError.details = [];
    throw networkError;
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || `Error en la petición (código ${response.status})`
    );
    error.status = response.status;
    error.details = Array.isArray(data?.details) ? data.details : [];
    throw error;
  }

  return data;
}

export const api = {
  getUsuarios() {
    return request('/api/usuarios');
  },
  createUsuario(payload) {
    return request('/api/usuarios', { method: 'POST', body: payload });
  },
  updateUsuario(id, payload) {
    return request(`/api/usuarios/${id}`, { method: 'PUT', body: payload });
  },
  deleteUsuario(id) {
    return request(`/api/usuarios/${id}`, { method: 'DELETE' });
  },

  getEquipos() {
    return request('/api/equipos');
  },
  createEquipo(payload) {
    return request('/api/equipos', { method: 'POST', body: payload });
  },
  updateEquipo(id, payload) {
    return request(`/api/equipos/${id}`, { method: 'PUT', body: payload });
  },
  deleteEquipo(id) {
    return request(`/api/equipos/${id}`, { method: 'DELETE' });
  },

  getIncidencias(filters = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    }
    const query = params.toString();
    return request(query ? `/api/incidencias?${query}` : '/api/incidencias');
  },
  createIncidencia(payload) {
    return request('/api/incidencias', { method: 'POST', body: payload });
  },
  updateIncidencia(id, payload) {
    return request(`/api/incidencias/${id}`, { method: 'PUT', body: payload });
  },
  deleteIncidencia(id) {
    return request(`/api/incidencias/${id}`, { method: 'DELETE' });
  }
};
