# 🔒 Solución: Error de Permisos en BePresent

## 🚨 Problema

Los usuarios reportan:
- ❌ "No tienen permiso para realizar registro"
- ❌ "No pueden hacer logout"
- ❌ Error al cargar datos de marcación

## 🔍 Causa Raíz

El problema es la **configuración de deployment** del Web App en Google Apps Script. Cuando está mal configurado, los usuarios pueden ver el HTML pero no pueden ejecutar las funciones del backend.

---

## ✅ Solución Paso a Paso

### Paso 1: Verificar Deployment Actual

1. Abrir **Apps Script Editor**
2. Clic en **Implementar** (Deploy) → **Gestionar implementaciones**
3. Ver la implementación activa

**Configuración INCORRECTA que causa el error**:
```
❌ Ejecutar como: Yo (tu email)
❌ Quién tiene acceso: Solo yo
```

### Paso 2: Crear Nuevo Deployment con Configuración Correcta

1. Apps Script Editor → **Implementar** → **Nueva implementación**

2. **Tipo**: Aplicación web

3. **Configuración CRÍTICA**:

   **Opción A (Recomendada para mayor seguridad)**:
   ```
   ✅ Ejecutar como: Yo (caramirez@aeropost.com)
   ✅ Quién tiene acceso: Cualquier usuario de aeropost.com
   ```
   
   **Ventajas**:
   - Los usuarios NO necesitan permisos para editar el Sheet
   - El script se ejecuta con TUS permisos
   - Solo usuarios @aeropost.com pueden acceder
   
   **Desventajas**:
   - Tú debes autorizar la primera vez
   - Si cambias de cuenta, hay que re-deployar

   **Opción B (Solo si Opción A no funciona)**:
   ```
   ✅ Ejecutar como: Usuario que accede a la aplicación web
   ✅ Quién tiene acceso: Cualquier usuario de aeropost.com
   ```
   
   **Ventajas**:
   - Cada usuario se ejecuta con sus propios permisos
   
   **Desventajas**:
   - Cada usuario necesitará permisos de edición en el Sheet
   - Primera vez deben autorizar permisos individualmente

4. Clic en **Implementar**

5. **IMPORTANTE**: Copiar la **nueva URL** generada

### Paso 3: Autorizar Permisos (Primera Vez)

1. Al hacer el deployment, Google mostrará:
   ```
   ⚠️ Esta app no está verificada
   ```

2. Clic en **Configuración avanzada**

3. Clic en **Ir a BePresent (no seguro)**

4. Revisar permisos solicitados:
   - Ver y administrar hojas de cálculo
   - Enviar email en tu nombre
   - Conectarse a un servicio externo

5. Clic en **Permitir**

### Paso 4: Probar con Usuario de Prueba

**Importante**: Prueba con OTRO usuario @aeropost.com, no con tu cuenta de administrador.

1. Abrir la URL del Web App en navegador privado/incógnito

2. Hacer login con cuenta @aeropost.com de prueba

3. Verificar que:
   - ✅ Login funciona
   - ✅ Carga estado del dashboard
   - ✅ Botón de marcación habilitado
   - ✅ Puede marcar sin errores
   - ✅ Puede hacer logout

---

## 🔧 Troubleshooting Específico

### Error: "Script function not found: obtenerMarcacionesHoy"

**Causa**: El frontend está usando una URL antigua del deployment

**Solución**:
1. Verificar que `Codigo.gs` tenga la función `obtenerMarcacionesHoy`
2. Re-deployar (Implementar → Nueva implementación)
3. Copiar nueva URL
4. Si usas HTML standalone, actualizar la URL en el código

### Error: "Authorization required"

**Causa**: Usuario no ha autorizado permisos

**Solución con Opción A** (Ejecutar como: Yo):
- Solo TÚ (administrador) necesitas autorizar
- Otros usuarios no necesitan autorizar
- Si persiste, re-deployar

**Solución con Opción B** (Ejecutar como: Usuario):
- Cada usuario debe autorizar la primera vez
- Guiar al usuario para que:
  1. Acepte "Esta app no está verificada"
  2. Clic en "Configuración avanzada"
  3. Clic en "Ir a BePresent"
  4. Clic en "Permitir"

### Error: "You do not have permission to call..."

**Causa**: Configuración incorrecta en "Quién tiene acceso"

**Solución**:
1. Apps Script → Implementar → Gestionar implementaciones
2. Editar implementación activa
3. Cambiar "Quién tiene acceso" a: **Cualquier usuario de aeropost.com**
4. Guardar

### El botón de Logout no funciona (Firebase)

**Causa**: Problema de Firebase, no de Apps Script

**Solución**:
1. Verificar Firebase Console → Authentication
2. Confirmar que dominio del Web App está autorizado
3. Agregar dominio en Firebase Console:
   - Firebase Console → Project Settings
   - Authentication → Authorized domains
   - Agregar: `script.google.com` y `script.googleusercontent.com`

---

## 📋 Checklist de Verificación

Antes de contactar soporte, verificar:

- [ ] Deployment configurado como "Aplicación web"
- [ ] "Ejecutar como: Yo" (Opción A recomendada)
- [ ] "Quién tiene acceso: Cualquier usuario de aeropost.com"
- [ ] URL del deployment copiada correctamente
- [ ] Administrador autorizó permisos
- [ ] Función `obtenerMarcacionesHoy()` existe en Codigo.gs
- [ ] Función `procesarMarcacion()` existe en Codigo.gs
- [ ] Hoja "Usuarios" tiene usuarios registrados
- [ ] Firebase authorized domains configurados

---

## 🎯 Configuración Recomendada Final

### En Apps Script:

```
Tipo de implementación: Aplicación web
Descripción: BePresent v1.0.0
Ejecutar como: Yo (caramirez@aeropost.com)
Quién tiene acceso: Cualquier usuario de aeropost.com
```

### En Firebase Console:

```
Authentication → Sign-in method:
  ✅ Google: Habilitado

Authentication → Settings → Authorized domains:
  ✅ script.google.com
  ✅ script.googleusercontent.com
  ✅ marcacion-ho.firebaseapp.com (tu dominio)
```

### En Google Sheets:

```
Archivo → Compartir:
  ✅ caramirez@aeropost.com (Propietario)
  ✅ No compartido con otros (Apps Script maneja el acceso)
```

---

## 📞 Contacto

Si después de seguir todos los pasos el problema persiste:

**Administrador**: caramirez@aeropost.com

**Información a incluir**:
1. Screenshot del error exacto
2. Email del usuario afectado
3. Navegador usado (Chrome, Firefox, etc.)
4. Hora exacta del error
5. Configuración actual del deployment (screenshot)

---

## 🔄 Re-deployment Rápido

Si necesitas re-deployar rápidamente:

```bash
# Pasos rápidos:
1. Apps Script → Implementar → Nueva implementación
2. Tipo: Aplicación web
3. Ejecutar como: Yo
4. Acceso: Cualquier usuario de aeropost.com
5. Implementar
6. Copiar URL
7. Probar con usuario de prueba
```

---

**Última actualización**: 15 de enero de 2026

**Versión**: 1.0.0
