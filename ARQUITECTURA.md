# BePresent - Documentación de Arquitectura

## 📋 Índice

1. [Visión General](#visión-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Estructura de Archivos](#estructura-de-archivos)
4. [Flujos de Datos](#flujos-de-datos)
5. [Patrones de Diseño](#patrones-de-diseño)
6. [Modelo de Datos](#modelo-de-datos)
7. [Guía de Mantenimiento](#guía-de-mantenimiento)

---

## 🎯 Visión General

**BePresent** es un sistema de control de asistencia empresarial que implementa patrones avanzados de arquitectura para garantizar integridad de datos y alta disponibilidad.

### Características Principales

- ✅ **Event Sourcing**: Registro inmutable de todas las operaciones
- ✅ **Compensating Transactions**: Reintentos automáticos ante fallos
- ✅ **Firebase Authentication**: Autenticación segura con Google OAuth
- ✅ **Validación de dominio**: Solo usuarios @aeropost.com
- ✅ **Auditoría completa**: Logs detallados de todas las operaciones
- ✅ **Emails automáticos**: Notificaciones en errores críticos

---

## 🏗️ Arquitectura del Sistema

### Componentes

```
┌─────────────────────────────────────────────────────────────┐
│                         FRONTEND                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Firebase    │  │  Index.html  │  │  TailwindCSS │      │
│  │     Auth     │  │   (SPA)      │  │   Styling    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                    google.script.run
                            │
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                         BACKEND                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Codigo.gs (Apps Script)                 │   │
│  │                                                       │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌───────────┐ │   │
│  │  │ Event        │  │ Marcación    │  │  Usuarios │ │   │
│  │  │ Sourcing     │→ │ Processing   │→ │  Update   │ │   │
│  │  └──────────────┘  └──────────────┘  └───────────┘ │   │
│  │                                                       │   │
│  │  ┌──────────────┐  ┌──────────────┐                │   │
│  │  │ Compensating │  │   Email      │                │   │
│  │  │ Transactions │  │   Alerts     │                │   │
│  │  └──────────────┘  └──────────────┘                │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    GOOGLE SHEETS                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │   Log    │  │Marcacion │  │ Usuarios │                  │
│  │ (Audit)  │  │ (Records)│  │ (Master) │                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 Estructura de Archivos

### Archivos del Proyecto

```
BePresent/
│
├── Codigo.gs                    # Backend Apps Script (1055 líneas)
│   ├── CONFIGURACIÓN GLOBAL     # Constantes y configuración
│   ├── FUNCIÓN DOGET            # Servir HTML
│   ├── FUNCIÓN PRINCIPAL        # procesarMarcacion() - Entry point
│   ├── EVENT SOURCING           # createLogEvent(), updateLogEvent()
│   ├── PROCESAMIENTO            # procesaMarcacionInternal(), writeMarcacion()
│   ├── FUNCIONES AUXILIARES     # findUserByEmail(), extraerFecha()
│   ├── SISTEMA DE REINTENTOS    # retryFailedEvents()
│   ├── ALERTAS EMAIL            # sendUserNotFoundEmail(), enviarLogsPorEmail()
│   ├── DEBUGGING                # testConnection(), testMarcacion()
│   └── LECTURA FRONTEND         # obtenerMarcacionesHoy()
│
├── Index.html                   # Frontend SPA (998 líneas)
│   ├── HTML Structure           # Dashboard y Login views
│   ├── TailwindCSS              # Estilos y animaciones
│   ├── Firebase Auth            # Autenticación Google OAuth
│   ├── Clock & UI Logic         # Reloj en tiempo real
│   ├── Marcación Handlers       # registrarMarcacion()
│   └── State Management         # applySheetData(), loadSheetDataFromAppsScript()
│
├── ESTRUCTURA_SHEETS.md         # Documentación de hojas Google Sheets
├── ARQUITECTURA.md              # Este archivo
└── .git/                        # Control de versiones
```

---

## 🔄 Flujos de Datos

### 1. Flujo de Marcación (Happy Path)

```
1. Usuario hace clic en botón "Entrada"
   ↓
2. Frontend: registrarMarcacion()
   - Captura timestamp exacto
   - Bloquea botón (previene doble-clic)
   - Muestra icono loading
   ↓
3. google.script.run.procesarMarcacion(payload)
   ↓
4. Backend: procesarMarcacion()
   - Valida datos recibidos
   ↓
5. createLogEvent()
   - Busca usuario en hoja Usuarios
   - Genera ID auto-incremental
   - Crea evento PENDIENTE en Log
   ↓
6. procesaMarcacionInternal()
   - writeMarcacion(): Busca fila por email+fecha
     • Si existe: Actualiza columna específica
     • Si no existe: Crea nueva fila
   - updateUserStatus(): Actualiza estado en Usuarios
   ↓
7. updateLogEvent()
   - Marca evento como COMPLETADO
   - Registra fila afectada
   ↓
8. enviarLogsPorEmail()
   - Envía logs de diagnóstico por email
   ↓
9. Response → Frontend
   - Incluye success, message, debugLogs
   ↓
10. handleMarcacionSuccess()
    - Muestra toast de confirmación
    - Recarga estado desde servidor
    - Habilita siguiente botón
```

### 2. Flujo de Error y Recuperación

```
Si falla procesaMarcacionInternal():
   ↓
1. updateLogEvent() → Estado: ERROR
   ↓
2. Evento queda en Log con estado ERROR
   ↓
3. Trigger ejecuta retryFailedEvents() cada 5 min
   ↓
4. Reintenta hasta 5 veces
   ↓
5. Si falla 5 veces → sendMaxRetryEmail()
   ↓
6. Administrador recibe alerta crítica
```

### 3. Flujo de Login

```
1. Usuario hace clic en "Continuar con Google"
   ↓
2. Firebase Auth → signInWithPopup()
   ↓
3. Valida dominio @aeropost.com
   ↓
4. Si válido:
   - loadSheetDataFromAppsScript()
   - obtenerMarcacionesHoy() lee estado actual
   - applySheetData() habilita/deshabilita botones
   - switchToDashboard()
   ↓
5. Si inválido:
   - signOut()
   - Toast de error
```

---

## 🎨 Patrones de Diseño

### 1. Event Sourcing

**Propósito**: Garantizar auditoría completa de todas las operaciones.

**Implementación**:
- Cada marcación crea un evento inmutable en la hoja `Log`
- Estados: PENDIENTE → COMPLETADO / ERROR
- Nunca se borran eventos, solo se actualizan

**Ventajas**:
- Auditoría completa
- Trazabilidad total
- Debugging facilitado
- Cumplimiento legal

### 2. Compensating Transactions

**Propósito**: Recuperación automática ante fallos temporales.

**Implementación**:
- Eventos ERROR se reintentan automáticamente
- Trigger time-driven cada 5 minutos
- Máximo 5 reintentos
- Email de alerta al fallar definitivamente

**Ventajas**:
- Alta disponibilidad
- Recuperación automática
- Reduce intervención manual

### 3. Single Responsibility Principle (SRP)

**Implementación**:
- Cada función tiene una responsabilidad única
- `procesarMarcacion()` → Orquestación
- `createLogEvent()` → Solo Log
- `writeMarcacion()` → Solo Marcacion
- `updateUserStatus()` → Solo Usuarios

**Ventajas**:
- Código mantenible
- Fácil testing
- Reusabilidad

### 4. Separation of Concerns

**Implementación**:
```
Frontend (Index.html):
- UI/UX
- Autenticación
- Estado local
- Modal de selección de ubicación

Backend (Codigo.gs):
- Lógica de negocio
- Persistencia
- Validación
- Notificaciones
- Guardado de ubicación del usuario
```

### 5. Guard Clauses Pattern

**Propósito**: Prevenir race conditions y múltiples ejecuciones simultáneas.

**Implementación en Modal de Ubicación**:
```javascript
const handleUbicacionSelection = (ubicacion, btnClicked) => {
    // GUARD: Prevenir múltiples clics
    if (isProcessing) {
        console.warn('[UBICACIÓN] Ya se está procesando, ignorando clic');
        return; // ← Salida temprana
    }
    
    // Marcar como procesando INMEDIATAMENTE
    isProcessing = true;
    setProcessingState(btnClicked);
    
    // Operación async...
    google.script.run
        .withSuccessHandler((result) => {
            // Reset flag on complete
            isProcessing = false;
        })
        .withFailureHandler((err) => {
            // Reset flag on error
            resetButtons();
        })
        .guardarUbicacionUsuario(email, ubicacion);
};
```

**Ventajas**:
- Previene race conditions
- Evita múltiples peticiones simultáneas
- Feedback visual inmediato
- Recuperación ante errores

---

## 📍 Sistema de Modal de Ubicación

### Arquitectura del Modal

**Componentes**:
```
┌─────────────────────────────────────────┐
│          <body>                         │
│  ┌───────────────────────────────────┐  │
│  │     app-shell container          │  │
│  │  (con CSS transform/filter)      │  │
│  │  ┌─────────────────────────────┐ │  │
│  │  │   view-login               │ │  │
│  │  └─────────────────────────────┘ │  │
│  │  ┌─────────────────────────────┐ │  │
│  │  │   corner-logo (z-50)       │ │  │
│  │  └─────────────────────────────┘ │  │
│  │  ┌─────────────────────────────┐ │  │
│  │  │   view-dashboard           │ │  │
│  │  └─────────────────────────────┘ │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │   toast (z-50)                   │  │ ← FUERA de app-shell
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │   ubicacion-modal (z-100)        │  │ ← FUERA de app-shell
│  │   ┌─────────────────────────┐    │  │
│  │   │ backdrop (blur)         │    │  │
│  │   │  ┌───────────────────┐  │    │  │
│  │   │  │ Modal Content    │  │    │  │
│  │   │  │ ┌─────────────┐  │  │    │  │
│  │   │  │ │ Oficina     │  │  │    │  │
│  │   │  │ └─────────────┘  │  │    │  │
│  │   │  │ ┌─────────────┐  │  │    │  │
│  │   │  │ │ Home Office │  │  │    │  │
│  │   │  │ └─────────────┘  │  │    │  │
│  │   │  └───────────────────┘  │    │  │
│  │   └─────────────────────────┘    │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### Problema de CSS Transform y Position Fixed

**❌ PROBLEMA ORIGINAL**:
```html
<div class="app-shell view-fade"> <!-- tiene transform/filter -->
  <div id="view-dashboard">
    <div id="ubicacion-modal" class="fixed inset-0">
      <!-- Modal NO cubre toda la pantalla -->
    </div>
  </div>
</div>
```

**Causa Raíz**:
- Cuando un elemento padre tiene `transform`, `filter`, o `perspective`
- Crea un nuevo **stacking context**
- `position: fixed` ya NO se posiciona relativo al viewport
- Se posiciona relativo al ancestro con transform

**✅ SOLUCIÓN IMPLEMENTADA**:
```html
<div class="app-shell view-fade">
  <div id="view-dashboard">
    <!-- contenido del dashboard -->
  </div>
</div> <!-- ← Cierre del app-shell -->

<!-- Modal FUERA del app-shell -->
<div id="ubicacion-modal" class="fixed inset-0 z-[100]">
  <!-- Modal SÍ cubre toda la pantalla -->
</div>
```

**Resultado**:
- Modal es hijo directo de `<body>`
- `position: fixed` funciona correctamente
- Backdrop cubre toda la pantalla
- z-index: 100 garantiza que está sobre todo lo demás

### Z-Index Hierarchy

```
z-index: 100 → Modal de Ubicación (máxima prioridad)
z-index: 50  → Logo Aeropost (decorativo)
z-index: 50  → Toast (notificaciones)
z-index: auto → Dashboard, Login, etc.
```

### Flujo de Usuario - Primera Entrada del Día

```
1. Usuario hace login
   ↓
2. loadSheetDataFromAppsScript()
   google.script.run.obtenerMarcacionesHoy(email)
   ↓
3. Backend verifica marcaciones del día
   const marcacionesHoy = sheet.getDataRange()
     .getValues()
     .filter(row => 
       row[0].includes(email) && 
       esHoy(row[2]) &&
       row[4] === "Entrada"
     );
   ↓
4. Si marcacionesHoy.length === 0:
   return { requiereUbicacion: true, ... }
   ↓
5. Frontend detecta flag
   if (data.requiereUbicacion) {
     showUbicacionModal(email, () => {
       // Callback: habilita botón Entrada
     });
   }
   ↓
6. Modal se muestra (z-100, backdrop blur)
   Usuario ve dos opciones:
   - 📍 Oficina Central
   - 🏠 Home Office
   ↓
7. Usuario hace clic en una opción
   handleUbicacionSelection(ubicacion, btnClicked)
   ↓
8. Guard clause verifica isProcessing
   if (isProcessing) return; // ← CRÍTICO
   ↓
9. Flag activado + Botones bloqueados
   isProcessing = true;
   btnOficina.disabled = true;
   btnHome.disabled = true;
   textEl.textContent = "Guardando...";
   ↓
10. Backend guarda ubicación
    google.script.run.guardarUbicacionUsuario(email, ubicacion)
    → Usuarios sheet columna D
    ↓
11. Success handler
    - showToast("Ubicación guardada: ...")
    - Modal oculto (classList.add('hidden'))
    - setButtonDisabled('entrada', false)
    - Otros botones permanecen disabled
    ↓
12. Usuario ahora puede hacer Entrada
    registrarMarcacion('Entrada')
    → writeMarcacion() lee ubicación de Usuarios
    → Crea fila en Marcacion con ubicación
```

---

## 💾 Modelo de Datos

### Hoja: Log (Audit Trail)

| Columna | Nombre           | Tipo      | Descripción                          |
|---------|------------------|-----------|--------------------------------------|
| A       | ID               | Number    | Auto-incremental único               |
| B       | Timestamp        | DateTime  | Fecha/hora del evento                |
| C       | Email            | String    | Email del usuario                    |
| D       | Nombre           | String    | Nombre completo del usuario          |
| E       | Acción           | String    | Entrada/Salida a Comer/etc.          |
| F       | Hora Marcada     | String    | Hora formateada (dd/mm/yyyy HH:MM:SS)|
| G       | Estado           | String    | PENDIENTE/COMPLETADO/ERROR           |
| H       | Intentos         | Number    | Contador de reintentos               |
| I       | Último Intento   | DateTime  | Fecha/hora del último reintento      |
| J       | Mensaje Error    | String    | Descripción del error si aplica      |
| K       | ID Asistencia    | Number    | Fila afectada en Marcacion           |

### Hoja: Marcacion (Registros Diarios)

| Columna | Nombre                | Tipo      | Descripción                    |
|---------|-----------------------|-----------|--------------------------------|
| A       | Código                | Number    | Código de empleado             |
| B       | Nombre                | String    | Nombre completo                |
| C       | Lugar de Marcaje      | String    | Ubicación (Home Office)        |
| D       | Hora de Entrada       | String    | Primera marcación del día      |
| E       | Hora Inicio Almuerzo  | String    | Salida a comer                 |
| F       | Hora Retorno Almuerzo | String    | Regreso de comer               |
| G       | Hora de Salida        | String    | Última marcación del día       |
| H       | Correo                | String    | Email (clave de búsqueda)      |

**Regla de negocio**: Una fila por usuario por día. Las columnas se llenan progresivamente.

### Hoja: Usuarios (Catálogo Maestro)

| Columna | Nombre     | Tipo   | Descripción                    |
|---------|------------|--------|--------------------------------|
| A       | Código     | Number | Código único de empleado       |
| B       | Nombre     | String | Nombre completo                |
| C       | Estado     | String | Online/Offline/Break           |
| D       | Ubicación  | String | Última ubicación conocida      |
| E       | Correo     | String | Email corporativo (único)      |

---

## 🛠️ Guía de Mantenimiento

### Agregar Nueva Acción de Marcación

**Ejemplo**: Agregar "Pausa Café"

1. **Actualizar constantes** (Codigo.gs):
```javascript
const ACTION_TO_STATE = {
  // ...existentes
  'Pausa Café': 'Break'  // Nuevo
};

const ACTION_TO_COLUMN = {
  // ...existentes
  'Pausa Café': 8  // Nueva columna I
};
```

2. **Agregar columna en Marcacion**:
   - Insertar nueva columna I en Google Sheets
   - Header: "Hora Pausa Café"

3. **Actualizar Frontend** (Index.html):
   - Agregar nuevo botón en HTML
   - Agregar handler en `attachMarcacionHandlers()`
   - Actualizar `applySheetData()` para lógica de habilitación

### Cambiar Configuración de Reintentos

```javascript
const CONFIG = {
  MAX_RETRY: 10,        // De 5 a 10 intentos
  RETRY_INTERVAL: 2,    // De 5 a 2 minutos
  // ...
};
```

Actualizar también el trigger en Apps Script Editor.

### Agregar Validación de Negocio

**Ejemplo**: No permitir marcar "Salida" sin haber marcado "Entrada"

En `procesaMarcacionInternal()`:
```javascript
// Antes de writeMarcacion()
if (data.accion === 'Salida') {
  // Verificar si existe entrada del día
  const marcacionHoy = obtenerMarcacionesHoy(data.email);
  if (!marcacionHoy || !marcacionHoy.entrada) {
    return {
      success: false,
      error: 'Debe marcar Entrada antes de Salida',
      message: 'Acción no permitida'
    };
  }
}
```

### Debugging de Producción

1. **Ver logs en Apps Script**:
   - Editor Apps Script → Ver → Registros
   - O → Ver → Ejecuciones (historial)

2. **Revisar emails de diagnóstico**:
   - Cada marcación envía logs a ADMIN_EMAIL
   - Contiene toda la traza de búsqueda de fila

3. **Ejecutar función de prueba**:
   ```javascript
   // En Apps Script Editor
   testMarcacion()  // Simula marcación con logs
   ```

### Backup y Versionado

**Google Sheets**:
- Archivo → Historial de versiones → Ver historial
- Restaurar versión anterior si es necesario

**Código**:
- Todo el código está versionado en Git
- Cada cambio tiene commit descriptivo
- Revisar: `git log --oneline`

---

## 📊 Métricas y Monitoreo

### Indicadores Clave

1. **Eventos COMPLETADO vs ERROR** (Hoja Log):
   - `=COUNTIF(Log!G:G, "COMPLETADO")`
   - `=COUNTIF(Log!G, "ERROR")`

2. **Tasa de éxito**:
   - `=COMPLETADOS / (COMPLETADOS + ERRORES) * 100`

3. **Usuarios activos hoy**:
   - `=COUNTA(UNIQUE(FILTER(Marcacion!H:H, Marcacion!D:D<>"")))`

---

## 🚀 Despliegue a Producción

### Checklist Pre-Producción

- [ ] Todos los usuarios registrados en hoja `Usuarios`
- [ ] Trigger de reintentos configurado (cada 5 min)
- [ ] Email de diagnóstico desactivado (dejar solo errores)
- [ ] Firebase Auth con dominio @aeropost.com validado
- [ ] Testing con 5+ usuarios simultáneos
- [ ] Backup de Google Sheets realizado
- [ ] Documentación actualizada

### Pasos de Despliegue

1. **Deshabilitar emails de éxito**:
   ```javascript
   // En procesarMarcacion()
   // Comentar: enviarLogsPorEmail(data, result, logId);
   ```

2. **Configurar trigger**:
   - Apps Script → Triggers → Add Trigger
   - Function: `retryFailedEvents`
   - Event: Time-driven
   - Type: Minutes timer
   - Interval: Every 5 minutes

3. **Comunicar a usuarios**:
   - URL de la aplicación
   - Instrucciones de uso
   - Contacto de soporte

---

## 📞 Contacto y Soporte

**Administrador del Sistema**: caramirez@aeropost.com

**Repositorio Git**: Local en `C:\Users\Alejandro Garcia\Downloads\BePresent`

**Última actualización**: 14 de enero de 2026

---

## 📝 Historial de Cambios

| Fecha       | Versión | Cambios                                                    |
|-------------|---------|-------------------------------------------------------------|
| 2026-01-15  | 1.1.0   | 🐛 Fix crítico: Validación timestamps en updateUserStatus() |
|             |         | ✨ Nueva función: corregirEstadosUsuarios()                |
|             |         | 📧 Mejoras en emails de diagnóstico con métricas           |
|             |         | 🎨 UI: Botones de acceso rápido a formularios              |
| 2026-01-14  | 1.0.2   | Feature: Logs de diagnóstico por email                     |
| 2026-01-14  | 1.0.1   | Fix: Renombrar funciones para evitar conflicto             |
| 2026-01-14  | 1.0.0   | Release inicial con Event Sourcing completo                |

---

## 🛠️ Sistema de Mantenimiento (v1.1.0)

### Función: corregirEstadosUsuarios()

**Propósito**: Corregir estados de usuarios que fueron corruptos por bugs de reintentos.

**Ubicación**: `Codigo.gs` líneas 1153-1268 (123 líneas)

**Algoritmo**:
```
PARA cada usuario EN hoja Usuarios:
  1. Leer email del usuario
  2. Buscar última acción COMPLETADO en Log para ese usuario
  3. Calcular estado esperado según ACTION_TO_STATE
  4. Comparar estado actual vs. estado esperado
  5. SI no coinciden:
       - Actualizar estado en hoja Usuarios
       - Registrar corrección en logs
       - Incrementar contador de corregidos
  6. SI coinciden:
       - Incrementar contador de sin cambios
  7. Continuar con siguiente usuario
  
RETORNAR estadísticas completas
```

**Ejemplo de uso**:
```javascript
// En Editor Apps Script
function ejecutarMantenimiento() {
  const resultado = corregirEstadosUsuarios();
  Logger.log('Usuarios corregidos: ' + resultado.corregidos);
  Logger.log('Usuarios sin cambios: ' + resultado.sinCambios);
  Logger.log('Total procesados: ' + resultado.total);
}
```

**Casos de uso**:
1. Después de desplegar fix de timestamps
2. Semanalmente como mantenimiento preventivo
3. Cuando un usuario reporte estado incorrecto
4. Después de restaurar backup de Google Sheets

---

## 🔍 Funciones Críticas Actualizadas (v1.1.0)

### updateUserStatus() v2 - Con Validación de Timestamps

**Firma antigua (v1.0.0)**:
```javascript
function updateUserStatus(sheet, email, accion)
```

**Firma nueva (v1.1.0)**:
```javascript
function updateUserStatus(sheet, email, accion, ss, timestamp)
```

**Cambios**:
- ✅ Agregados parámetros `ss` (Spreadsheet) y `timestamp`
- ✅ Validación de eventos más recientes antes de actualizar
- ✅ Prevención de corrupción por reintentos tardíos
- ✅ Logging detallado con emojis

**Lógica de validación**:
```javascript
// Leer todos los eventos del Log
const logData = logSheet.getDataRange().getValues();

// Buscar eventos COMPLETADO del mismo usuario
for (let i = 1; i < logData.length; i++) {
  if (emailFila === email && estadoFila === 'COMPLETADO') {
    const eventTime = new Date(logData[i][8]); // Columna última actualización
    const currentTime = new Date(timestamp);
    
    // Si existe evento más reciente, SKIP UPDATE
    if (eventTime > currentTime) {
      Logger.log('⚠️ Evento más reciente detectado, omitiendo actualización');
      return; // No actualizar
    }
  }
}

// Safe to update...
```

**Impacto**: Previene que reintentos sobrescriban estados actuales con datos antiguos.

---

## 📧 Sistema de Emails Mejorado (v1.1.0)

### enviarLogsPorEmail() v2

**Nuevas secciones agregadas**:

1. **📊 Resumen Ejecutivo**
   - Estado visual (✅/❌)
   - Información completa del usuario
   - Tiempo de procesamiento del reporte

2. **📅 Timeline Visual**
   ```
   🟢 08:00 AM  │  ✓ Entrada registrada: 08:45
   🔵 12:00 PM  │  ✓ Salida a comer: 12:30
   🟢 01:00 PM  │  ✓ Regreso de comer: 01:15
   ⚪ 05:00 PM  │  ✗ Salida: Pendiente
   ```

3. **📈 Métricas Calculadas**
   - ⏰ Hora de entrada
   - 🍽️ Tiempo en almuerzo
   - 💼 Horas trabajadas (estimadas)
   - 📍 Estado actual
   - ✓ Jornada completa

4. **🔍 Análisis de Integridad**
   - Detecta marcaciones faltantes
   - Valida orden cronológico
   - Alerta inconsistencias temporales

**Funciones auxiliares nuevas**:
```javascript
obtenerInfoUsuario(ss, email)           // Datos del usuario (nombre, rol, ubicación)
obtenerMarcacionesDelDia(ss, email)     // Todas las marcaciones de hoy
generarTimelineVisual(marcaciones)      // Timeline con emojis
calcularMetricasDia(marcaciones)        // Métricas de productividad
generarAnalisisIntegridad(marcaciones)  // Validaciones de datos
```

---

## 🎨 UI Updates (v1.1.0)

### Botones de Acceso Rápido

**Reemplazado**: Indicador "Inicio - [hora]"

**Agregados**: 4 botones de acceso rápido a formularios

| Botón | Descripción | URL |
|-------|-------------|-----|
| 📄 Constancias | Solicitar constancia laboral | Google Form |
| 🏖️ Vacaciones | Solicitar días de vacaciones | Google Form |
| 🎓 Capacitaciones | Inscribirse a cursos | Google Form |
| 📅 Mis Vacaciones | Consultar días disponibles | Google Sheets |

**Características técnicas**:
- Diseño consistente con UI existente
- Hover effects con borde `primary`
- Target `_blank` (nueva pestaña)
- Tooltips descriptivos
- Responsive con `flex-wrap`

**Código limpiado**:
- ❌ Eliminado elemento `#start-time`
- ❌ Eliminada función `updateStartTime()`
- ❌ Eliminado código `sessionStorage.startTimeLabel`

---

**Nota**: Este documento debe actualizarse con cada cambio significativo en la arquitectura o funcionalidad del sistema. Ver [CHANGELOG.md](CHANGELOG.md) para historial detallado de cambios.

---

## ⚠️ CAMBIOS TEMPORALES - Oficina Central (v1.3.2)

> [!WARNING]
> **IMPORTANTE**: Esta sección documenta cambios **TEMPORALES** implementados el 20/01/2026 por solicitud de HR.
> Es probable que se reviertan en pocos días. Todo el código relacionado está marcado con `// TEMPORAL HR`.

### Resumen de Cambios

**HR solicitó dos cambios temporales para usuarios de Oficina Central**:

1. **Entrada Automática**: Al seleccionar "Oficina Central", marcar entrada automáticamente
2. **Salida Deshabilitada**: Después de "Regreso de Comer", NO habilitar botón de Salida

### Flujo Modificado para Oficina Central

#### Diagrama de Flujo

```
┌──────────────────────────────────────────────────────────────┐
│                    USUARIO DE OFICINA CENTRAL                │
└──────────────────────────────────────────────────────────────┘
                            │
                            ↓
            1. Usuario hace login (Firebase Auth)
                            │
                            ↓
            2. Modal de ubicación se muestra
                            │
                            ↓
     3. Selecciona "📍 Oficina Central"
                            │
                            ↓
┌───────────────────────────────────────────────────────────────┐
│  TEMPORAL HR: marcarEntradaAutomatica(email, "Oficina Central")
│  • Valida ubicación = "Oficina Central"                       │
│  • Genera timestamp actual                                    │
│  • Construye objeto data {email, accion: "Entrada", ...}      │
│  • Ejecuta procesarMarcacion(data)                            │
│  • Retorna resultado al frontend                               │
└───────────────────────────────────────────────────────────────┘
                            │
                            ↓
           4. Modal se cierra automáticamente
                            │
                            ↓
      5. Botón "Entrada" muestra hora y está deshabilitado
      6. Botón "Salida a Comer" está habilitado
                            │
                            ↓
           7. Usuario marca "Salida a Comer" (normal)
                            │
                            ↓
           8. Usuario marca "Regreso de Comer" (normal)
                            │
                            ↓
┌───────────────────────────────────────────────────────────────┐
│  TEMPORAL HR: applySheetData() verifica ubicación             │
│  • Lee data.ubicacion de backend                              │
│  • if (data.ubicacion === 'Oficina Central')                  │
│      → setButtonDisabled('salida', true)                      │
│      → showToast("Usuarios de Oficina Central no marcan...")  │
│  • else                                                        │
│      → setButtonDisabled('salida', false)  [normal]           │
└───────────────────────────────────────────────────────────────┘
                            │
                            ↓
      9. Botón "Salida" permanece DESHABILITADO ❌
     10. Usuario NO puede marcar salida
```

#### Comparación de Flujos

| Paso | Oficina Central (TEMPORAL) | Home Office (NORMAL) |
|------|---------------------------|----------------------|
| 1 | Login | Login |
| 2 | Seleccionar ubicación → **ENTRADA AUTOMÁTICA** | Seleccionar ubicación |
| 3 | ❌ No hay botón entrada (ya marcado) | Marcar Entrada manual |
| 4 | Salida a Comer | Salida a Comer |
| 5 | Regreso de Comer | Regreso de Comer |
| 6 | **SALIDA DESHABILITADA ❌** | Marcar Salida ✅ |

### Funciones Temporales

#### 1. marcarEntradaAutomatica(email, ubicacion)

**Ubicación**: `Codigo.gs` líneas ~754-827

**Propósito**: Marca entrada automáticamente cuando usuario selecciona "Oficina Central"

**Firma**:
```javascript
function marcarEntradaAutomatica(email, ubicacion) {
  // Validación
  if (ubicacion !== 'Oficina Central') {
    return {success: false, message: 'Solo para Oficina Central'};
  }
  
  // Generar timestamp y datos
  const ahora = new Date();
  const horaFormateada = formatearFecha(ahora);
  const data = {
    email: email,
    accion: 'Entrada',
    timestamp: ahora.toISOString(),
    horaFormateada: horaFormateada
  };
  
  // Ejecutar flujo completo de marcación
  return procesarMarcacion(data);
}
```

**Flujo Interno**:
1. Validar que `ubicacion === 'Oficina Central'`
2. Generar timestamp actual automáticamente
3. Construir objeto `data` con formato idéntico al frontend
4. Llamar a `procesarMarcacion(data)` (función existente)
5. Retornar resultado `{success, message, debugLogs}`

**Event Sourcing**:
- Genera evento en hoja `Log` con acción "Entrada"
- Ejecuta `createLogEvent()` → `procesaMarcacionInternal()` → `updateLogEvent()`
- Mantiene arquitectura de event sourcing intacta

**Uso**:
```javascript
// Frontend: Modal de ubicación
google.script.run
  .withSuccessHandler(...)
  .marcarEntradaAutomatica(email, 'Oficina Central');
```

---

#### 2. obtenerMarcacionesHoy(email) - MODIFICADA

**Ubicación Modificación**: `Codigo.gs` líneas ~1476-1500

**Cambio**: Agrega campo `ubicacion` al objeto de retorno

**Antes (v1.3.1)**:
```javascript
return {
  entrada: entrada,
  salidaComer: salidaComer,
  regresoComer: regresoComer,
  salida: salida,
  requiereUbicacion: false
};
```

**Después (v1.3.2 - TEMPORAL HR)**:
```javascript
// TEMPORAL HR: Obtener ubicación de columna C (índice 2)
const UBICACION_IDX = 2; // Columna C
const ubicacion = row[UBICACION_IDX] || CONFIG.DEFAULT_LOCATION;

return {
  entrada: entrada,
  salidaComer: salidaComer,
  regresoComer: regresoComer,
  salida: salida,
  ubicacion: ubicacion, // ← NUEVO CAMPO
  requiereUbicacion: false
};
```

**Propósito**: Permitir al frontend leer la ubicación y condicionar botones

**Dato Retornado**: Valor de columna C (Lugar de Marcaje) de la hoja Marcacion

---

#### 3. applySheetData(data) - MODIFICADA (Frontend)

**Ubicación**: `Index.html` líneas ~579-595

**Cambio**: Lógica condicional en Paso 3 (después de Regreso de Comer)

**Antes (v1.3.1)**:
```javascript
} else if (!data.salida) {
    // Paso 3: Con regreso de comer, sin salida → Habilitar solo Salida
    updateStatusIndicator(3);
    setButtonDisabled('entrada', true);
    setButtonDisabled('salidaComer', true);
    setButtonDisabled('regresoComer', true);
    setButtonDisabled('salida', false); // ← Siempre habilita
}
```

**Después (v1.3.2 - TEMPORAL HR)**:
```javascript
} else if (!data.salida) {
    // Paso 3: Con regreso de comer, sin salida
    updateStatusIndicator(3);
    setButtonDisabled('entrada', true);
    setButtonDisabled('salidaComer', true);
    setButtonDisabled('regresoComer', true);
    
    // TEMPORAL HR: Verificar ubicación antes de habilitar Salida
    if (data.ubicacion === 'Oficina Central') {
        // NO habilitar botón Salida
        setButtonDisabled('salida', true); // ← Permanece deshabilitado
        showToast('⚠️ Usuarios de Oficina Central no marcan salida', 'info', 4000);
        console.log('[TEMPORAL HR] Salida deshabilitada para Oficina Central');
    } else {
        // Habilitar normalmente (Home Office u otras ubicaciones)
        setButtonDisabled('salida', false);
    }
}
```

**Lógica**: Lectura de `data.ubicacion` y decisión condicional

---

### Estructura de Datos

#### Hoja Marcacion - Columna C (Lugar de Marcaje)

| Valores Posibles | Comportamiento |
|-----------------|----------------|
| `"Oficina Central"` | Salida deshabilitada |
| `"Home Office"` | Flujo normal completo |
| Cualquier otro | Flujo normal completo |

**Origen del valor**: 
- Se guarda en hoja `Usuarios`, columna D (Ubicación)
- Se lee por `writeMarcacion()` al crear fila en Marcacion
- Se copia a columna C de la nueva fila

---

### Reversión de Cambios

#### Identificación de Código Temporal

Todo el código temporal está marcado con comentarios:

**Backend** (`Codigo.gs`):
```javascript
// TEMPORAL HR: ...
```

**Frontend** (`Index.html`):
```javascript
// TEMPORAL HR: ...
```

#### Pasos de Reversión

1. **Buscar comentarios**:
   ```bash
   grep -n "TEMPORAL HR" Codigo.gs
   grep -n "TEMPORAL HR" Index.html
   ```

2. **Eliminar o comentar líneas marcadas**:
   - `Codigo.gs`: Líneas ~754-827 (función completa `marcarEntradaAutomatica`)
   - `Codigo.gs`: Líneas ~1482-1488 (campo `ubicacion` en retorno)
   - `Index.html`: Líneas ~586-594 (lógica condicional)

3. **Revertir return en obtenerMarcacionesHoy()**:
   ```javascript
   // Eliminar línea:
   ubicacion: ubicacion, // TEMPORAL HR
   ```

4. **Revertir lógica en applySheetData()**:
   ```javascript
   // Reemplazar con:
   setButtonDisabled('salida', false);
   ```

5. **Actualizar CHANGELOG.md**: Agregar entrada de reversión

6. **Testing**: Ejecutar flujo completo de Home Office (4 marcaciones)

---

### Impacto en Arquitectura

**✅ Mantiene Event Sourcing**:
- `marcarEntradaAutomatica()` usa `procesarMarcacion()` existente
- Todos los eventos se registran en hoja `Log`
- No rompe patrón de compensating transactions

**✅ Mantiene Separación de Capas**:
- Backend maneja lógica de negocio
- Frontend maneja UI/UX y decisiones de habilitación
- No hay lógica de negocio en frontend (solo presentación)

**✅ Fácil Reversión**:
- Código marcado explícitamente
- Funciones aisladas (no mezclan lógica permanente y temporal)
- No modifica estructura de base de datos

**⚠️ Consideraciones**:
- Frontend ahora depende de campo `ubicacion` en respuesta
- Si se revierte backend sin revertir frontend → error potencial
- **Solución**: Revertir ambos simultáneamente

---

### Cronología de Decisión

| Fecha | Evento |
|-------|--------|
| 20/01/2026 | HR solicita cambios temporales |
| 20/01/2026 | Implementación completada (v1.3.2) |
| ~25/01/2026 (estimado) | HR solicita reversión |
| TBD | Reversión completada (v1.3.3) |

**Documentación Relacionada**:
- [CHANGELOG.md](CHANGELOG.md) - Versión 1.3.2 (detalle completo)
- [INDICE.md](INDICE.md) - Referencias cruzadas (si aplicable)
- Comentarios `// TEMPORAL HR` en código fuente

---
