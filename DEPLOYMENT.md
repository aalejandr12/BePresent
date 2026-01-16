# 🚀 BePresent - Guía de Despliegue a Producción

## 📋 Índice

1. [Pre-requisitos](#pre-requisitos)
2. [Checklist Pre-Despliegue](#checklist-pre-despliegue)
3. [Configuración del Backend](#configuración-del-backend)
4. [Configuración del Frontend](#configuración-del-frontend)
5. [Configuración de Triggers](#configuración-de-triggers)
6. [Registro de Usuarios](#registro-de-usuarios)
7. [Verificación Post-Despliegue](#verificación-post-despliegue)
8. [Monitoreo y Mantenimiento](#monitoreo-y-mantenimiento)
9. [Troubleshooting](#troubleshooting)

---

## ✅ Pre-requisitos

### Accesos Necesarios

- ✅ Cuenta Google Workspace (@aeropost.com)
- ✅ Acceso a Google Apps Script Editor
- ✅ Permisos de edición en Google Sheets
- ✅ Proyecto Firebase configurado
- ✅ Acceso al dominio corporativo para configurar OAuth

### Herramientas Requeridas

- Navegador moderno (Chrome, Firefox, Edge)
- Editor de texto para configuración (VS Code recomendado)
- Git para control de versiones

---

## 📝 Checklist Pre-Despliegue

### 1. Google Sheets

- [ ] Crear copia de Google Sheets con estructura correcta
- [ ] Verificar nombres de hojas: `Log`, `Marcacion`, `Usuarios`
- [ ] Validar estructura de columnas (ver ESTRUCTURA_SHEETS.md)
- [ ] Copiar SPREADSHEET_ID del URL

### 2. Firebase Configuration

- [ ] Crear proyecto Firebase en console.firebase.google.com
- [ ] Habilitar Authentication > Google Sign-In
- [ ] Agregar dominio autorizado: @aeropost.com
- [ ] Copiar configuración (apiKey, authDomain, etc.)

### 3. Código Backend

- [ ] Actualizar SPREADSHEET_ID en Codigo.gs
- [ ] Actualizar ADMIN_EMAIL en Codigo.gs
- [ ] Revisar CONFIG (MAX_RETRY, RETRY_INTERVAL)
- [ ] **IMPORTANTE**: Comentar `enviarLogsPorEmail()` en producción

### 4. Código Frontend

- [ ] Actualizar Firebase config en Index.html
- [ ] Verificar URL del Web App en google.script.run
- [ ] Validar zona horaria (America/Guatemala por defecto)

---

## 🔧 Configuración del Backend

### Paso 1: Crear Proyecto Apps Script

1. Abrir Google Sheets
2. Menú: **Extensiones > Apps Script**
3. Crear nuevo proyecto: "BePresent Backend"
4. Copiar contenido de `Codigo.gs`

### Paso 2: Actualizar Constantes

En `Codigo.gs`, líneas 6-42:

```javascript
// ===== ACTUALIZAR ESTAS CONSTANTES =====

const SPREADSHEET_ID = '1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ'; // TU ID AQUÍ
const ADMIN_EMAIL = 'caramirez@aeropost.com'; // EMAIL DEL ADMIN

const CONFIG = {
  MAX_RETRY: 5,              // Máximo de reintentos
  RETRY_INTERVAL: 5,         // Minutos entre reintentos
  DEFAULT_LOCATION: 'Home Office'
};
```

### Paso 3: Deshabilitar Logs de Diagnóstico (PRODUCCIÓN)

**⚠️ IMPORTANTE**: En producción, los emails de diagnóstico pueden ser molestos.

En `procesarMarcacion()`, línea ~141:

```javascript
// PASO 4: Enviar logs por email para diagnóstico
// ⚠️ COMENTAR EN PRODUCCIÓN ⚠️
// enviarLogsPorEmail(data, result, logId);
```

### Paso 4: Desplegar como Web App

1. Editor Apps Script > **Implementar > Nueva implementación**
2. Tipo: **Aplicación web**
3. Descripción: "BePresent v1.0.0"
4. Ejecutar como: **Yo (tu@aeropost.com)**
5. Quién tiene acceso: **Cualquier usuario**
6. Clic en **Implementar**
7. **Copiar URL de la Web App**

**Ejemplo de URL**:
```
https://script.google.com/macros/s/AKfycby.../exec
```

---

## 🎨 Configuración del Frontend

### Paso 1: Configurar Firebase

En `Index.html`, líneas 51-60:

```javascript
// ===== ACTUALIZAR CONFIGURACIÓN FIREBASE =====
const firebaseConfig = {
  apiKey: "TU_API_KEY_AQUÍ",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

### Paso 2: Verificar URL del Backend

El frontend se comunica con el backend mediante `google.script.run`. No se requiere URL explícita si se despliega como Apps Script.

Si usas Web App externa, actualiza las llamadas a endpoints REST.

### Paso 3: Publicar Frontend

**Opción A: Apps Script (Recomendado)**

1. El `Index.html` ya está vinculado al proyecto Apps Script
2. La función `doGet()` en `Codigo.gs` sirve el HTML automáticamente
3. URL de acceso: Misma URL de la Web App

**Opción B: Hosting Externo**

1. Subir `Index.html` a Firebase Hosting, GitHub Pages, etc.
2. Actualizar llamadas a usar URL de Web App con `fetch()`

---

## ⏰ Configuración de Triggers

### Trigger de Reintentos Automáticos

**Función**: `retryFailedEvents()`
**Frecuencia**: Cada 5 minutos
**Propósito**: Reintentar marcaciones fallidas automáticamente

### Pasos:

1. Editor Apps Script > **Triggers** (icono de reloj ⏰)
2. Clic en **Agregar activador**
3. Configuración:
   - Función: `retryFailedEvents`
   - Implementación: `Head`
   - Origen del evento: `Controlado por tiempo`
   - Tipo: `Activador de minutos`
   - Intervalo: `Cada 5 minutos`
4. Guardar

**Verificación**:
- Después de guardar, el trigger aparecerá en la lista
- Puedes ver las ejecuciones en: **Ver > Ejecuciones**

---

## 👥 Registro de Usuarios

### Estructura de la Hoja Usuarios

| A: Código | B: Nombre | C: Estado | D: Ubicación | E: Correo |
|-----------|-----------|-----------|--------------|-----------|
| 1001 | Carlos Ramírez | Offline | Home Office | caramirez@aeropost.com |
| 1002 | Ana López | Offline | Home Office | alopez@aeropost.com |

### Pasos para Agregar Usuario:

1. Abrir Google Sheets
2. Ir a hoja **Usuarios**
3. Agregar nueva fila con:
   - **Código**: Número único de empleado
   - **Nombre**: Nombre completo
   - **Estado**: `Offline` (inicial)
   - **Ubicación**: `Home Office` (inicial)
   - **Correo**: Email corporativo (@aeropost.com)

### Validaciones:

- ✅ El correo debe ser único (no duplicados)
- ✅ El código debe ser único
- ✅ El dominio debe ser @aeropost.com
- ✅ No dejar celdas vacías

### Importación Masiva:

Para múltiples usuarios, puedes:

1. Exportar datos de HR a CSV
2. Importar en Google Sheets
3. Validar estructura antes de habilitar acceso

---

## ✔️ Verificación Post-Despliegue

### 1. Test de Conexión Backend

Ejecutar en Apps Script Editor:

```javascript
testConnection()
```

Verificar logs:
- ✓ Conexión exitosa al Spreadsheet
- ✓ Hoja Log encontrada: Sí
- ✓ Hoja Marcacion encontrada: Sí
- ✓ Hoja Usuarios encontrada: Sí

### 2. Test de Marcación Manual

Ejecutar en Apps Script Editor:

```javascript
testMarcacion()
```

Revisar logs para confirmar:
- ✅ Evento creado en Log
- ✅ Fila encontrada o creada en Marcacion
- ✅ Estado actualizado en Usuarios
- ✅ No hay errores

### 3. Test desde Frontend

1. Abrir URL de Web App
2. Hacer login con usuario @aeropost.com
3. Marcar "Entrada"
4. Verificar:
   - ✅ Toast de confirmación
   - ✅ Botón siguiente habilitado
   - ✅ Hora mostrada en dashboard

### 4. Verificar en Google Sheets

**Hoja Log**:
- Nueva fila con estado `COMPLETADO`
- Todos los campos llenos
- No hay mensajes de error

**Hoja Marcacion**:
- Nueva fila o columna actualizada
- Fecha de hoy en formato correcto
- Email del usuario presente

**Hoja Usuarios**:
- Estado actualizado (`Online`, `Offline`, `Break`)
- Ubicación: `Home Office`

---

## 📊 Monitoreo y Mantenimiento

### Métricas Clave

**1. Tasa de Éxito** (Hoja Log):
```
=COUNTIF(Log!G:G, "COMPLETADO") / COUNTA(Log!G:G) * 100
```

**2. Eventos con Error**:
```
=COUNTIF(Log!G:G, "ERROR")
```

**3. Usuarios Activos Hoy**:
```
=COUNTA(UNIQUE(FILTER(Marcacion!H:H, Marcacion!D:D<>"")))
```

### Alertas Automáticas

**Email de Usuario No Registrado**:
- Se envía inmediatamente cuando un email no autorizado intenta marcar
- Destinatario: ADMIN_EMAIL

**Email de Máximo de Reintentos**:
- Se envía después de 5 intentos fallidos
- Requiere revisión manual

### Logs de Apps Script

**Ver ejecuciones**:
1. Editor Apps Script > **Ver > Ejecuciones**
2. Filtrar por fecha/función
3. Revisar errores en rojo

**Ver logs de función**:
1. Ejecutar función manualmente
2. **Ver > Registros** (o Ctrl+Enter)
3. Analizar output detallado

### Backup de Datos

**Opción 1: Historial de versiones** (Recomendado)
- Google Sheets > **Archivo > Historial de versiones**
- Crear versión nombrada antes de cambios importantes

**Opción 2: Export automático**
- Crear script para exportar a CSV diariamente
- Almacenar en Google Drive

---

## 🔧 Troubleshooting

### Problema: Usuario no puede hacer login

**Síntomas**: Error "Dominio no autorizado"

**Solución**:
1. Verificar Firebase Console > Authentication > Sign-in method
2. Confirmar que Google está habilitado
3. Revisar dominio autorizado en Firebase Console > Settings

### Problema: Marcación no se guarda

**Síntomas**: Toast de error, no aparece en Sheets

**Pasos de diagnóstico**:
1. Ejecutar `testMarcacion()` en Apps Script
2. Revisar logs de diagnóstico
3. Verificar hoja Log para ver estado `ERROR`
4. Revisar columna "Mensaje Error" en Log

**Causas comunes**:
- Usuario no existe en hoja Usuarios
- Email incorrecto
- Permisos insuficientes en Sheets

### Problema: Botones deshabilitados incorrectamente

**Síntomas**: No puedo marcar aunque debería poder

**Solución**:
1. Verificar `obtenerMarcacionesHoy()` retorna datos correctos
2. Revisar lógica de `applySheetData()` en frontend
3. Confirmar fecha/hora del sistema

### Problema: Emails de diagnóstico molestos

**Solución**:
1. Abrir `Codigo.gs`
2. Buscar función `procesarMarcacion()`
3. Comentar línea: `enviarLogsPorEmail(data, result, logId);`
4. Guardar y reimplementar

### Problema: Trigger no se ejecuta

**Síntomas**: Eventos ERROR no se reintentan

**Solución**:
1. Apps Script > **Triggers**
2. Verificar que `retryFailedEvents` esté listado
3. Revisar **Ver > Ejecuciones** para ver errores
4. Re-crear trigger si es necesario

---

## 📞 Soporte y Contacto

**Administrador del Sistema**: caramirez@aeropost.com

**Documentación adicional**:
- [ARQUITECTURA.md](ARQUITECTURA.md) - Arquitectura técnica completa
- [ESTRUCTURA_SHEETS.md](ESTRUCTURA_SHEETS.md) - Estructura de Google Sheets

**Repositorio Git**: Local en `C:\Users\Alejandro Garcia\Downloads\BePresent`

---

## 📝 Checklist Final de Despliegue

Antes de comunicar URL a usuarios:

- [ ] ✅ SPREADSHEET_ID actualizado
- [ ] ✅ ADMIN_EMAIL configurado
- [ ] ✅ Firebase config actualizado
- [ ] ✅ Logs de diagnóstico deshabilitados
- [ ] ✅ Trigger de reintentos configurado
- [ ] ✅ testConnection() ejecutado sin errores
- [ ] ✅ testMarcacion() ejecutado con éxito
- [ ] ✅ Test manual desde frontend completado
- [ ] ✅ Todos los usuarios registrados en hoja Usuarios
- [ ] ✅ Backup de Google Sheets realizado
- [ ] ✅ Documentación revisada y actualizada

---

**Última actualización**: 14 de enero de 2026

**Versión**: 1.0.0

---

¡Listo para producción! 🎉
