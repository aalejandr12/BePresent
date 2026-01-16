# 📖 BePresent - README

## 🎯 Descripción

**BePresent** es un sistema de control de asistencia empresarial diseñado para entornos de trabajo remoto. Implementa patrones avanzados de arquitectura como **Event Sourcing** y **Compensating Transactions** para garantizar integridad de datos y alta disponibilidad.

### Características Principales

- 🔐 **Autenticación Segura**: Firebase Auth con Google OAuth
- 📊 **Event Sourcing**: Registro inmutable de todas las operaciones
- 🔄 **Reintentos Automáticos**: Recuperación ante fallos temporales
- 📧 **Alertas Email**: Notificaciones en errores críticos
- 📱 **Responsive Design**: Interface adaptable a móviles y desktop
- 🎨 **UI Moderna**: TailwindCSS con animaciones fluidas
- ⚡ **Real-Time**: Sincronización inmediata con Google Sheets

---

## 🏗️ Arquitectura

```
┌─────────────┐
│   Frontend  │ ← Firebase Auth + TailwindCSS
│ (Index.html)│
└──────┬──────┘
       │ google.script.run
       ↓
┌─────────────┐
│   Backend   │ ← Apps Script + Event Sourcing
│ (Codigo.gs) │
└──────┬──────┘
       │
       ↓
┌─────────────┐
│Google Sheets│ ← Base de datos (3 hojas)
│   Database  │
└─────────────┘
```

**Patrones implementados**:
- Event Sourcing para auditoría completa
- Compensating Transactions para recuperación automática
- Single Responsibility Principle (SRP)
- Separation of Concerns

**Más detalles**: [ARQUITECTURA.md](ARQUITECTURA.md)

---

## 📂 Estructura del Proyecto

```
BePresent/
│
├── Codigo.gs                    # Backend (1055 líneas)
│   ├── Configuración global
│   ├── Event Sourcing (Log)
│   ├── Procesamiento de marcaciones
│   ├── Sistema de reintentos
│   └── Alertas y debugging
│
├── Index.html                   # Frontend (998 líneas)
│   ├── Firebase Auth
│   ├── Dashboard interactivo
│   ├── Lógica de marcaciones
│   └── Sincronización con backend
│
├── ARQUITECTURA.md              # Documentación técnica completa
├── DEPLOYMENT.md                # Guía de despliegue a producción
├── ESTRUCTURA_SHEETS.md         # Estructura de Google Sheets
└── README.md                    # Este archivo
```

---

## 🚀 Inicio Rápido

### Pre-requisitos

- Cuenta Google Workspace (@aeropost.com)
- Google Sheets con estructura correcta
- Proyecto Firebase configurado
- Navegador moderno

### Instalación

1. **Clonar estructura de Google Sheets**:
   - Crear hoja con 3 pestañas: `Log`, `Marcacion`, `Usuarios`
   - Ver estructura detallada en: [ESTRUCTURA_SHEETS.md](ESTRUCTURA_SHEETS.md)

2. **Configurar Backend**:
   ```javascript
   // En Codigo.gs, actualizar:
   const SPREADSHEET_ID = 'TU_SPREADSHEET_ID_AQUÍ';
   const ADMIN_EMAIL = 'tu-email@aeropost.com';
   ```

3. **Configurar Frontend**:
   ```javascript
   // En Index.html, actualizar Firebase config:
   const firebaseConfig = {
     apiKey: "TU_API_KEY",
     authDomain: "tu-proyecto.firebaseapp.com",
     // ...
   };
   ```

4. **Desplegar Apps Script**:
   - Abrir Apps Script Editor
   - Implementar > Nueva implementación > Web App
   - Copiar URL generada

5. **Configurar Trigger de Reintentos**:
   - Apps Script > Triggers > Agregar activador
   - Función: `retryFailedEvents`
   - Evento: Time-driven > Every 5 minutes

**Guía completa**: [DEPLOYMENT.md](DEPLOYMENT.md)

---

## 💡 Uso

### Para Usuarios

1. **Login**:
   - Ingresar a URL de la aplicación
   - Clic en "Continuar con Google"
   - Usar email corporativo @aeropost.com

2. **Marcar Asistencia**:
   - **Entrada**: Al iniciar jornada laboral
   - **Salida a Comer**: Inicio de almuerzo
   - **Regreso de Comer**: Fin de almuerzo
   - **Salida**: Fin de jornada laboral

3. **Visualizar Estado**:
   - El dashboard muestra horas ya marcadas
   - Los botones se habilitan/deshabilitan automáticamente
   - Toast confirma cada marcación exitosa

### Para Administradores

1. **Registrar Usuarios**:
   - Agregar fila en hoja `Usuarios`
   - Incluir: Código, Nombre, Estado, Ubicación, Correo

2. **Monitorear Sistema**:
   - Revisar hoja `Log` para auditoría
   - Verificar hoja `Marcacion` para registros diarios
   - Recibir emails en caso de errores críticos

3. **Debugging**:
   ```javascript
   // Ejecutar en Apps Script Editor:
   testConnection()  // Verificar configuración
   testMarcacion()   // Simular marcación
   ```

---

## 📊 Modelo de Datos

### Hoja: Log (Audit Trail)

Registra **todos** los eventos del sistema para auditoría completa.

| Columna | Descripción |
|---------|-------------|
| A: ID | Identificador único auto-incremental |
| B: Timestamp | Fecha/hora del evento |
| C: Email | Usuario que realizó la acción |
| D: Nombre | Nombre completo del usuario |
| E: Acción | Entrada / Salida a Comer / Regreso / Salida |
| F: Hora Marcada | Hora formateada (dd/mm/yyyy HH:MM:SS) |
| G: Estado | PENDIENTE / COMPLETADO / ERROR |
| H: Intentos | Contador de reintentos |
| I: Último Intento | Fecha/hora del último reintento |
| J: Mensaje Error | Descripción del error si aplica |
| K: ID Asistencia | Fila afectada en hoja Marcacion |

### Hoja: Marcacion (Registros Diarios)

Una fila por usuario por día. Columnas se llenan progresivamente.

| Columna | Descripción |
|---------|-------------|
| A: Código | Código de empleado |
| B: Nombre | Nombre completo |
| C: Lugar de Marcaje | Ubicación (Home Office) |
| D: Hora de Entrada | Primera marcación del día |
| E: Hora Inicio Almuerzo | Salida a comer |
| F: Hora Retorno Almuerzo | Regreso de comer |
| G: Hora de Salida | Última marcación del día |
| H: Correo | Email (clave de búsqueda) |

### Hoja: Usuarios (Catálogo Maestro)

Base de datos de empleados autorizados.

| Columna | Descripción |
|---------|-------------|
| A: Código | Código único de empleado |
| B: Nombre | Nombre completo |
| C: Estado | Online / Offline / Break |
| D: Ubicación | Última ubicación conocida |
| E: Correo | Email corporativo @aeropost.com |

---

## 🔧 Mantenimiento

### Agregar Nueva Acción

**Ejemplo**: Agregar "Pausa Café"

1. Actualizar constantes en `Codigo.gs`:
   ```javascript
   const ACTION_TO_STATE = {
     // ...existentes
     'Pausa Café': 'Break'
   };
   
   const ACTION_TO_COLUMN = {
     // ...existentes
     'Pausa Café': 8  // Nueva columna I
   };
   ```

2. Agregar columna en Google Sheets (Marcacion)

3. Actualizar Frontend (Index.html):
   - Agregar botón
   - Agregar handler
   - Actualizar lógica de habilitación

### Cambiar Configuración de Reintentos

```javascript
const CONFIG = {
  MAX_RETRY: 10,        // Cambiar de 5 a 10 intentos
  RETRY_INTERVAL: 2,    // Cambiar de 5 a 2 minutos
  DEFAULT_LOCATION: 'Home Office'
};
```

### Deshabilitar Emails de Diagnóstico

```javascript
// En procesarMarcacion(), comentar:
// enviarLogsPorEmail(data, result, logId);
```

---

## 🐛 Troubleshooting

### Usuario no puede hacer login

**Causa**: Dominio no autorizado en Firebase

**Solución**:
1. Firebase Console > Authentication
2. Verificar que Google Sign-In esté habilitado
3. Agregar @aeropost.com a dominios autorizados

### Marcación no se guarda

**Diagnóstico**:
1. Ejecutar `testMarcacion()` en Apps Script
2. Revisar hoja `Log` para ver estado ERROR
3. Verificar que usuario exista en hoja `Usuarios`

### Botones deshabilitados incorrectamente

**Causa**: Sincronización con backend fallida

**Solución**:
1. Hacer logout y login nuevamente
2. Verificar conexión a internet
3. Revisar logs del navegador (F12)

---

## 📚 Documentación Adicional

- **[ARQUITECTURA.md](ARQUITECTURA.md)**: Arquitectura técnica detallada, patrones de diseño, flujos de datos
- **[DEPLOYMENT.md](DEPLOYMENT.md)**: Guía completa de despliegue a producción
- **[ESTRUCTURA_SHEETS.md](ESTRUCTURA_SHEETS.md)**: Estructura detallada de Google Sheets

---

## 🔒 Seguridad

- ✅ Autenticación mediante Firebase Auth
- ✅ Validación de dominio @aeropost.com
- ✅ Permisos de Google Apps Script validados
- ✅ No se almacenan contraseñas (OAuth)
- ✅ Auditoría completa mediante Event Sourcing

---

## 📈 Roadmap

### v1.1.0 (Próxima versión)
- [ ] Dashboard de administración
- [ ] Reportes mensuales automatizados
- [ ] Gráficos de asistencia
- [ ] Export a PDF/Excel

### v1.2.0
- [ ] Notificaciones push
- [ ] Múltiples ubicaciones de marcaje
- [ ] Geolocalización opcional
- [ ] App móvil nativa

---

## 🤝 Contribuciones

Este es un proyecto interno de Aeropost. Para sugerencias o reportar bugs, contactar a:

**Administrador**: caramirez@aeropost.com

---

## 📝 Changelog

### v1.1.0 (15/01/2026) ⭐ **ÚLTIMA VERSIÓN**
- 🐛 **FIX CRÍTICO**: Validación de timestamps en `updateUserStatus()` para prevenir corrupción de estados
- ✨ **NUEVA FUNCIÓN**: `corregirEstadosUsuarios()` - Mantenimiento y corrección de estados corruptos
- 📧 **MEJORA**: Emails de diagnóstico con timeline visual, métricas y análisis de integridad
- 🎨 **UI**: Botones de acceso rápido a formularios (Constancias, Vacaciones, Capacitaciones)
- 🔧 **REFACTOR**: `updateLogEvent()` con búsqueda doble para mayor robustez

**Ver detalles completos**: [CHANGELOG.md](CHANGELOG.md)

### v1.0.2 (14/01/2026)
- ✅ Feature: Logs de diagnóstico por email
- 📝 Documentación completa de arquitectura

### v1.0.1 (14/01/2026)
- 🐛 Fix: Conflicto de nombres de funciones resuelto
- 🐛 Fix: Búsqueda de filas mejorada (multi-columna)
- 🐛 Fix: SyntaxError en línea 392 corregido

### v1.0.0 (14/01/2026)
- 🎉 Release inicial
- ✅ Event Sourcing completo
- ✅ Compensating Transactions
- ✅ Firebase Auth integrado
- ✅ Interface responsiva

---

## 📄 Licencia

Propiedad de **Aeropost**. Uso interno exclusivo.

---

## 📞 Contacto

**Soporte técnico**: caramirez@aeropost.com

**Ubicación**: Guatemala

---

**Última actualización**: 15 de enero de 2026

**Versión actual**: 1.1.0
