# 📚 BePresent - Índice de Documentación

## 🎯 Guía de Navegación

Este proyecto está completamente documentado para facilitar el mantenimiento y evitar código espagueti. A continuación, una guía de qué documento leer según tu necesidad:

---

## 👨‍💼 Para Administradores

### 🚀 [DEPLOYMENT.md](DEPLOYMENT.md)
**¿Cuándo leerlo?** Necesitas desplegar el sistema en producción.

**Contiene**:
- ✅ Checklist pre-despliegue
- ✅ Configuración paso a paso (Backend, Frontend, Firebase)
- ✅ Configuración de triggers
- ✅ Registro de usuarios
- ✅ Verificación post-despliegue
- ✅ Monitoreo y mantenimiento
- ✅ Troubleshooting común

**Tiempo de lectura**: 15-20 minutos

---

### 📖 [README.md](README.md)
**¿Cuándo leerlo?** Necesitas una visión general del proyecto.

**Contiene**:
- 🎯 Descripción general del sistema
- 🏗️ Arquitectura de alto nivel
- 📂 Estructura del proyecto
- 🚀 Inicio rápido
- 💡 Guía de uso (usuarios y administradores)
- 📊 Modelo de datos
- 🔧 Mantenimiento básico
- 📝 Changelog

**Tiempo de lectura**: 10 minutos

---

## 👨‍💻 Para Desarrolladores

### � [ESTRUCTURA_PROYECTO.md](ESTRUCTURA_PROYECTO.md) ⭐ **NUEVO**
**¿Cuándo leerlo?** Necesitas ver el panorama completo del proyecto.

**Contiene**:
- 🗂️ Árbol completo de archivos con líneas de código
- 📄 Descripción detallada de cada archivo (qué líneas contienen qué)
- 📊 Estructura de Google Sheets (3 hojas)
- 🔄 Flujo de datos completo con diagramas
- 📊 Estadísticas del proyecto (LOC, funciones, commits)
- 🎯 Patrones de diseño implementados
- 🔐 Configuración de seguridad
- 🚀 Deployment checklist
- 🔮 Roadmap de próximas versiones

**Tiempo de lectura**: 15-20 minutos

**⭐ Recomendación**: Leer primero para entender el panorama completo antes de profundizar en otros docs.

---

### �📝 [CHANGELOG.md](CHANGELOG.md) ⭐ **NUEVO**
**¿Cuándo leerlo?** Necesitas saber qué cambió en el sistema.

**Contiene**:
- 📅 Historial completo de cambios por versión
- 🐛 Bugs corregidos con explicación detallada
- ✨ Nuevas funcionalidades agregadas
- 🔧 Refactorizaciones y mejoras
- 📊 Estadísticas del proyecto
- 🔮 Roadmap de próximas versiones

**Última versión**: 1.1.0 (15/01/2026)
- Fix crítico: Validación timestamps en updateUserStatus()
- Nueva función: corregirEstadosUsuarios()
- Mejoras en emails de diagnóstico
- UI: Botones de acceso rápido a formularios

**Tiempo de lectura**: 10-15 minutos

**⭐ Recomendación**: Leer antes de iniciar desarrollo, actualizar con cada cambio significativo.

---

### 🏗️ [ARQUITECTURA.md](ARQUITECTURA.md)
**¿Cuándo leerlo?** Necesitas entender cómo funciona el sistema internamente.

**Contiene**:
- 🎯 Visión general del sistema
- 🏗️ Arquitectura detallada con diagramas
- 📁 Estructura de archivos explicada
- 🔄 Flujos de datos completos
- 🎨 Patrones de diseño implementados
- 💾 Modelo de datos (3 hojas)
- 🛠️ Guía de mantenimiento y modificación
- 📊 Métricas y monitoreo

**Tiempo de lectura**: 25-30 minutos

**⭐ Recomendación**: Leer COMPLETO antes de modificar código.

---

### 📝 [CODIGO_LIMPIO.md](CODIGO_LIMPIO.md)
**¿Cuándo leerlo?** Vas a escribir o modificar código.

**Contiene**:
- 📐 Convenciones de nomenclatura
- 💬 Guías de comentarios y JSDoc
- 🏗️ Patrones de arquitectura
- 🔍 Debugging y logging
- 🚫 Anti-patrones a evitar
- ✅ Validación y manejo de errores
- 📦 Estructura de respuestas
- 🔄 Git y versionado
- 📊 Testing
- 🎨 Frontend best practices
- 🚀 Performance

**Tiempo de lectura**: 20 minutos

**⭐ Recomendación**: Consultar antes de cada commit.

---

### 📋 [ESTRUCTURA_SHEETS.md](ESTRUCTURA_SHEETS.md)
**¿Cuándo leerlo?** Necesitas entender o modificar la estructura de Google Sheets.

**Contiene**:
- 📊 Estructura de hoja `Log` (11 columnas)
- 📊 Estructura de hoja `Marcacion` (8 columnas)
- 📊 Estructura de hoja `Usuarios` (5 columnas)
- 📝 Descripción de cada columna
- 🔍 Ejemplos de datos
- 🎯 Casos de uso

**Tiempo de lectura**: 5-10 minutos

---

## 🗺️ Mapa de Lectura Recomendado

### Para nuevo desarrollador en el proyecto:

```
1. README.md (visión general)
   ↓
2. ARQUITECTURA.md (entender patrones y flujos)
   ↓
3. ESTRUCTURA_SHEETS.md (conocer base de datos)
   ↓
4. CODIGO_LIMPIO.md (aprender convenciones)
   ↓
5. Revisar Codigo.gs (código backend)
   ↓
6. Revisar Index.html (código frontend)
```

**Tiempo total**: ~1 hora

---

### Para hacer un cambio específico:

**Escenario 1: Agregar nueva acción de marcación**
```
1. CODIGO_LIMPIO.md (sección "Agregar Nueva Acción")
2. ARQUITECTURA.md (sección "Guía de Mantenimiento")
3. Modificar código siguiendo pasos documentados
```

**Escenario 2: Cambiar configuración de reintentos**
```
1. ARQUITECTURA.md (sección "Compensating Transactions")
2. DEPLOYMENT.md (sección "Configuración de Triggers")
3. Modificar constantes CONFIG en Codigo.gs
```

**Escenario 3: Debugging de errores en producción**
```
1. DEPLOYMENT.md (sección "Troubleshooting")
2. ARQUITECTURA.md (sección "Debugging")
3. Ejecutar funciones de test (testConnection, testMarcacion)
```

---

## 📂 Estructura Visual del Proyecto

```
BePresent/
│
├── 📄 Codigo.gs (1055 líneas)
│   │
│   ├── 🔧 CONFIGURACIÓN GLOBAL (líneas 1-50)
│   │   ├── SPREADSHEET_ID
│   │   ├── ADMIN_EMAIL
│   │   ├── CONFIG
│   │   ├── SHEET_NAMES
│   │   ├── ACTION_TO_STATE
│   │   └── ACTION_TO_COLUMN
│   │
│   ├── 🌐 FUNCIÓN DOGET (líneas 51-80)
│   │   └── doGet() - Servir HTML
│   │
│   ├── 🎯 FUNCIONES PRINCIPALES (líneas 81-190)
│   │   ├── procesarMarcacion() ← Entry point para frontend
│   │   └── doPost() ← Para Web App externo
│   │
│   ├── 📝 EVENT SOURCING (líneas 191-280)
│   │   ├── createLogEvent() ← Crear evento PENDIENTE
│   │   └── updateLogEvent() ← Actualizar a COMPLETADO/ERROR
│   │
│   ├── 🔄 PROCESAMIENTO (líneas 281-520)
│   │   ├── procesaMarcacionInternal() ← Core logic
│   │   ├── writeMarcacion() ← Buscar/crear fila
│   │   └── updateUserStatus() ← Actualizar estado usuario
│   │
│   ├── 🛠️ FUNCIONES AUXILIARES (líneas 521-600)
│   │   ├── findUserByEmail()
│   │   ├── extraerFecha()
│   │   ├── extraerHora()
│   │   └── createJsonResponse()
│   │
│   ├── ⏰ SISTEMA DE REINTENTOS (líneas 601-680)
│   │   └── retryFailedEvents() ← Ejecutado por trigger
│   │
│   ├── 📧 ALERTAS EMAIL (líneas 681-780)
│   │   ├── sendUserNotFoundEmail()
│   │   ├── sendMaxRetryEmail()
│   │   └── enviarLogsPorEmail()
│   │
│   ├── 🔍 DEBUGGING (líneas 781-950)
│   │   ├── testConnection()
│   │   └── testMarcacion()
│   │
│   └── 📊 LECTURA FRONTEND (líneas 951-1055)
│       ├── obtenerMarcacionesHoy()
│       ├── extraerFecha()
│       └── extraerHora()
│
├── 📄 Index.html (998 líneas)
│   │
│   ├── 🎨 HTML STRUCTURE (líneas 1-150)
│   │   ├── Login View
│   │   └── Dashboard View
│   │
│   ├── 🎨 TAILWINDCSS (líneas 151-350)
│   │   ├── Estilos globales
│   │   ├── Animaciones
│   │   └── Componentes
│   │
│   ├── 🔥 FIREBASE AUTH (líneas 351-550)
│   │   ├── Configuración
│   │   ├── Login/Logout
│   │   └── Validación de dominio
│   │
│   ├── ⏰ CLOCK & UI (líneas 551-700)
│   │   ├── Reloj en tiempo real
│   │   ├── Fecha/hora formatted
│   │   └── Toast notifications
│   │
│   ├── 🎯 MARCACIÓN HANDLERS (líneas 701-850)
│   │   ├── registrarMarcacion()
│   │   ├── handleMarcacionSuccess()
│   │   └── handleMarcacionError()
│   │
│   └── 🔄 STATE MANAGEMENT (líneas 851-998)
│       ├── applySheetData()
│       └── loadSheetDataFromAppsScript()
│
├── 📄 ESTRUCTURA_SHEETS.md
│   └── Documentación de Google Sheets (3 hojas)
│
├── 📄 ARQUITECTURA.md
│   └── Arquitectura técnica completa
│
├── 📄 DEPLOYMENT.md
│   └── Guía de despliegue paso a paso
│
├── 📄 README.md
│   └── Visión general del proyecto
│
├── 📄 CODIGO_LIMPIO.md
│   └── Convenciones y mejores prácticas
│
└── 📄 INDICE.md (este archivo)
    └── Guía de navegación de documentación
```

---

## 🔍 Búsqueda Rápida

### ¿Cómo hacer...?

| Tarea | Documento | Sección |
|-------|-----------|---------|
| Desplegar a producción | DEPLOYMENT.md | Pasos de Despliegue |
| Agregar nueva acción | CODIGO_LIMPIO.md | Anti-Patrones > Agregar Nueva Acción |
| Entender Event Sourcing | ARQUITECTURA.md | Patrones de Diseño |
| Debugging errores | DEPLOYMENT.md | Troubleshooting |
| Cambiar configuración | DEPLOYMENT.md | Configuración del Backend |
| Agregar usuario | DEPLOYMENT.md | Registro de Usuarios |
| Ver estructura de datos | ESTRUCTURA_SHEETS.md | Todo el documento |
| Entender flujo de marcación | ARQUITECTURA.md | Flujos de Datos |
| Crear función de test | CODIGO_LIMPIO.md | Testing |
| Hacer commit | CODIGO_LIMPIO.md | Git y Versionado |

---

## 📊 Estado de Documentación

| Archivo | Estado | Última Actualización | Líneas |
|---------|--------|---------------------|--------|
| ARQUITECTURA.md | ✅ Completo | 14/01/2026 | ~500 |
| DEPLOYMENT.md | ✅ Completo | 14/01/2026 | ~650 |
| README.md | ✅ Completo | 14/01/2026 | ~450 |
| CODIGO_LIMPIO.md | ✅ Completo | 14/01/2026 | ~750 |
| ESTRUCTURA_SHEETS.md | ✅ Completo | 13/01/2026 | ~200 |
| Codigo.gs | ✅ Documentado | 14/01/2026 | 1055 |
| Index.html | ✅ Documentado | 13/01/2026 | 998 |

**Total de documentación**: ~2,550 líneas

**Cobertura de documentación**: 100%

---

## 🎯 Principios de Documentación

1. **Actualización constante**: Cada cambio de código debe incluir actualización de docs
2. **Ejemplos prácticos**: Cada concepto debe tener al menos un ejemplo
3. **Lenguaje claro**: Evitar jerga innecesaria
4. **Diagramas visuales**: Incluir diagramas cuando sea posible
5. **Searchable**: Usar headers y keywords para fácil búsqueda
6. **Versionado**: Incluir fecha de última actualización

---

## 📞 Contacto

**Preguntas sobre documentación**: caramirez@aeropost.com

**Sugerencias de mejora**: Abrir issue en repositorio Git

---

**Última actualización**: 14 de enero de 2026

**Versión**: 1.0.0

---

*"La documentación es el regalo que tu yo del futuro agradecerá."*
