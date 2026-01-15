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
- [ ] ¿Hay manejo de errores apropiado?
- [ ] ¿Las respuestas tienen estructura consistente?
- [ ] ¿Se pueden escribir tests para esta función?
- [ ] ¿La documentación está actualizada?

---

**Última actualización**: 14 de enero de 2026

**Mantenido por**: Equipo de Desarrollo Aeropost

---

*"Cualquier tonto puede escribir código que una computadora entienda. Los buenos programadores escriben código que los humanos puedan entender."* - Martin Fowler
