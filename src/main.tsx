import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// 🔄 MIGRACIÓN DE DATOS: Limpiar datos de localStorage con estructura o nombres viejos
const SCHEMA_VERSION = 'v3';
const storedVersion = localStorage.getItem('axionsystem_schema_version');
if (storedVersion !== SCHEMA_VERSION) {
  // Limpiar todos los datos del seed para forzar recarga con datos genéricos
  localStorage.removeItem('axionsystem_movimientos');
  localStorage.removeItem('axionsystem_tecnicos');
  localStorage.removeItem('axionsystem_activos');
  localStorage.removeItem('axionsystem_fichas');
  localStorage.setItem('axionsystem_schema_version', SCHEMA_VERSION);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
