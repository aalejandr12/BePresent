# 📝 BePresent - Convenciones y Mejores Prácticas

## 🎯 Propósito

Este documento establece las convenciones de código, mejores prácticas y guías de estilo para mantener el proyecto BePresent limpio, mantenible y libre de "código espagueti".

---

## 📐 Convenciones de Código

### Nomenclatura

**Funciones**:
```javascript
// ✅ CORRECTO: camelCase para funciones
function procesarMarcacion(data) { }
function createLogEvent(ss, data) { }
function extraerFecha(dateTimeString) { }

// ❌ INCORRECTO: snake_case, PascalCase
function procesar_marcacion(data) { }
function ProcessMarcacion(data) { }
```

**Constantes**:
```javascript
// ✅ CORRECTO: UPPER_SNAKE_CASE
const SPREADSHEET_ID = '1c3MXpr7z...';
const ACTION_TO_STATE = { };
const CONFIG = { };

// ❌ INCORRECTO: camelCase
const spreadsheetId = '...';
const actionToState = { };
```

**Parámetros y Variables**:
```javascript
// ✅ CORRECTO: camelCase, nombres descriptivos
const targetRow = 5;
const debugLogs = [];
const marcacionSheet = ss.getSheetByName('Marcacion');

// ❌ INCORRECTO: nombres ambiguos
const tr = 5;
const logs = [];
const sheet = ss.getSheetByName('Marcacion');
```

### Comentarios

**JSDoc para funciones públicas**:
```javascript
/**
 * Procesa una marcación de asistencia.
 * 
 * @param {Object} data - Datos de la marcación
 * @param {String} data.email - Email del usuario
 * @param {String} data.accion - Acción realizada
 * @param {String} data.timestamp - Timestamp ISO
 * @param {String} data.horaFormateada - Hora en formato dd/mm/yyyy HH:MM:SS
 * @returns {Object} {success, message, debugLogs, marcacionRow}
 * 
 * @example
 * const result = procesarMarcacion({
 *   email: 'user@aeropost.com',
 *   accion: 'Entrada',
 *   timestamp: new Date().toISOString(),
 *   horaFormateada: '14/01/2026 08:30:00'
 * });
 */
function procesarMarcacion(data) { }
```

**Comentarios inline**:
```javascript
// ✅ CORRECTO: Explica el "por qué", no el "qué"
// Buscar en cualquier columna (D,E,F,G) porque el usuario puede tener
// marcaciones parciales y necesitamos encontrar la fecha del día
const dateValue = rowEntrada || rowSalidaComer || rowRegresoComer || rowSalida;

// ❌ INCORRECTO: Repite lo que el código hace
// Obtener el valor de la fecha
const dateValue = rowEntrada || rowSalidaComer || rowRegresoComer || rowSalida;
```

**Secciones del código**:
```javascript
// ================================================================
// GESTIÓN DE EVENTOS (LOG) - EVENT SOURCING
// ================================================================

// ... funciones relacionadas ...

// ================================================================
// PROCESAMIENTO DE MARCACIÓN - COMPENSATING TRANSACTION
// ================================================================
```

---

## 🏗️ Arquitectura y Patrones

### Single Responsibility Principle (SRP)

**✅ CORRECTO**: Cada función tiene una única responsabilidad
```javascript
// Función 1: Solo crea evento en Log
function createLogEvent(ss, data) {
  // ...
}

// Función 2: Solo procesa marcación
function procesaMarcacionInternal(ss, data, logId) {
  // ...
}

// Función 3: Solo actualiza evento en Log
function updateLogEvent(ss, logId, result) {
  // ...
}
```

**❌ INCORRECTO**: Función que hace demasiadas cosas
```javascript
function procesarTodo(data) {
  // Crear evento
  // Validar usuario
  // Escribir marcación
  // Actualizar usuario
  // Enviar email
  // Actualizar evento
  // 200+ líneas de código...
}
```

### Separation of Concerns

**Backend (Codigo.gs)**:
- ✅ Lógica de negocio
- ✅ Validación de datos
- ✅ Persistencia (Google Sheets)
- ✅ Notificaciones (Email)
- ❌ NO: Lógica de UI
- ❌ NO: Estilos CSS

**Frontend (Index.html)**:
- ✅ UI/UX
- ✅ Autenticación
- ✅ Estado local
- ✅ Interacción del usuario
- ❌ NO: Lógica de negocio
- ❌ NO: Validación crítica

### Event Sourcing

**Flujo obligatorio**:
1. Crear evento PENDIENTE en Log
2. Procesar transacción
3. Actualizar evento a COMPLETADO/ERROR

```javascript
// ✅ CORRECTO
const logId = createLogEvent(ss, data);
const result = procesaMarcacionInternal(ss, data, logId);
updateLogEvent(ss, logId, result);

// ❌ INCORRECTO: Procesar sin registrar evento
const result = procesaMarcacionInternal(ss, data);
```

---

## 🔍 Debugging y Logging

### Logger.log vs debugLogs

**Logger.log**: Para debugging interno (Apps Script)
```javascript
Logger.log('Iniciando procesamiento...');
Logger.log('Usuario encontrado: ' + usuario.nombre);
```

**debugLogs**: Para diagnóstico visible al frontend/email
```javascript
const debugLogs = [];
debugLogs.push('=== BÚSQUEDA DE FILA ===');
debugLogs.push('Fecha de hoy extraída: "' + today + '"');
return { success: true, debugLogs: debugLogs };
```

### Niveles de Log

```javascript
// 🔍 INFO: Información general
Logger.log('Marcación procesada correctamente');

// ⚠️ WARNING: Situaciones inesperadas pero manejables
Logger.log('⚠️ No hay valores de fecha en ninguna columna');

// ❌ ERROR: Errores que requieren atención
Logger.log('❌ ERROR: Usuario no encontrado');

// 🔴 CRITICAL: Errores que rompen funcionalidad
Logger.log('🔴 ERROR CRÍTICO: ' + error.toString());
```

### Funciones de Test

**Siempre incluir**:
```javascript
/**
 * Función de prueba para simular marcación.
 * PERSONALIZAR: email, acción, horaFormateada.
 */
function testMarcacion() {
  const dataPrueba = { /* ... */ };
  const resultado = procesarMarcacion(dataPrueba);
  // Logs legibles
  return resultado;
}
```

---

## 🚫 Anti-Patrones a Evitar

### 1. Magic Numbers

**❌ INCORRECTO**:
```javascript
sheet.getRange(rowIndex, 7).setValue('COMPLETADO');
sheet.getRange(rowIndex, 9).setValue(new Date());
```

**✅ CORRECTO**:
```javascript
const ESTADO_COLUMN = 7;
const ULTIMO_INTENTO_COLUMN = 9;

sheet.getRange(rowIndex, ESTADO_COLUMN).setValue('COMPLETADO');
sheet.getRange(rowIndex, ULTIMO_INTENTO_COLUMN).setValue(new Date());
```

### 2. Código Duplicado

**❌ INCORRECTO**:
```javascript
// En función A
const dia = String(fecha.getDate()).padStart(2, '0');
const mes = String(fecha.getMonth() + 1).padStart(2, '0');
const anio = fecha.getFullYear();

// En función B (duplicado)
const dia = String(fecha.getDate()).padStart(2, '0');
const mes = String(fecha.getMonth() + 1).padStart(2, '0');
const anio = fecha.getFullYear();
```

**✅ CORRECTO**:
```javascript
// Función reutilizable
function formatearFecha(fecha) {
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const anio = fecha.getFullYear();
  return `${dia}/${mes}/${anio}`;
}
```

### 3. Funciones Muy Largas

**❌ INCORRECTO**: Función de 200+ líneas

**✅ CORRECTO**: Extraer en subfunciones
```javascript
function procesarMarcacion(data) {
  validarDatos(data);
  const logId = crearEvento(data);
  const resultado = procesarTransaccion(data, logId);
  actualizarEvento(logId, resultado);
  notificar(resultado);
  return resultado;
}
```

### 4. Nombres Ambiguos

**❌ INCORRECTO**:
```javascript
function process(d) {
  const r = doSomething(d);
  return r;
}
```

**✅ CORRECTO**:
```javascript
function procesarMarcacion(data) {
  const resultado = validarYGuardarMarcacion(data);
  return resultado;
}
```

### 5. Callbacks Anidados (Callback Hell)

**❌ INCORRECTO**:
```javascript
getData(function(a) {
  getMoreData(a, function(b) {
    getEvenMoreData(b, function(c) {
      // ...
    });
  });
});
```

**✅ CORRECTO**:
```javascript
const a = getData();
const b = getMoreData(a);
const c = getEvenMoreData(b);
```

---

## ✅ Validación y Manejo de Errores

### Validación Temprana

```javascript
// ✅ CORRECTO: Validar al inicio
function procesarMarcacion(data) {
  if (!data.email || !data.accion || !data.timestamp || !data.horaFormateada) {
    return {
      success: false,
      message: 'Datos incompletos en la petición',
      debugLogs: ['ERROR: Datos incompletos']
    };
  }
  
  // Continuar con lógica principal...
}
```

### Try-Catch Apropiado

```javascript
// ✅ CORRECTO: Try-catch en funciones principales
function procesarMarcacion(data) {
  try {
    // Lógica principal
  } catch (error) {
    Logger.log('Error en procesarMarcacion: ' + error.toString());
    return {
      success: false,
      message: 'Error interno del servidor: ' + error.toString(),
      debugLogs: ['ERROR CRÍTICO: ' + error.toString()]
    };
  }
}

// ❌ INCORRECTO: Try-catch vacío que oculta errores
try {
  // ...
} catch (e) { }
```

---

## 📦 Estructura de Respuestas

### Respuesta Estándar

```javascript
// ✅ CORRECTO: Estructura consistente
return {
  success: true,             // Boolean: Si la operación fue exitosa
  message: 'Mensaje para UI', // String: Para mostrar al usuario
  marcacionRow: 5,           // Number: Datos adicionales
  debugLogs: []              // Array: Logs de diagnóstico
};
```

### Respuesta de Error

```javascript
// ✅ CORRECTO: Incluir detalles del error
return {
  success: false,
  error: error.toString(),    // String: Descripción técnica
  message: 'Mensaje amigable', // String: Para el usuario
  debugLogs: ['ERROR: ...']
};
```

---

## 🔄 Git y Versionado

### Mensajes de Commit

**Formato**: `tipo: descripción breve`

**Tipos**:
- `feat`: Nueva funcionalidad
- `fix`: Corrección de bug
- `docs`: Documentación
- `refactor`: Refactorización sin cambio de funcionalidad
- `test`: Agregar/modificar tests
- `chore`: Tareas de mantenimiento

**Ejemplos**:
```bash
✅ git commit -m "feat: Agregar sistema de reintentos automáticos"
✅ git commit -m "fix: Corregir búsqueda de filas por fecha"
✅ git commit -m "docs: Actualizar ARQUITECTURA.md con nuevos patrones"
✅ git commit -m "refactor: Extraer lógica de validación a función separada"

❌ git commit -m "cambios"
❌ git commit -m "fix bugs"
❌ git commit -m "actualizacion"
```

### Branching

**main**: Código en producción
```bash
git checkout main
```

**develop**: Desarrollo activo
```bash
git checkout -b develop
```

**feature/**: Nuevas funcionalidades
```bash
git checkout -b feature/reportes-mensuales
```

**fix/**: Correcciones de bugs
```bash
git checkout -b fix/busqueda-filas
```

---

## 📊 Testing

### Tests Manuales

**Antes de cada despliegue**:
```javascript
// 1. Test de conexión
testConnection()

// 2. Test de marcación
testMarcacion()

// 3. Test de cada acción
// - Entrada
// - Salida a Comer
// - Regreso de Comer
// - Salida
```

### Casos de Prueba

| Caso | Entrada | Resultado Esperado |
|------|---------|-------------------|
| Usuario nuevo, primera marcación | Email nuevo, Entrada | Nueva fila en Marcacion |
| Usuario existente, segunda marcación | Email existente, Salida a Comer | Actualizar columna E |
| Usuario no registrado | Email no en Usuarios | Error + Email a admin |
| Datos incompletos | Sin email | Error validation |

---

## 🎨 Frontend (Index.html)

### Evitar Inline Styles

**❌ INCORRECTO**:
```html
<button style="color: red; margin: 10px;">Botón</button>
```

**✅ CORRECTO**:
```html
<button class="text-red-500 m-2">Botón</button>
```

### Clases Semánticas

**❌ INCORRECTO**:
```html
<div class="box1">...</div>
```

**✅ CORRECTO**:
```html
<div class="dashboard-card">...</div>
```

### Funciones Event Handler

```javascript
// ✅ CORRECTO: Función con nombre descriptivo
function registrarMarcacion(accion, btn) {
  // Validaciones
  if (btn.disabled || btn.dataset.processing) return;
  
  // Lógica
  // ...
}

// ❌ INCORRECTO: Callback anónimo inline
btn.addEventListener('click', function() { /* ... */ });
```

---

## 📅 Mantenimiento del Código

### Revisión Periódica

**Cada 3 meses**:
- [ ] Revisar funciones >50 líneas (refactorizar si es posible)
- [ ] Eliminar código comentado innecesario
- [ ] Actualizar comentarios obsoletos
- [ ] Verificar que constantes sigan vigentes
- [ ] Revisar logs para eliminar redundancias

### Documentación Actualizada

**Después de cada cambio significativo**:
- [ ] Actualizar JSDoc de funciones modificadas
- [ ] Actualizar ARQUITECTURA.md si cambia el diseño
- [ ] Agregar entry en README.md > Changelog
- [ ] Actualizar DEPLOYMENT.md si cambia configuración

---

## 🚀 Performance

### Google Sheets API

**❌ INCORRECTO**: Múltiples llamadas
```javascript
for (let i = 1; i < 100; i++) {
  const valor = sheet.getRange(i, 1).getValue(); // 100 llamadas API
}
```

**✅ CORRECTO**: Una sola llamada
```javascript
const data = sheet.getDataRange().getValues(); // 1 llamada API
for (let i = 1; i < data.length; i++) {
  const valor = data[i][0];
}
```

### Evitar Búsquedas Redundantes

**❌ INCORRECTO**:
```javascript
const usuario1 = findUserByEmail(sheet, email); // Búsqueda 1
// ... código ...
const usuario2 = findUserByEmail(sheet, email); // Búsqueda 2 (redundante)
```

**✅ CORRECTO**:
```javascript
const usuario = findUserByEmail(sheet, email); // Búsqueda única
// Reutilizar 'usuario' en todo el código
```

---

## 📚 Recursos Adicionales

- **Apps Script Best Practices**: https://developers.google.com/apps-script/guides/support/best-practices
- **Google Sheets API**: https://developers.google.com/sheets/api
- **Firebase Auth**: https://firebase.google.com/docs/auth
- **JavaScript Clean Code**: Clean Code by Robert C. Martin

---

## ✅ Checklist de Código Limpio

Antes de hacer commit:

- [ ] ¿Las funciones tienen nombres descriptivos?
- [ ] ¿Hay comentarios JSDoc en funciones públicas?
- [ ] ¿Los comentarios explican el "por qué", no el "qué"?
- [ ] ¿No hay código duplicado?
- [ ] ¿No hay funciones >100 líneas?
- [ ] ¿No hay números mágicos sin explicación?
- [ ] ¿Las constantes están en UPPER_SNAKE_CASE?
- [ ] ¿El código sigue el patrón de arquitectura?
- [ ] ¿Se implementaron guard clauses para prevenir race conditions?
- [ ] ¿Los modales están fuera de contenedores con transforms?
- [ ] ¿La jerarquía de z-index está documentada?

---

## 🛡️ Patrón: Guard Clauses + Race Condition Prevention

### Contexto del Problema

**Escenario**: Usuario hace doble-clic rápidamente en botón de modal

**Riesgo**:
- Múltiples peticiones al backend
- Datos duplicados en base de datos
- Estados inconsistentes en UI

### Solución Implementada

**Archivo**: `Index.html`, función `showUbicacionModal()`, líneas ~730-830

**Implementación**:
```javascript
const showUbicacionModal = (email, onComplete) => {
    const modal = document.getElementById('ubicacion-modal');
    const btnOficina = document.getElementById('btn-oficina-central');
    const btnHome = document.getElementById('btn-home-office');
    
    // 1. Variable de estado para prevenir race conditions
    let isProcessing = false;
    
    // 2. Función para bloquear UI
    const setProcessingState = (clickedBtn) => {
        btnOficina.disabled = true;
        btnHome.disabled = true;
        btnOficina.classList.add('opacity-50', 'cursor-not-allowed');
        btnHome.classList.add('opacity-50', 'cursor-not-allowed');
        
        const textEl = clickedBtn.querySelector('div p.font-bold');
        if (textEl) {
            clickedBtn.dataset.originalText = textEl.textContent;
            textEl.textContent = "Guardando...";
        }
    };
    
    // 3. Función para resetear estado
    const resetButtons = () => {
        isProcessing = false;
        btnOficina.disabled = false;
        btnHome.disabled = false;
        btnOficina.classList.remove('opacity-50', 'cursor-not-allowed');
        btnHome.classList.remove('opacity-50', 'cursor-not-allowed');
        
        [btnOficina, btnHome].forEach(btn => {
            const textEl = btn.querySelector('div p.font-bold');
            if (textEl && btn.dataset.originalText) {
                textEl.textContent = btn.dataset.originalText;
            }
        });
    };
    
    // 4. Handler con guard clause
    const handleUbicacionSelection = (ubicacion, btnClicked) => {
        // ⚠️ CRÍTICO: Guard clause PRIMERO
        if (isProcessing) {
            console.warn('[UBICACIÓN] Ya se está procesando, ignorando clic');
            return; // ← Salida temprana
        }
        
        // Marcar como procesando INMEDIATAMENTE (antes de async)
        isProcessing = true;
        setProcessingState(btnClicked);
        
        google.script.run
            .withSuccessHandler((result) => {
                if (result.success) {
                    showToast(`Ubicación guardada: ${ubicacion}`, 'check_circle', 1500);
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                    
                    // Habilitar botón Entrada
                    setButtonDisabled('entrada', false);
                    setButtonDisabled('salidaComer', true);
                    setButtonDisabled('regresoComer', true);
                    setButtonDisabled('salida', true);
                    
                    if (onComplete) onComplete();
                } else {
                    resetButtons();
                }
            })
            .withFailureHandler((err) => {
                console.error('[UBICACIÓN] Error:', err);
                showToast('Error al guardar ubicación', 'error', 3000);
                resetButtons();
            })
            .guardarUbicacionUsuario(email, ubicacion);
    };
    
    // 5. Asignar event listeners
    btnOficina.onclick = () => handleUbicacionSelection('Oficina Central', btnOficina);
    btnHome.onclick = () => handleUbicacionSelection('Home Office', btnHome);
    
    // 6. Mostrar modal
    modal.classList.remove('hidden');
    modal.classList.add('flex');
};
```

### Flujo de Protección

```
┌─────────────────────────────────────────┐
│  Usuario hace CLICK 1                   │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│  handleUbicacionSelection()             │
│  ├─ if (isProcessing) return;           │
│  │  └─ isProcessing = false ✅          │
│  ├─ Guard pasa                          │
│  ├─ isProcessing = true                 │
│  ├─ setProcessingState()                │
│  │  ├─ Disable ambos botones            │
│  │  └─ Texto → "Guardando..."           │
│  └─ google.script.run...                │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│  Request ENVIADO al backend             │
│  (procesando...)                        │
└──────────────┬──────────────────────────┘
               │
               │  ← Usuario hace CLICK 2 (doble-clic)
               │
               ↓
┌─────────────────────────────────────────┐
│  handleUbicacionSelection()             │
│  ├─ if (isProcessing) return;           │
│  │  └─ isProcessing = true ❌           │
│  ├─ Guard BLOQUEA                       │
│  └─ return (NO hace nada)               │
└──────────────┬──────────────────────────┘
               ↓
          (Ignorado)
               
               ↓
┌─────────────────────────────────────────┐
│  Backend responde                       │
│  withSuccessHandler()                   │
│  ├─ showToast()                         │
│  ├─ Cerrar modal                        │
│  ├─ Habilitar botón Entrada             │
│  └─ isProcessing queda true (correcto)  │
│     (ya no se necesita)                 │
└─────────────────────────────────────────┘
```

### Puntos Críticos

**✅ DO (Hacer)**:
1. **Guard PRIMERO**: Verificar `isProcessing` antes de cualquier operación
2. **Set INMEDIATO**: Activar flag ANTES de operaciones async
3. **Reset en TODOS los casos**: Success, error, timeout
4. **Feedback visual**: Cambiar texto, deshabilitar botones
5. **Console warnings**: Log intentos bloqueados para debugging

**❌ DON'T (No hacer)**:
1. ~~Set flag DESPUÉS de async operation~~
2. ~~Olvidar reset en error handler~~
3. ~~Confiar solo en `disabled` attribute (puede ser manipulado)~~
4. ~~Usar timeouts arbitrarios en lugar de flags~~
5. ~~Silent blocking (siempre log cuando se bloquea)~~

### Aplicación a Otros Casos

**Template reutilizable**:
```javascript
// 1. Declarar flag en closure
let isProcessing = false;

// 2. Crear handler con guard
const handleAction = (data) => {
    // GUARD: Prevenir race condition
    if (isProcessing) {
        console.warn('[ACTION] Ya procesando, ignorando');
        return;
    }
    
    // Marcar como procesando
    isProcessing = true;
    disableUI();
    
    // Operación async
    performAsyncOperation(data)
        .then(() => {
            // Success
            isProcessing = false;
            enableUI();
        })
        .catch(() => {
            // Error
            isProcessing = false;
            resetUI();
        });
};
```

---

## 🎨 Patrón: CSS Positioning Fix para Modales

### Contexto del Problema

**Escenario**: Modal con `position: fixed` no cubre toda la pantalla

**Síntomas**:
- Backdrop solo cubre porción de pantalla
- Modal no está verdaderamente centrado
- `inset-0` no llega a los bordes del viewport

### Causa Raíz Técnica

**Propiedades CSS que crean Stacking Context**:
```css
.parent {
    transform: translate(0, 0);    /* ❌ Crea stacking context */
    filter: blur(0);                /* ❌ Crea stacking context */
    perspective: 1000px;            /* ❌ Crea stacking context */
    will-change: transform;         /* ❌ Crea stacking context */
}
```

**Comportamiento**:
- Cuando existe stacking context en un ancestro
- `position: fixed` se posiciona relativo al contexto, **NO** al viewport
- `inset-0` cubre solo el contenedor padre, no toda la pantalla

**❌ Código problemático**:
```html
<div class="app-shell view-fade"> <!-- tiene transform/filter -->
  <div id="view-dashboard">
    <div id="ubicacion-modal" class="fixed inset-0 z-50">
      <!-- ❌ NO cubre toda la pantalla -->
      <!-- Se posiciona relativo a .app-shell, no a viewport -->
    </div>
  </div>
</div>
```

### Solución Implementada

**Archivo**: `Index.html`, líneas ~330-380

**✅ Código correcto**:
```html
<div class="app-shell view-fade">
  <div id="view-login">
    <!-- Login form -->
  </div>
  
  <img class="corner-logo" src="..." /> <!-- z-50 -->
  
  <div id="view-dashboard">
    <!-- Dashboard content -->
    <!-- NO incluye modal aquí -->
  </div>
</div> <!-- ← CERRAR app-shell -->

<!-- ✅ Toast FUERA del app-shell (hijo directo de <body>) -->
<div id="toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 hidden">
  <!-- Toast content -->
</div>

<!-- ✅ Modal FUERA del app-shell (hijo directo de <body>) -->
<div id="ubicacion-modal" class="fixed inset-0 z-[100] hidden items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
  <!-- Modal content -->
</div>

</body>
</html>
```

### Jerarquía de Elementos

```
<body>                                    ← Viewport
  ├─ <div class="app-shell">             ← Contenedor con transforms
  │   ├─ #view-login
  │   ├─ .corner-logo (z-50)
  │   └─ #view-dashboard
  │       └─ (contenido)
  │
  ├─ #toast (z-50)                       ← HIJO DIRECTO de <body>
  │   └─ position: fixed funciona ✅
  │
  └─ #ubicacion-modal (z-100)            ← HIJO DIRECTO de <body>
      └─ position: fixed funciona ✅
```

### Z-Index Hierarchy

**Definición clara de capas**:
```
z-100: Modal de ubicación    (máxima prioridad, overlay completo)
z-50:  Toast notifications    (temporal, esquina inferior)
z-50:  Logo decorativo        (esquina superior derecha)
z-auto: Dashboard, login      (contenido normal)
```

**Reglas**:
1. **Modales**: Siempre z-index > 50
2. **Toasts/Alerts**: z-50 (suficiente para estar sobre contenido)
3. **Logo**: z-50 (decorativo, no interactivo)
4. **Contenido**: z-auto (default)

### Regla General

> **"Elementos con `position: fixed` que deben cubrir el viewport completo DEBEN ser hijos directos de `<body>`, no estar dentro de contenedores con `transform`, `filter`, o `perspective`"**

### Checklist para Modales

Antes de implementar un modal:

- [ ] ¿El modal es hijo directo de `<body>`?
- [ ] ¿Ningún ancestro tiene `transform`, `filter`, o `perspective`?
- [ ] ¿Tiene z-index mayor que otros elementos fixed?
- [ ] ¿Usa `inset-0` para cubrir toda la pantalla?
- [ ] ¿Tiene backdrop con blur/opacidad?
- [ ] ¿Se puede cerrar con ESC o click outside?
- [ ] ¿Tiene transiciones suaves (fade in/out)?

### Debugging CSS Positioning

**Verificar stacking context**:
```javascript
// En DevTools Console
const element = document.getElementById('ubicacion-modal');
let parent = element.parentElement;

while (parent) {
    const styles = window.getComputedStyle(parent);
    const hasTransform = styles.transform !== 'none';
    const hasFilter = styles.filter !== 'none';
    const hasPerspective = styles.perspective !== 'none';
    
    if (hasTransform || hasFilter || hasPerspective) {
        console.warn('Stacking context encontrado:', parent, {
            transform: styles.transform,
            filter: styles.filter,
            perspective: styles.perspective
        });
    }
    
    parent = parent.parentElement;
}
```

**Solución rápida en DevTools**:
```javascript
// Temporalmente mover modal a <body>
const modal = document.getElementById('ubicacion-modal');
document.body.appendChild(modal);
// Si ahora funciona, confirma que el problema es stacking context
```

---

## 📝 Documentación de Cambios

Cada vez que implementes cambios significativos:

### 1. Actualizar CHANGELOG.md

```markdown
## Versión X.Y.Z - DD/MM/YYYY

### ✨ Nuevas Funcionalidades
- **FEATURE**: Descripción de la funcionalidad
  - Detalles técnicos
  - Archivos modificados
  - Líneas de código relevantes

### 🐛 Correcciones
- **FIX**: Descripción del problema corregido
  - Causa raíz
  - Solución implementada
  - Prevención a futuro
```

### 2. Actualizar ARQUITECTURA.md

```markdown
## Nuevo Componente/Patrón

### Arquitectura
[Diagrama ASCII art]

### Flujo de Usuario
[Secuencia paso a paso]

### Implementación Técnica
[Código y explicación]
```

### 3. Actualizar este archivo (CODIGO_LIMPIO.md)

```markdown
## Nuevo Patrón

### Contexto del Problema
[Por qué era necesario]

### Solución Implementada
[Código y explicación]

### Aplicación a Otros Casos
[Template reutilizable]
```

### 4. Commit con mensaje descriptivo

```bash
git add .
git commit -m "feat: Implementar patrón X para resolver Y"
git commit -m "fix: Corregir problema Z con solución W"
git commit -m "docs: Actualizar documentación con patrón X"
```

---

## 🎯 Mantener Código Limpio a Largo Plazo

### Revisión Semanal

**Cada semana**:
- [ ] Leer código nuevo añadido
- [ ] Buscar oportunidades de refactorización
- [ ] Verificar que siga principios SOLID
- [ ] Actualizar documentación si es necesario

### Revisión Mensual

**Cada mes**:
- [ ] Revisar funciones >50 líneas
- [ ] Eliminar código muerto
- [ ] Actualizar dependencias
- [ ] Revisar performance de queries

### Revisión Trimestral

**Cada 3 meses**:
- [ ] Auditoría completa de código
- [ ] Revisión de arquitectura
- [ ] Planificación de refactorización mayor
- [ ] Actualización de documentación completa

- [ ] ¿Hay manejo de errores apropiado?
- [ ] ¿Las respuestas tienen estructura consistente?
- [ ] ¿Se pueden escribir tests para esta función?
- [ ] ¿La documentación está actualizada?

---

## 🎬 Patrón: Token + Listener Management para Transiciones

### Contexto del Problema

**Escenario**: Sistema de transiciones entre vistas (login ↔ dashboard)

**Riesgo**:
- Listeners de `transitionend` pueden quedar "colgados"
- Si la transición se interrumpe, listener nunca dispara
- Si se llama `showView()` varias veces seguidas, listeners antiguos pueden activar incorrectamente
- Resultado: pantalla se queda oscura (ambos views hidden)

### Causa Raíz Técnica

```javascript
// ❌ Código original problemático
const showView = (toDashboard) => {
    const hideEl = toDashboard ? loginView : dashboardView;
    
    hideEl.classList.add('view-hidden');
    
    // Problem: Este listener puede quedar "colgado"
    const onEnd = (e) => {
        if (e.propertyName !== 'opacity') return;
        hideEl.classList.add('hidden'); // ← Ocultará aunque no deba
        hideEl.removeEventListener('transitionend', onEnd);
    };
    hideEl.addEventListener('transitionend', onEnd);
};
```

**Secuencia problemática**:
```
showView(true)  → listener A agregado
showView(true)  → listener A nunca dispara (transición interrumpida)
                  listener B agregado
showView(false) → listener A dispara (VIEJO)
                  hideEl.classList.add('hidden') ← INCORRECTO
                  loginView se oculta aunque debería estar visible
RESULTADO: Pantalla oscura (ambos views hidden)
```

### Solución Implementada

**Archivo**: `Index.html`, líneas ~876-922

**Implementación**:
```javascript
// 1. Variable de token global
let viewToken = 0;

const showView = (toDashboard) => {
    const showEl = toDashboard ? dashboardView : loginView;
    const hideEl = toDashboard ? loginView : dashboardView;

    if (!showEl || !hideEl) return;

    // 2. Incrementar token para esta llamada
    const token = ++viewToken;

    // Mostrar elemento
    showEl.classList.remove('hidden');
    void showEl.offsetHeight;
    showEl.classList.remove('view-hidden');
    showEl.classList.add('view-visible');

    // Preparar elemento a ocultar
    hideEl.classList.remove('hidden'); // Permite transición incluso si estaba hidden
    void hideEl.offsetHeight;
    hideEl.classList.remove('view-visible');
    hideEl.classList.add('view-hidden');

    // 3. Función que valida token antes de ejecutarse
    const finalizeHide = () => {
        // Si ya hubo otro cambio de vista, no hagas nada
        if (token !== viewToken) return;
        hideEl.classList.add('hidden');
    };

    // 4. Fallback: si transitionend no dispara en 320ms, ocultamos igual
    const fallback = setTimeout(finalizeHide, 320);

    // 5. Usar { once: true } para eliminar listener automáticamente
    hideEl.addEventListener(
        'transitionend',
        (e) => {
            if (e.propertyName !== 'opacity') return;
            clearTimeout(fallback);
            finalizeHide();
        },
        { once: true }  // ← Listener se elimina automáticamente
    );
};
```

### Protecciones Implementadas

**1. Token para Invalidar Listeners Antiguos**:
```javascript
const token = ++viewToken;
const finalizeHide = () => {
    if (token !== viewToken) return; // Guard invalida listeners viejos
    hideEl.classList.add('hidden');
};
```
- Cada `showView()` incrementa token
- Listener solo ejecuta si token sigue siendo válido
- Si cambió de vista, listener retorna sin hacer nada

**2. `{ once: true }` para Eliminar Automáticamente**:
```javascript
hideEl.addEventListener('transitionend', handler, { once: true });
// Listener se elimina automáticamente después de disparar
// Imposible que quede "colgado"
```

**3. Fallback con setTimeout**:
```javascript
const fallback = setTimeout(finalizeHide, 320);
hideEl.addEventListener('transitionend', (e) => {
    clearTimeout(fallback);
    finalizeHide(); // Si dispara, cancela timeout
}, { once: true });

// Si transitionend NO dispara en 320ms:
// → setTimeout ejecuta finalizeHide() de todas formas
// → Token sigue validando, así que es seguro
```

**4. Permitir Transición Incluso si Estaba Hidden**:
```javascript
hideEl.classList.remove('hidden'); // ← IMPORTANTE
void hideEl.offsetHeight; // Forzar reflow
hideEl.classList.remove('view-visible');
hideEl.classList.add('view-hidden');
// Ahora la transición se aplica correctamente
```

### Flujo de Protección Correcto

```
showView(true)  [token=1]
├─ hideEl = loginView
├─ finalizeHide guardará token=1
└─ listener A se agrega con token=1

showView(true)  [token=2, interrumpe transición anterior]
├─ hideEl = loginView
├─ finalizeHide guardará token=2
└─ listener B se agrega con token=2
    listener A nunca dispara (ok, transición interrumpida)

showView(false) [token=3]
├─ hideEl = dashboardView
├─ finalizeHide guardará token=3
└─ listener C se agrega con token=3

Si listener A dispara (porque transición se reanudó):
├─ Verifica: if (token 1 !== viewToken 3) return;
├─ Return sin hacer nada ← SEGURO
└─ dashboardView NO se oculta

listener C dispara correctamente:
├─ Verifica: if (token 3 === viewToken 3) ✓
└─ dashboardView se oculta correctamente
```

### Mejoras Complementarias

**En `resetSessionUi()`**:
```javascript
const resetSessionUi = () => {
    // Apagar spinner (por si quedó pegado)
    setLoginLoading(false);
    
    // ... resto de resets ...
    
    // Cerrar modal de ubicación
    const modal = document.getElementById('ubicacion-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    
    showView(false);
};
```

**En logout handler**:
```javascript
// ❌ ANTES: Doble reset
logoutBtn.addEventListener('click', async () => {
    await signOut(auth);
    resetSessionUi(); // Manual reset
});
// onAuthStateChanged también hace resetSessionUi()
// → Race condition posible

// ✅ DESPUÉS: Una sola fuente de verdad
logoutBtn.addEventListener('click', async () => {
    await signOut(auth);
    // NO llamar resetSessionUi() aquí
    // onAuthStateChanged se encargará
});
```

### Testing en Consola

```javascript
// Verificar qué views están visibles
console.log(document.getElementById('view-login').className);
console.log(document.getElementById('view-dashboard').className);

// Debería mostrar uno con "view-visible" y otro con "view-hidden"
// NUNCA ambos con "hidden"

// Ver token actual
console.log('viewToken:', viewToken);

// Simular cambios rápidos
showView(true);
showView(true);
showView(false);
// Debería funcionar sin dejar pantalla oscura
```

### Aplicación a Otros Casos

Este patrón es reutilizable para:
- Transiciones entre vistas/tabs
- Modales que abren/cierran
- Tooltips con animaciones
- Cualquier elemento con transición CSS que pueda cambiar rápidamente

**Template genérico**:
```javascript
let operationToken = 0;

const transitionElement = (element, action) => {
    const token = ++operationToken;
    
    const finalize = () => {
        if (token !== operationToken) return;
        // Ejecutar acción final
    };
    
    const timeout = setTimeout(finalize, 300);
    
    element.addEventListener('transitionend', (e) => {
        clearTimeout(timeout);
        finalize();
    }, { once: true });
};
```

---

**Última actualización**: 16 de enero de 2026

**Mantenido por**: Equipo de Desarrollo Aeropost

---

*"Cualquier tonto puede escribir código que una computadora entienda. Los buenos programadores escriben código que los humanos puedan entender."* - Martin Fowler
