# 📂 Estructura del Proyecto BePresent v1.1.0

## 🗂️ Árbol de Archivos

```
BePresent/
│
├── 📄 Codigo.gs (1,274 líneas)          ← Backend Google Apps Script
├── 📄 Index.html (1,001 líneas)         ← Frontend SPA con Firebase Auth
│
├── 📚 DOCUMENTACIÓN (7 archivos)
│   ├── 📖 README.md (390 líneas)        ← Visión general del proyecto
│   ├── 🏗️ ARQUITECTURA.md (584 líneas)  ← Arquitectura técnica detallada
│   ├── 🚀 DEPLOYMENT.md (650 líneas)    ← Guía de despliegue paso a paso
│   ├── 📝 CODIGO_LIMPIO.md (750 líneas) ← Convenciones de código
│   ├── 📋 ESTRUCTURA_SHEETS.md (?)      ← Estructura de Google Sheets
│   ├── 📚 INDICE.md (340 líneas)        ← Índice de navegación
│   ├── 📝 CHANGELOG.md (310 líneas)     ← Historial de cambios ⭐ NUEVO
│   └── 🔧 TROUBLESHOOTING_PERMISOS.md   ← Solución de problemas
│
└── 📊 Google Sheets (3 hojas)
    ├── Log (11 columnas)                ← Auditoría completa
    ├── Marcacion (8 columnas)           ← Registros diarios
    └── Usuarios (5 columnas)            ← Datos maestros
```

---

## 📄 Descripción de Archivos

### **Backend: Codigo.gs** (1,274 líneas)

**Propósito**: Lógica del servidor, Event Sourcing, integración con Google Sheets.

**Secciones principales**:
```javascript
// LÍNEAS 1-48: Configuración global
const SPREADSHEET_ID = '...';
const SHEET_NAMES = {...};
const CONFIG = {...};

// LÍNEAS 49-75: doGet() - Servir HTML

// LÍNEAS 77-149: procesarMarcacion() - Entry point principal

// LÍNEAS 151-240: Event Sourcing
- createLogEvent()
- updateLogEvent() v2 (con búsqueda doble)

// LÍNEAS 242-370: Procesamiento de marcaciones
- procesaMarcacionInternal()
- writeMarcacion()
- findOrCreateRow()

// LÍNEAS 372-595: Funciones auxiliares
- findUserByEmail()
- extraerFecha()
- extraerHora()
- updateUserStatus() v2 (con validación timestamps) ⭐ ACTUALIZADO

// LÍNEAS 597-720: Sistema de reintentos
- retryFailedEvents()

// LÍNEAS 722-1052: Sistema de alertas email
- sendUserNotFoundEmail()
- sendMaxRetryEmail()
- enviarLogsPorEmail() v2 (con métricas) ⭐ ACTUALIZADO
- obtenerInfoUsuario() ⭐ NUEVO
- obtenerMarcacionesDelDia() ⭐ NUEVO
- generarTimelineVisual() ⭐ NUEVO
- calcularMetricasDia() ⭐ NUEVO
- generarAnalisisIntegridad() ⭐ NUEVO

// LÍNEAS 1054-1151: Debugging y testing
- testConnection()
- testMarcacion()
- testRetry()
- obtenerMarcacionesHoy()

// LÍNEAS 1153-1274: Sistema de mantenimiento ⭐ NUEVO
- corregirEstadosUsuarios() (123 líneas)
```

**Funciones totales**: 35
**Patrones**: Event Sourcing, Compensating Transactions, SRP

---

### **Frontend: Index.html** (1,001 líneas)

**Propósito**: Interfaz de usuario, autenticación, marcaciones en tiempo real.

**Secciones principales**:
```html
<!-- LÍNEAS 1-147: HEAD -->
<head>
  - TailwindCSS configuración
  - Estilos personalizados (animaciones, transitions)
  - Material Icons
</head>

<!-- LÍNEAS 148-174: Vista Login -->
<div id="view-login">
  - Firebase Auth con Google
  - Logo y branding
</div>

<!-- LÍNEAS 175-272: Vista Dashboard -->
<div id="view-dashboard">
  - Saludo dinámico (Buenos días/tardes/noches)
  - Reloj digital en tiempo real
  - 4 botones de marcación (Entrada, Salida a Comer, etc.)
  - Botones de acceso rápido a formularios ⭐ NUEVO
  - Perfil de usuario
  - Botón logout
</div>

<!-- LÍNEAS 273-278: Toast notifications -->

<!-- LÍNEAS 279-1001: JavaScript -->
<script type="module">
  // LÍNEAS 279-310: Imports Firebase
  // LÍNEAS 311-460: Utilidades (reloj, saludo, formateo)
  // LÍNEAS 461-680: Gestión de estado y UI
  // LÍNEAS 681-820: Firebase Auth logic
  // LÍNEAS 821-950: Handlers de marcación
  // LÍNEAS 951-1001: Inicialización
</script>
```

**Características UI**:
- ✅ Dark mode nativo
- ✅ Animaciones fluidas (CSS animations)
- ✅ Responsive design (Tailwind)
- ✅ Stagger animations (entrada escalonada)
- ✅ Clock con animación "tick"
- ✅ Indicador de estado dinámico (colores según paso)

---

## 📚 Documentación

### **README.md** (390 líneas)
**Audiencia**: Todos (overview general)
**Contenido**: Descripción, arquitectura, uso básico, changelog resumido

### **ARQUITECTURA.md** (584 líneas)
**Audiencia**: Desarrolladores
**Contenido**: 
- Arquitectura completa con diagramas ASCII
- Flujos de datos detallados
- Patrones de diseño
- Funciones críticas documentadas
- Sistema de mantenimiento ⭐ ACTUALIZADO v1.1.0

### **DEPLOYMENT.md** (650 líneas)
**Audiencia**: Administradores/DevOps
**Contenido**: 
- Checklist pre-despliegue
- Configuración paso a paso
- Troubleshooting
- Monitoreo

### **CODIGO_LIMPIO.md** (750 líneas)
**Audiencia**: Desarrolladores
**Contenido**: 
- Convenciones de nomenclatura
- Patrones recomendados
- Anti-patrones a evitar
- Git workflow

### **CHANGELOG.md** (310 líneas) ⭐ NUEVO v1.1.0
**Audiencia**: Todos
**Contenido**: 
- Historial completo de cambios por versión
- Bugs corregidos con explicación detallada
- Nuevas features
- Estadísticas del proyecto
- Roadmap

### **INDICE.md** (340 líneas)
**Audiencia**: Todos (punto de entrada)
**Contenido**: 
- Guía de qué documento leer según necesidad
- Tiempos de lectura estimados
- Organizado por roles (Admin/Dev/Usuario)

### **TROUBLESHOOTING_PERMISOS.md**
**Audiencia**: Administradores
**Contenido**: 
- Solución a errores comunes de permisos
- Configuración de Apps Script deployment

---

## 📊 Google Sheets - Estructura

### **Hoja: Log** (11 columnas)
```
A: ID (auto-incremento)
B: Timestamp (fecha/hora exacta)
C: Email (usuario)
D: Nombre (usuario)
E: Acción (Entrada/Salida/etc.)
F: Hora Formateada (dd/mm/yyyy HH:MM:SS)
G: Estado (PENDIENTE/COMPLETADO/ERROR)
H: Intentos (contador de reintentos)
I: Última Actualización (timestamp)
J: Error (mensaje si falla)
K: Fila Marcacion (referencia cruzada)
```

**Propósito**: Event Sourcing - Registro inmutable de TODAS las operaciones

---

### **Hoja: Marcacion** (8 columnas)
```
A: Nombre (usuario)
B: Email (usuario)
C: Ubicación (Home Office/Oficina)
D: Fecha (dd/mm/yyyy)
E: Entrada (HH:MM:SS)
F: Salida a Comer (HH:MM:SS)
G: Regreso de Comer (HH:MM:SS)
H: Salida (HH:MM:SS)
```

**Propósito**: Vista diaria de marcaciones por usuario

---

### **Hoja: Usuarios** (5 columnas)
```
A: Email (@aeropost.com)
B: Nombre (completo)
C: Rol (puesto)
D: Ubicación (Home Office/Oficina)
E: Estado (Online/Offline/Break)
```

**Propósito**: Datos maestros + estado actual en tiempo real

---

## 🔄 Flujo de Datos

```
┌─────────────┐
│  Usuario    │ ← Hace clic en botón "Entrada"
│  Frontend   │
└──────┬──────┘
       │ google.script.run.procesarMarcacion(payload)
       ↓
┌─────────────┐
│  Backend    │ ← procesarMarcacion()
│  Codigo.gs  │    1. createLogEvent() → Log sheet (PENDIENTE)
└──────┬──────┘    2. procesaMarcacionInternal()
       │              - findOrCreateRow()
       │              - writeMarcacion() → Marcacion sheet
       │              - updateUserStatus() v2 → Usuarios sheet
       │           3. updateLogEvent() → Log sheet (COMPLETADO)
       │           4. enviarLogsPorEmail() v2 → Email admin
       ↓
┌─────────────┐
│Google Sheets│ ← Log + Marcacion + Usuarios actualizados
└──────┬──────┘
       │ Si falla: Sistema de reintentos
       ↓
┌─────────────┐
│   Trigger   │ ← retryFailedEvents() cada 5 min
│  Time-driven│    - Lee eventos PENDIENTE en Log
└──────┬──────┘    - Reintenta hasta 5 veces
       │           - Si falla definitivamente: sendMaxRetryEmail()
       ↓
┌─────────────┐
│ Email Admin │ ← Notificación de errores críticos
└─────────────┘
```

---

## 📊 Estadísticas del Proyecto

| Métrica | Valor |
|---------|-------|
| **Líneas de código** | 2,275 (Backend: 1,274 + Frontend: 1,001) |
| **Líneas de documentación** | ~3,810 (7 archivos) |
| **Funciones totales** | 35 |
| **Archivos principales** | 2 (Codigo.gs + Index.html) |
| **Archivos de documentación** | 7 |
| **Hojas de Google Sheets** | 3 |
| **Commits totales** | 13 |
| **Versión actual** | 1.1.0 |
| **Última actualización** | 15/01/2026 |
| **Cobertura documentación** | 100% |
| **Bugs críticos activos** | 0 ✅ |

---

## 🎯 Patrones de Diseño Implementados

1. **Event Sourcing**: Registro inmutable en hoja Log
2. **Compensating Transactions**: Sistema de reintentos automáticos
3. **Single Responsibility Principle**: Cada función tiene un propósito único
4. **Separation of Concerns**: Frontend/Backend/Database claramente separados
5. **Observer Pattern**: Cambios en Sheets disparan actualizaciones en UI
6. **Command Pattern**: Cada marcación es un comando con payload
7. **Repository Pattern**: Funciones CRUD centralizadas
8. **Factory Pattern**: createLogEvent() genera eventos consistentes

---

## 🔐 Seguridad

- ✅ **Firebase Auth**: OAuth con Google
- ✅ **Validación de dominio**: Solo @aeropost.com
- ✅ **Apps Script deployment**: Configurado como "Ejecutar como: Yo"
- ✅ **No hay credenciales hardcodeadas**: Firebase config es público (seguro)
- ✅ **Auditoría completa**: Toda operación registrada en Log

---

## 🚀 Deployment Checklist

- [x] Backend desplegado en Apps Script
- [x] Frontend integrado en HTML
- [x] Firebase Auth configurado
- [x] Google Sheets creado con 3 hojas
- [x] Usuarios registrados en hoja Usuarios
- [x] Trigger de reintentos configurado (cada 5 min)
- [x] Emails de admin configurados
- [x] Documentación completa
- [x] Testing manual completado
- [ ] Testing con 10+ usuarios simultáneos (pendiente)
- [ ] Monitoreo en producción 24h (pendiente)

---

## 🔮 Roadmap v1.2.0

**Próximas features planificadas**:
- [ ] Dashboard de administración
- [ ] Reportes de asistencia mensual
- [ ] Exportación a Excel/PDF
- [ ] Notificaciones push
- [ ] Modo offline con sync

---

## 📞 Contacto

**Mantenedor**: Alejandro Garcia  
**Email**: caramirez@aeropost.com  
**Empresa**: Aeropost Guatemala  
**Repositorio**: Local - `C:\Users\Alejandro Garcia\Downloads\BePresent`

---

**Última actualización**: 15/01/2026 09:30 GMT-6  
**Generado automáticamente** por BePresent Documentation System v1.1.0
