# 📝 BePresent - Registro de Cambios (Changelog)

## Versión 1.3.2 - 20/01/2026 ⚠️ CAMBIOS TEMPORALES

> [!WARNING]
> **CAMBIOS TEMPORALES POR SOLICITUD DE HR**
> 
> Estos cambios son temporales y es probable que se reviertan en pocos días según solicitud de Recursos Humanos.
> Todo el código está marcado con `// TEMPORAL HR` para fácil identificación y reversión.

### 🔄 Cambios Temporales de Marcación

#### **CHANGE: Oficina Central - Entrada Automática**

**Descripción**: Cuando un usuario selecciona "Oficina Central" en el modal de ubicación, el sistema ahora marca la entrada automáticamente sin requerir que el usuario haga clic en el botón "Entrada".

**Implementación**:
- **Nueva función backend**: `marcarEntradaAutomatica(email, ubicacion)` en `Codigo.gs`
  - Valida que ubicación sea "Oficina Central"
  - Genera timestamp automáticamente
  - Llama a `procesarMarcacion()` con acción "Entrada"
  - Ejecuta flujo completo de Event Sourcing

**Razón**: Simplificación temporal del proceso para usuarios de oficina central.

**Código clave** (`Codigo.gs` líneas ~754-827):
```javascript
function marcarEntradaAutomatica(email, ubicacion) {
  // TEMPORAL HR: Marca entrada automáticamente
  // Solo para "Oficina Central"
}
```

---

#### **CHANGE: Oficina Central - Salida Deshabilitada**

**Descripción**: Después de que un usuario marca "Regreso de Comer", el sistema verifica la ubicación desde donde se realizó la marcación (columna C de hoja "Marcacion"). Si la ubicación es "Oficina Central", el botón de Salida permanece **DESHABILITADO**.

**Lógica**:
- Verificación en frontend después de "Regreso de Comer"
- Lee campo `ubicacion` del objeto retornado por `obtenerMarcacionesHoy()`
- Si `ubicacion === 'Oficina Central'` → Botón Salida deshabilitado
- Si `ubicacion === cualquier otro valor` → Botón Salida habilitado normalmente
- Muestra toast informativo a usuarios de Oficina Central

**Flujo completo para Oficina Central**:
1. ✅ Login → Seleccionar "Oficina Central" → Entrada automática
2. ✅ Salida a Comer (normal)
3. ✅ Regreso de Comer (normal)
4. ❌ Salida (botón deshabilitado permanentemente)

**Flujo completo para Home Office** (sin cambios):
1. ✅ Login → Seleccionar "Home Office"
2. ✅ Entrada (manual)
3. ✅ Salida a Comer
4. ✅ Regreso de Comer
5. ✅ Salida (habilitado normalmente)

**Código clave** (`Index.html` líneas ~579-595):
```javascript
} else if (!data.salida) {
    // TEMPORAL HR: Verificar ubicación antes de habilitar Salida
    if (data.ubicacion === 'Oficina Central') {
        setButtonDisabled('salida', true);
        showToast('⚠️ Usuarios de Oficina Central no marcan salida', 'info', 4000);
    } else {
        setButtonDisabled('salida', false);
    }
}
```

---

### 📝 Funciones Nuevas

#### Backend (`Codigo.gs`)

**1. `marcarEntradaAutomatica(email, ubicacion)`**
- Líneas: ~754-827
- Propósito: Marca entrada automáticamente para usuarios de Oficina Central
- Parámetros:
  - `email`: Correo del usuario
  - `ubicacion`: "Oficina Central" (validación estricta)
- Retorna: `{success, message, debugLogs}`
- Uso: Llamado desde modal de ubicación al seleccionar "Oficina Central"

**Modificaciones a funciones existentes**:

**2. `obtenerMarcacionesHoy(email)` - MODIFICADA**
- Líneas: ~1476-1500
- Cambio: Agrega campo `ubicacion` al objeto de retorno
- Nuevo campo: `ubicacion` - Valor de columna C (Lugar de Marcaje) de la hoja Marcacion
- Propósito: Permitir al frontend condicionar botones según ubicación

```javascript
return {
    entrada: entrada,
    salidaComer: salidaComer,
    regresoComer: regresoComer,
    salida: salida,
    ubicacion: ubicacion, // TEMPORAL HR: Nuevo campo
    requiereUbicacion: false
};
```

#### Frontend (`Index.html`)

**3. `applySheetData(data)` - MODIFICADA**
- Líneas: ~579-595
- Cambio: Agrega verificación de `data.ubicacion` en Paso 3 (después de Regreso de Comer)
- Lógica condicional para habilitar/deshabilitar botón Salida
- Toast informativo para usuarios de Oficina Central

---

### 📊 Archivos Modificados

| Archivo | Líneas Modificadas | Cambios | Impacto |
|---------|-------------------|---------|---------|
| **Codigo.gs** | ~754-827 (nueva función) | +74 líneas | Nueva función `marcarEntradaAutomatica()` |
| **Codigo.gs** | ~1476-1500 | +6 líneas | Campo `ubicacion` en retorno |
| **Index.html** | ~579-595 | +10 líneas | Lógica condicional para botón Salida |
| **CHANGELOG.md** | 1-X | +X líneas | Esta documentación |

**Total de cambios**: ~90 líneas agregadas

---

### 🔧 Instrucciones de Reversión

Cuando HR solicite revertir estos cambios temporales:

**Método 1: Búsqueda por comentarios**
1. Abrir `Codigo.gs`
2. Buscar todos los comentarios que contengan `// TEMPORAL HR`
3. Eliminar o comentar esas líneas de código
4. Abrir `Index.html`
5. Bus car todos los comentarios que contengan `// TEMPORAL HR`
6. Eliminar o comentar esas líneas de código

**Método 2: Git (recomendado)**
```bash
# Ver commits con cambios temporales
git log --oneline --grep="TEMPORAL HR"

# Revertir commit específico
git revert [commit-hash]
```

**Verificación post-reversión**:
1. Ejecutar Test 3 del plan de implementación (flujo Home Office completo)
2. Confirmar que botón Salida se habilita normalmente después de "Regreso de Comer"
3. Confirmar con HR que reversión fue exitosa

**Búsqueda de código temporal**:
```bash
# En Codigo.gs
grep -n "TEMPORAL HR" Codigo.gs

# En Index.html
grep -n "TEMPORAL HR" Index.html
```

---

### 🧪 Pruebas Requeridas

**Test 1: Flujo Oficina Central completo**
- Verificar entrada automática al seleccionar ubicación
- Verificar que Salida permanece deshabilitada después de "Regreso de Comer"
- Verificar toast informativo se muestra

**Test 2: Flujo Home Office sin cambios**
- Verificar flujo de 4 marcaciones completo funciona normalmente
- Verificar que botón Salida se habilita correctamente

---

### 📅 Historial de Decisión

**Fecha**: 20 de enero de 2026  
**Solicitado por**: Recursos Humanos  
**Razón**: Simplificación temporal del proceso de marcación para usuarios de Oficina Central  
**Probabilidad de reversión**: Alta (en pocos días)  
**Implementado por**: Alejandro García  
**Documentación**: Este CHANGELOG + comentarios en código

---

## Versión 1.3.1 - 16/01/2026

### 🐛 Correcciones Críticas

#### **FIX: Pantalla Oscura en Login/Logout**
- **Problema**: A veces al hacer login o logout la pantalla se quedaba oscura (ambos views con `hidden`)
- **Causa Raíz**: Listeners de `transitionend` quedaban "colgados" si la transición se interrumpía
- **Síntoma**: 
  - Se llamaba `showView()` varias veces seguidas
  - Los listeners antiguos podían quedar pegados
  - Al ejecutar la transición, listener viejo disparaba y ocultaba el elemento incorrecto
  - Resultado: ambos `#view-login` y `#view-dashboard` quedaban `hidden`

**Solución implementada**:
1. **Token para invalidar listeners antiguos** (líneas ~876-877):
   ```javascript
   let viewToken = 0;
   const showView = (toDashboard) => {
       const token = ++viewToken; // Cada llamada incrementa token
       const finalizeHide = () => {
           if (token !== viewToken) return; // Si cambió de vista, no hagas nada
           hideEl.classList.add('hidden');
       };
   };
   ```

2. **`{ once: true }` para eliminar listeners automáticamente**:
   - Garantiza que listener se elimina después de disparar
   - Previene que quede "colgado"

3. **Fallback con setTimeout (320ms)**:
   - Si `transitionend` no dispara, setTimeout ejecuta `finalizeHide()`
   - Combina token + setTimeout = protección doble

4. **Permitir transición incluso si estaba hidden**:
   ```javascript
   hideEl.classList.remove('hidden'); // Permite que transición aplique
   void hideEl.offsetHeight; // Forzar reflow
   ```

5. **Limpiar modal en `resetSessionUi()`** (líneas ~924-954):
   - Cierra modal de ubicación si está abierto
   - Apaga spinner de login si quedó pegado

6. **Evitar doble reset en logout** (líneas ~1025-1037):
   - `logoutBtn` NO llama `resetSessionUi()` directamente
   - Deja que `onAuthStateChanged` se encargue (una sola fuente de verdad)

**Archivos modificados**: `Index.html`

**Testing**: Para verificar que funciona correctamente:
```javascript
// En DevTools Console después de logout
document.getElementById('view-login').className
document.getElementById('view-dashboard').className
document.getElementById('ubicacion-modal').className
// Debería mostrar que view-login está visible y ubicacion-modal hidden
```

**Documentación**: Ver [SOLUCION_PANTALLA_OSCURA.md](SOLUCION_PANTALLA_OSCURA.md)

---

## Versión 1.3.0 - 16/01/2026

### ✨ Nuevas Funcionalidades

#### **FEATURE: Modal de Selección de Ubicación**
- **Descripción**: Modal que aparece en primer inicio de sesión diario para seleccionar ubicación de trabajo
- **Trigger**: Se muestra cuando `requiereUbicacion: true` (usuario sin Entrada registrada hoy)
- **Opciones disponibles**:
  - 📍 Oficina Central
  - 🏠 Home Office
- **Características**:
  - Modal posicionado fuera del `app-shell` para evitar conflictos con CSS transforms
  - z-index: 100 (superior al logo que tiene z-index: 50)
  - Sistema de bloqueo doble: bandera `isProcessing` + disabled buttons
  - Feedback visual: texto cambia a "Guardando..." al hacer clic
  - Prevención de múltiples clics simultáneos
- **Backend**:
  - Nueva función `guardarUbicacionUsuario(email, ubicacion)`: Guarda en Usuarios sheet (columna D)
  - Función `obtenerMarcacionesHoy()` modificada: Retorna `requiereUbicacion` flag
  - Función `writeMarcacion()` mejorada: Lee ubicación guardada del usuario
- **Frontend**:
  - Función `showUbicacionModal(email, onComplete)` con control anti-doble-clic
  - Guard clause: `if (isProcessing) return;`
  - Bloqueo inmediato de ambos botones al hacer clic
  - Cierre automático del modal tras guardado exitoso
  - Habilita directamente botón "Entrada" sin reload
- **Estructura HTML**:
  ```html
  <!-- Modal FUERA del app-shell (evita transform conflicts) -->
  <div id="ubicacion-modal" class="fixed inset-0 z-[100] ...">
    <button id="btn-oficina-central">...</button>
    <button id="btn-home-office">...</button>
  </div>
  ```
- **Commit**: Pendiente - "Modal ubicación: z-index 100, anti-doble-clic, estructura correcta"

**Flujo de Selección de Ubicación**:
```javascript
// 1. Login exitoso → Backend verifica marcaciones
obtenerMarcacionesHoy(email) → { requiereUbicacion: true }

// 2. Frontend muestra modal
loadSheetDataFromAppsScript() 
  → if (data.requiereUbicacion) showUbicacionModal()

// 3. Usuario selecciona ubicación
handleUbicacionSelection('Oficina Central')
  → isProcessing = true (GUARD)
  → setProcessingState() // Bloquea AMBOS botones + "Guardando..."
  → google.script.run.guardarUbicacionUsuario(email, ubicacion)

// 4. Backend guarda en Usuarios sheet (columna D)
guardarUbicacionUsuario() → { success: true }

// 5. Frontend cierra modal y habilita Entrada
  → Modal oculto
  → setButtonDisabled('entrada', false)
  → Botones de marcación en estado correcto

// 6. Usuario hace Entrada
registrarMarcacion('Entrada')
  → writeMarcacion() lee ubicación guardada de Usuarios
  → Crea fila en Marcacion con ubicación correcta
```

**Arquitectura y Patrones**:
- **Separación de capas**: Modal fuera de containers con transforms
- **Guard clauses**: Prevención de race conditions con `isProcessing`
- **State management**: Manejo explícito de estados de botones
- **Error recovery**: Función `resetButtons()` para casos de fallo
- **Visual feedback**: Cambio de texto + opacidad durante procesamiento

---

## Versión 1.2.0 - 15/01/2026

### ✨ Nuevas Funcionalidades

#### **FEATURE: Sistema Sudo - Acceso Administrativo**
- **Descripción**: Sistema oculto de autenticación administrativa con exportación CSV
- **Acceso**: Triple click en icono del reloj (sin indicación visual, cursor normal)
- **Características**:
  - Login con usuario/contraseña validado contra hoja "Sudo" (columnas A y B)
  - Modal de exportación CSV filtrado por rango de fechas
  - Descarga automática de archivo CSV con marcaciones
  - Sesión administrativa persistente durante uso
  - Cierre de sesión manual
- **Backend**:
  - Nueva hoja requerida: "Sudo" con columnas:
    * A: User
    * B: Password
  - Función `verificarCredencialesSudo(username, password)`: Valida credenciales
  - Función `exportarMarcacionesCSV(fechaInicio, fechaFin)`: Genera CSV filtrado
    * Filtra por columna C (Lugar de Marcaje) que contiene la fecha
    * Extrae columnas A-H de hoja "Marcacion"
    * Retorna: {content, filename, registros}
- **Frontend**:
  - 2 modales: Login sudo y Exportar CSV
  - Triple click detector en icono reloj (id: "secret-icon")
  - Validación de rangos de fechas
  - Feedback visual con toasts
  - Estructura robusta con z-index [9999]
- **Commit**: `0013b84` - "Sistema sudo completo con login admin y exportación CSV"

**Detalles de implementación**:
```javascript
// Backend - Codigo.gs
function verificarCredencialesSudo(username, password) {
  const sudoSheet = ss.getSheetByName('Sudo');
  // Buscar en columnas A (user) y B (password)
  // Retorna {success: boolean, message: string}
}

function exportarMarcacionesCSV(fechaInicio, fechaFin) {
  const marcacionSheet = ss.getSheetByName('Marcacion');
  // Filtra por columna C (fecha)
  // Extrae columnas A-H
  // Retorna CSV con {content, filename, registros}
}
```

```javascript
// Frontend - Index.html
// Triple click en icono
secretIcon.addEventListener('click', () => {
  if (clickCount === 3) {
    sudoAuthenticated ? openExportModal() : openSudoModal();
  }
});

// Modales con estructura robusta
// - z-index: 9999
// - flex + opacity-0/100
// - pointer-events-none cuando cerrado
// - bg-slate-800 en inputs (texto white visible)
```

---

#### **FEATURE: Logo Empresarial en Login**
- **Descripción**: Logo de Aeropost posicionado en esquina inferior derecha
- **Características**:
  - Posición: `absolute bottom-8 right-8`
  - Contenedor principal con `relative` para anclar posición
  - Sin borde ni sombra (imagen limpia)
  - URL: GitHub raw (https://raw.githubusercontent.com/aalejandr12/BePresent/refs/heads/main/Hacemos%20tus%20envios%20faciles.png)
- **Commit**: `67a4170`, `bca46e3` - "Logo con position absolute en esquina inferior derecha"

---

### 🐛 Correcciones

#### **FIX: Transición Oscura al Hacer Primer Login**
- **Problema**: Pantalla se quedaba oscura al iniciar sesión por primera vez
- **Causa**: Timing incorrecto entre transición de vistas y animaciones stagger
- **Solución**: 
  - Agregado `void showEl.offsetHeight` para forzar reflow
  - Cambiado `requestAnimationFrame` por `setTimeout(100ms)`
  - Asegura que dashboard sea visible antes de aplicar animaciones
- **Commit**: `59456c4` - "Mejorar sincronización de transición login/dashboard"

#### **FIX: Modales Sudo No Se Mostraban**
- **Problema**: Modales invisibles aunque se detectaba triple click
- **Causa**: Uso de `hidden` (display: none) incompatible con flex dinámico
- **Solución**: 
  - Cambiado de `hidden` a sistema de `opacity` + `pointer-events`
  - Modales con `flex` fijo en estructura HTML
  - Estado cerrado: `opacity-0 pointer-events-none`
  - Estado abierto: `opacity-100` (sin pointer-events-none)
  - Transición suave de 300ms
  - z-index aumentado a [9999] para máxima visibilidad
  - Inputs con `bg-slate-800 text-white` para contraste visible
- **Commit**: `0013b84` - "Corregir visualización de modales sudo"

---

## Versión 1.1.0 - 15/01/2026

### 🐛 Correcciones Críticas

#### **FIX: Bug de Corrupción de Estado por Reintentos**
- **Problema**: Sistema de reintentos sobrescribía estados de usuario con datos antiguos
- **Causa**: `updateUserStatus()` no validaba timestamps antes de actualizar
- **Evidencia**: Usuario `aolivo@aeropost.com` quedó en estado "Break" cuando debía estar "Offline"
- **Solución**: 
  - Agregada validación de timestamps en `updateUserStatus()`
  - Función ahora verifica si existen eventos COMPLETADO más recientes antes de actualizar
  - Parámetros agregados: `ss` (Spreadsheet) y `timestamp` para validación
- **Impacto**: Previene corrupción de estados en producción
- **Commit**: `c4eae0c` - "fix: Evitar que reintentos sobreescriban estado de usuario con datos antiguos"

**Código actualizado**:
```javascript
function updateUserStatus(sheet, email, accion, ss, timestamp) {
  // Verificar si hay eventos más recientes
  const logSheet = ss.getSheetByName('Log');
  const logData = logSheet.getDataRange().getValues();
  
  for (let i = 1; i < logData.length; i++) {
    if (logData[i][2] === email && logData[i][6] === 'COMPLETADO') {
      const eventTime = new Date(logData[i][8]);
      const currentTime = new Date(timestamp);
      
      if (eventTime > currentTime) {
        // Evento más reciente existe, SKIP UPDATE
        Logger.log('⚠️ Evento más reciente detectado, omitiendo actualización');
        return;
      }
    }
  }
  
  // Safe to update...
}
```

---

#### **FIX: Condición de Carrera en updateLogEvent()**
- **Problema**: Algunos eventos quedaban en PENDIENTE aunque la marcación se completó exitosamente
- **Causa**: Alta concurrencia, `appendRow()` con delay, índice no coincidía
- **Solución**: 
  - Implementada búsqueda doble (primero rango completo, luego últimas 10 filas)
  - Agregado try-catch para no romper flujo si falla actualización
  - La marcación exitosa no depende de actualizar Log
- **Impacto**: Reducción de eventos PENDIENTE, mayor robustez
- **Commit**: `c3c61be` - "fix: Mejorar robustez de updateLogEvent con búsqueda doble"

---

### ✨ Nuevas Funcionalidades

#### **FEAT: Función de Mantenimiento corregirEstadosUsuarios()**
- **Propósito**: Corregir estados de usuarios corruptos por bugs anteriores
- **Ubicación**: `Codigo.gs` líneas 1153-1268 (123 líneas)
- **Funcionalidad**:
  - Escanea todos los usuarios en hoja Usuarios
  - Busca última acción COMPLETADO en Log para cada usuario
  - Compara estado actual vs. estado esperado según ACTION_TO_STATE
  - Corrige automáticamente discrepancias
  - Retorna estadísticas: `{success, corregidos, sinCambios, total}`
- **Uso**: Ejecutar manualmente desde Editor Apps Script
- **Commit**: `685f86c` - "feat: Agregar función corregirEstadosUsuarios() para mantenimiento"

**Ejemplo de salida**:
```
✅ CORREGIDO: aolivo@aeropost.com
   Última acción: Salida (8:47:39)
   Estado anterior: Break
   Estado nuevo: Offline

✓ Sin cambios: jvalladares@aeropost.com (estado correcto: Online)

═══════════════════════════════════════
📊 RESUMEN FINAL
═══════════════════════════════════════
Total de usuarios: 15
Estados corregidos: 3
Sin cambios: 12
```

---

#### **FEAT: Sistema de Emails de Diagnóstico Mejorado**
- **Mejoras implementadas**:
  - ✅ Resumen ejecutivo con tiempo de procesamiento
  - ✅ Timeline visual de marcaciones del día (🟢 ⚪ 🔴)
  - ✅ Información completa del usuario (nombre, rol, ubicación)
  - ✅ Métricas calculadas (hora entrada, tiempo almuerzo, horas trabajadas)
  - ✅ Análisis de integridad (detecta marcaciones faltantes, orden cronológico)
  - ✅ Formato profesional con cajas ASCII y emojis
  - ✅ Fallback email en caso de error al generar reporte
- **Funciones agregadas**:
  - `obtenerInfoUsuario(ss, email)` - Datos completos del usuario
  - `obtenerMarcacionesDelDia(ss, email)` - Todas las marcaciones de hoy
  - `generarTimelineVisual(marcaciones)` - Timeline con emojis
  - `calcularMetricasDia(marcaciones)` - Métricas de productividad
  - `generarAnalisisIntegridad(marcaciones)` - Validaciones de datos
- **Commit**: `ce76d90` - "feat: Mejorar formato de emails de diagnóstico con métricas y análisis de integridad"

**Ejemplo de nuevo email**:
```
╔════════════════════════════════════════════════════════════════╗
║           REPORTE DE MARCACIÓN - BePresent v1.0.0              ║
╚════════════════════════════════════════════════════════════════╝

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  📊 RESUMEN EJECUTIVO                                        ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

Estado:            ✅ EXITOSA
Acción:            Regreso de Comer
Usuario:           Carlos Ramirez (Gerente TI)
Email:             caramirez@aeropost.com
Ubicación:         Home Office
Fecha/Hora:        15/01/2026 08:47:15

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  📅 TIMELINE DE MARCACIONES DEL DÍA                          ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

🟢 08:00 AM  │  ✓ Entrada registrada: 08:45
🔵 12:00 PM  │  ✓ Salida a comer: 12:30
🟢 01:00 PM  │  ✓ Regreso de comer: 01:15
⚪ 05:00 PM  │  ✗ Salida: Pendiente

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  📈 MÉTRICAS CALCULADAS                                      ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

⏰ Hora de entrada:        08:45
🍽️  Tiempo en almuerzo:     45 minutos
💼 Horas trabajadas (est.): En progreso...
📍 Estado actual:           Online (Trabajando)
✓  Jornada completa:        No ✗

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  🔍 ANÁLISIS DE INTEGRIDAD                                   ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

⚠️ Falta marcación de Salida
✓ Sin inconsistencias de orden cronológico
```

---

#### **FEAT: Botones de Acceso Rápido a Formularios**
- **Cambio**: Reemplazado indicador "Inicio - [hora]" por 4 botones de acceso rápido
- **Botones agregados**:
  1. 📄 **Constancias** - Solicitar constancias laborales
  2. 🏖️ **Vacaciones** - Solicitar días de vacaciones
  3. 🎓 **Capacitaciones** - Inscribirse a cursos
  4. 📅 **Mis Vacaciones** - Consultar días disponibles
- **Características**:
  - Diseño consistente con UI existente
  - Hover effects con borde primary
  - Abren en nueva pestaña (`target="_blank"`)
  - Tooltips descriptivos
  - Responsive con `flex-wrap`
- **Código limpiado**:
  - Eliminadas referencias a `start-time` (elemento DOM)
  - Eliminada función `updateStartTime()`
  - Eliminado código `sessionStorage` para `startTimeLabel`
- **Commit**: `603c3d1` - "feat: Reemplazar indicador de hora de inicio por botones de acceso rápido a formularios"

---

### 🔧 Mejoras de Código

#### **Refactorización de updateUserStatus()**
- **Antes**: 17 líneas, actualización directa sin validación
- **Después**: 77 líneas, validación completa de timestamps
- **Mejoras**:
  - Lectura de todos los eventos del Log
  - Filtrado por email y estado COMPLETADO
  - Comparación de timestamps
  - Skip automático si evento más reciente existe
  - Logging detallado con emojis

---

#### **Refactorización de procesaMarcacionInternal()**
- **Cambio**: Actualizado call signature de `updateUserStatus()`
- **Antes**: `updateUserStatus(usuariosSheet, data.email, data.accion)`
- **Después**: `updateUserStatus(usuariosSheet, data.email, data.accion, ss, data.timestamp)`
- **Propósito**: Pasar timestamp para validación

---

#### **Refactorización de procesarMarcacion()**
- **Mejoras**:
  - Agregado logging con emojis (📝, 🔄, ✅, ⚠️)
  - Try-catch alrededor de `updateLogEvent()`
  - Marcación exitosa no depende de actualizar Log
  - Mejor manejo de errores

---

### 📚 Actualizaciones de Documentación

#### **Actualizado**: ARQUITECTURA.md
- Sección "Funciones Críticas" actualizada con `updateUserStatus()` v2
- Agregada sección "Sistema de Mantenimiento"
- Documentada función `corregirEstadosUsuarios()`

#### **Actualizado**: README.md
- Changelog agregado en versión resumida
- Sección "Mantenimiento" actualizada
- Links a nuevas funciones

#### **Actualizado**: CODIGO_LIMPIO.md
- Ejemplos actualizados con validación de timestamps
- Sección "Error Handling" mejorada
- Buenas prácticas de Event Sourcing

#### **Actualizado**: TROUBLESHOOTING_PERMISOS.md
- Agregada sección "Verificar integridad de estados"
- Comando para ejecutar `corregirEstadosUsuarios()`

#### **Nuevo**: CHANGELOG.md (este archivo)
- Registro detallado de todos los cambios

---

## Versión 1.0.0 - 14/01/2026

### 🎉 Lanzamiento Inicial

- ✅ Sistema completo de marcación con Event Sourcing
- ✅ Frontend SPA con Firebase Auth
- ✅ Backend Apps Script con compensating transactions
- ✅ Sistema de reintentos automáticos
- ✅ Alertas por email
- ✅ Documentación completa (5 archivos)

---

## 🔮 Próximas Mejoras Planificadas

### v1.2.0 (Pendiente)
- [ ] Dashboard de administración
- [ ] Reportes de asistencia mensual
- [ ] Exportación a Excel/PDF
- [ ] Notificaciones push (Firebase Cloud Messaging)
- [ ] Modo offline con sincronización

### v1.3.0 (Pendiente)
- [ ] Multi-idioma (ES/EN)
- [ ] Configuración de horarios flexibles
- [ ] Integración con Slack/Teams
- [ ] API REST para integraciones externas

---

## 📊 Estadísticas del Proyecto

- **Líneas de código**: ~2,300 (Backend: 1,274 + Frontend: 1,001)
- **Funciones totales**: 35
- **Documentos**: 7 archivos markdown (~3,500 líneas)
- **Commits**: 12 (sesión 15/01/2026)
- **Bugs críticos corregidos**: 2
- **Tiempo de desarrollo**: 2 días
- **Cobertura de documentación**: 100%

---

## 🤝 Contribuciones

Este changelog se actualiza con cada commit significativo. Para contribuir:

1. Haz tus cambios siguiendo [CODIGO_LIMPIO.md](CODIGO_LIMPIO.md)
2. Actualiza este CHANGELOG.md con tus cambios
3. Commit con mensaje descriptivo: `feat:`, `fix:`, `docs:`, `refactor:`
4. Actualiza documentación relacionada si aplica

---

**Última actualización**: 15/01/2026 09:15 GMT-6
**Mantenedor**: Alejandro Garcia
**Email**: caramirez@aeropost.com
