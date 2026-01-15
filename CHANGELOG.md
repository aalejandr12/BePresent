# 📝 BePresent - Registro de Cambios (Changelog)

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
