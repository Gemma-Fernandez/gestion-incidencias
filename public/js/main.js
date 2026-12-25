import { clearAlert } from './components.js';
import { initEquipos, loadEquipos } from './equipos.js';
import {
  initIncidencias,
  loadIncidencias,
  refreshIncidenciaCatalogs
} from './incidencias.js';
import { initUsuarios, loadUsuarios } from './usuarios.js';

const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

async function activateTab(tabName) {
  clearAlert();

  for (const btn of tabButtons) {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  }

  for (const panel of tabPanels) {
    panel.hidden = panel.id !== `panel-${tabName}`;
  }

  if (tabName === 'incidencias') {
    await refreshIncidenciaCatalogs();
    await loadIncidencias();
  } else if (tabName === 'usuarios') {
    await loadUsuarios();
  } else if (tabName === 'equipos') {
    await loadEquipos();
  }
}

function initTabs() {
  for (const btn of tabButtons) {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initIncidencias();
  initUsuarios({ onChange: refreshIncidenciaCatalogs });
  initEquipos({ onChange: refreshIncidenciaCatalogs });
  initTabs();
  await activateTab('incidencias');
});
