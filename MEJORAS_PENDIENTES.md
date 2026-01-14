# Documentación Técnica - BePresent v1.0.0

## ✅ Estado Actual del Proyecto (100% Completo)

### CSS Implementado
- ✅ Stagger seguro con fallback `opacity: 1` y clase `.ready`
- ✅ Toast notifications con animación `toastIn`
- ✅ Animaciones de blob flotando (`floatSlow` 10s)
- ✅ Transiciones suaves entre vistas (260ms fade)
- ✅ Efecto tick en reloj cuando cambian dígitos
- ✅ Animaciones de botones con hover y active states
- ✅ Media query `prefers-reduced-motion` para accesibilidad

### HTML Completo  
- ✅ Blobs con `blob-anim` y delays en login y dashboard
- ✅ Vistas con `view-fade`, `view-visible`/`view-hidden`
- ✅ Dashboard con clase `stagger` para animación escalonada
- ✅ Botón Google con spinner, IDs y `type="button"`
- ✅ Todos los botones de acción con `type="button"`
- ✅ Toast HTML con estructura glass-card
- ✅ Botón de logout con `type="button"`

### JavaScript Implementado
- ✅ `showToast()` - Sistema de notificaciones premium
- ✅ `setLoginLoading()` - Loader en botón con spinner animado
- ✅ `updateStartTime()` - Persistencia con sessionStorage
- ✅ `resetSessionUi()` - Limpia sessionStorage al logout
- ✅ `switchToDashboard()` - Aplica clase `.ready` para stagger
- ✅ `onAuthStateChanged()` - Restaura sesión y start-time
- ✅ Login handler con loader, toast y sessionStorage
- ✅ `startPreciseClock()` - Reloj sincronizado sin deriva
- ✅ `tickIfChanged()` - Animación tick solo cuando cambian valores

### Firebase Auth
- ✅ Configurado para proyecto `marcacion-ho`
- ✅ Validación de dominio `@aeropost.com`
- ✅ Persistencia de sesión con `onAuthStateChanged`
- ✅ Google Sign-In con popup
- ✅ Manejo de errores con toast notifications

## 📋 Cambios Aplicados (Histórico)

## 📋 Cambios Aplicados (Histórico)

### 13 de enero de 2026 - v1.0.0 Inicial

#### 1. Reloj en Tiempo Real
- Agregado reloj digital con hora local (horas, minutos, segundos)
- IDs: `clock-hours`, `clock-minutes`, `clock-seconds`
- Actualización cada segundo con `setInterval` → optimizado a `startPreciseClock()`
- Animación "tick" cuando cambian valores

#### 2. Saludo Dinámico según Hora
- Buenos días: 0:00 - 11:59
- Buenas tardes: 12:00 - 18:59  
- Buenas noches: 19:00 - 23:59
- Muestra solo primer nombre del usuario
- Función: `getGreetingPrefix()`, `updateUserGreeting()`

#### 3. Fecha Actual
- Formato español: "Martes, 13 de enero"
- Actualización automática con el reloj
- ID: `current-date`

#### 4. Perfil de Usuario Dinámico
- IDs: `user-name`, `user-role`, `user-avatar`
- Se puebla desde Google Auth
- Foto de perfil con fallback placeholder

#### 5. Botón Cerrar Sesión
- Icono Material `logout` a la derecha del perfil
- Ejecuta `signOut(auth)` y resetea UI
- Vuelve a vista de login

#### 6. SPA (Single Page Application)
- Vista Login: `view-login`
- Vista Dashboard: `view-dashboard`  
- Transiciones suaves con `view-fade`
- Sin recarga de página

#### 7. Firebase Google Auth
- Cliente Web ID configurado
- Solo permite dominio `@aeropost.com`
- Persistencia de sesión con `onAuthStateChanged`
- Botón "Continuar con Google" con spinner

#### 8. Animaciones y UX
- Blobs de fondo flotando (10s loop)
- Entrada escalonada de elementos (stagger)
- Efecto "tick" en dígitos del reloj
- Botones con hover/active states
- Toast notifications en lugar de alert()

#### 9. sessionStorage
- Guarda `startTimeLabel` al hacer login
- Restaura al recargar página
- Se limpia al cerrar sesión

#### 10. Hora de Inicio
- Se marca automáticamente al hacer login
- Formato: HH:MM (ej. 17:40)
- ID: `start-time`
- Persiste en sessionStorage

#### 11. Rebrand TimeTracker → BePresent
- Título: "BePresent - Sistema de Marcación"
- Logo y footer actualizados
- Copyright: © 2026 BePresent • v1.0.0

#### 12. Mejoras de Performance
- Reloj sincronizado sin deriva (`startPreciseClock`)
- Animación tick solo cuando cambian valores
- `type="button"` en todos los botones
- `requestAnimationFrame` para stagger
- Respeta `prefers-reduced-motion`

## 🎯 Arquitectura del Código

### Estructura HTML
```
body
├── view-login (SPA vista 1)
│   ├── Fondo animado (blobs)
│   ├── Logo BePresent
│   ├── Botón Google Sign-In (con spinner)
│   └── Footer
├── view-dashboard (SPA vista 2)
│   ├── Fondo animado (blobs)
│   ├── Badge "En turno"
│   ├── Saludo dinámico
│   ├── Fecha actual
│   ├── Reloj digital (HH:MM:SS)
│   ├── 4 Botones de acción
│   │   ├── Entrada (inactive)
│   │   ├── Salida a Comer (active)
│   │   ├── Regreso de Comer (active)
│   │   └── Salida (glow)
│   └── Footer
│       ├── Hora de Inicio
│       └── Perfil (avatar + nombre + rol) + Logout
└── toast (notificaciones)
```

### Flujo de Autenticación
```
1. Usuario carga página
   ↓
2. onAuthStateChanged verifica sesión
   ↓
3a. Si hay sesión válida → Dashboard
3b. Si no hay sesión → Login
   ↓
4. Usuario hace clic "Continuar con Google"
   ↓
5. setLoginLoading(true) - muestra spinner
   ↓
6. signInWithPopup abre popup de Google
   ↓
7. Valida dominio @aeropost.com
   ↓
8a. Dominio OK → Dashboard + guarda start-time
8b. Dominio NO → signOut + toast warning
   ↓
9. setLoginLoading(false) - oculta spinner
```

### Funciones Principales

#### Reloj
- `updateClock()` - Actualiza HH:MM:SS, saludo y fecha
- `startPreciseClock()` - Loop sincronizado sin deriva
- `tickIfChanged()` - Animación cuando cambia valor

#### Vistas
- `showView(toDashboard)` - Transición suave entre vistas
- `switchToDashboard()` - Muestra dashboard + aplica stagger
- `resetSessionUi()` - Vuelve a login + limpia datos

#### Usuario
- `updateUserGreeting(name)` - Actualiza saludo con nombre
- `updateUserProfile(name, role, avatarUrl)` - Actualiza tarjeta
- `updateStartTime(timeLabel)` - Marca hora + sessionStorage
- `safeDisplayName(user)` - Extrae primer nombre

#### Validación
- `isAllowedDomain(email)` - Verifica @aeropost.com

#### UI/UX
- `showToast(msg, icon, ms)` - Notificación premium
- `setLoginLoading(loading)` - Estado del botón Google

## 🔧 Configuración Firebase

```javascript
const firebaseConfig = {
    apiKey: "AIzaSyBMU6x8745oG8UES7L9bY1gMfrbuUmmVZw",
    authDomain: "marcacion-ho.firebaseapp.com",
    projectId: "marcacion-ho",
    storageBucket: "marcacion-ho.firebasestorage.app",
    messagingSenderId: "676291259644",
    appId: "1:676291259644:web:31f178119c402cacc0fb79"
};
```

**Cliente OAuth:** `676291259644-sn6qj14541vnh929pt489hen61n984k0.apps.googleusercontent.com`

## 📝 IDs de Elementos (Referencia)

### Vista Login
- `view-login` - Contenedor principal
- `google-login-btn` - Botón de Google
- `google-icon` - Icono de Google
- `google-login-text` - Texto del botón
- `google-spinner` - Spinner de carga

### Vista Dashboard
- `view-dashboard` - Contenedor principal
- `greeting` - Saludo dinámico
- `current-date` - Fecha actual
- `clock-hours` - Horas del reloj
- `clock-minutes` - Minutos del reloj
- `clock-seconds` - Segundos del reloj
- `start-time` - Hora de inicio
- `user-profile` - Contenedor perfil
- `user-avatar` - Foto de perfil
- `user-name` - Nombre del usuario
- `user-role` - Rol/correo del usuario
- `logout-btn` - Botón cerrar sesión

### Toast
- `toast` - Contenedor toast
- `toast-inner` - Tarjeta interna
- `toast-icon` - Icono del toast
- `toast-text` - Texto del mensaje

## 🚀 Próximas Mejoras Sugeridas

1. **Backend Integration**
   - Conectar botones de acción a Google Apps Script
   - Guardar marcaciones en Google Sheets
   - Validar permisos por rol

2. **Historial**
   - Vista de marcaciones del día/semana
   - Resumen de horas trabajadas
   - Exportar reportes

3. **Notificaciones**
   - Recordatorio para marcar salida a comer
   - Alerta si olvida marcar regreso
   - Notificación de fin de jornada

4. **Responsive**
   - Optimizar reloj para móviles
   - Ajustar grid de botones en tablets
   - Mejoras touch para mobile

5. **PWA**
   - Service Worker para offline
   - Manifest.json
   - Instalable como app

---

**Documentado:** 13 de enero de 2026  
**Versión:** BePresent v1.0.0  
**Estado:** ✅ Producción (Apps Script compatible)  
**Autor:** Sistema automatizado con supervisión humana

**Buscar:**
```html
<button id="google-login-btn" class="w-full flex items-center justify-center gap-3 bg-white text-slate-900 font-bold py-4 rounded-xl border border-white/20 hover:border-primary transition-all duration-300 shadow-[0_0_25px_rgba(19,127,236,0.25)] hover:shadow-[0_0_35px_rgba(19,127,236,0.35)] transform hover:-translate-y-0.5">
<img alt="Google" class="w-5 h-5" src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"/>
<span>Continuar con Google</span>
</button>
```

**Reemplazar por:**
```html
<button id="google-login-btn" type="button" class="w-full flex items-center justify-center gap-3 bg-white text-slate-900 font-bold py-4 rounded-xl border border-white/20 hover:border-primary transition-all duration-300 shadow-[0_0_25px_rgba(19,127,236,0.25)] hover:shadow-[0_0_35px_rgba(19,127,236,0.35)] transform hover:-translate-y-0.5">
<img id="google-icon" alt="Google" class="w-5 h-5" src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"/>
<span id="google-login-text">Continuar con Google</span>
<span id="google-spinner" class="hidden ml-2 size-5 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin"></span>
</button>
```

### 2. Agregar `type="button"` a Botones de Acción (líneas ~213-245)

Buscar cada `<button class="action-btn` y agregar `type="button"` después de `<button`.

**Ejemplos:**
```html
<button type="button" class="action-btn action-btn-inactive">
<button type="button" class="action-btn action-btn-active group">
<button type="button" class="action-btn action-btn-glow group">
```

### 3. Agregar Toast HTML (antes del `<script type="module">`, línea ~269)

**Agregar justo antes de `<script type="module">`:**
```html
<div id="toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 hidden">
  <div id="toast-inner" class="glass-card rounded-2xl px-4 py-3 flex items-center gap-3">
    <span id="toast-icon" class="material-symbols-outlined text-primary">info</span>
    <p id="toast-text" class="text-sm text-slate-200"></p>
  </div>
</div>
```

### 4. Actualizar JavaScript (dentro del `<script type="module">`)

#### 4.1 Agregar funciones showToast y setLoginLoading (después de `capitalize`)

**Buscar:**
```javascript
        const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);
```

**Agregar después:**
```javascript
        const showToast = (msg, icon = 'info', ms = 2600) => {
            const toast = document.getElementById('toast');
            const text = document.getElementById('toast-text');
            const ico = document.getElementById('toast-icon');
            if (!toast || !text || !ico) return;

            text.textContent = msg;
            ico.textContent = icon;

            toast.classList.remove('hidden');
            toast.classList.add('show');

            clearTimeout(showToast._t);
            showToast._t = setTimeout(() => {
                toast.classList.add('hidden');
                toast.classList.remove('show');
            }, ms);
        };

        const setLoginLoading = (loading) => {
            googleLoginBtn?.toggleAttribute('disabled', loading);
            googleLoginBtn?.classList.toggle('opacity-80', loading);
            googleLoginBtn?.classList.toggle('cursor-not-allowed', loading);

            document.getElementById('google-spinner')?.classList.toggle('hidden', !loading);
            const txt = document.getElementById('google-login-text');
            if (txt) txt.textContent = loading ? 'Abriendo Google…' : 'Continuar con Google';
        };
```

#### 4.2 Actualizar `updateStartTime` para sessionStorage

**Buscar:**
```javascript
        const updateStartTime = (timeLabel) => {
            startTimeEl.textContent = timeLabel || '--:--';
        };
```

**Reemplazar por:**
```javascript
        const updateStartTime = (timeLabel) => {
            startTimeEl.textContent = timeLabel || '--:--';
            if (timeLabel && timeLabel !== '--:--') {
                sessionStorage.setItem('startTimeLabel', timeLabel);
            }
        };
```

#### 4.3 Actualizar `resetSessionUi`

**Buscar:**
```javascript
        const resetSessionUi = () => {
            updateUserGreeting('Nombre');
            updateUserProfile('Nombre Apellido', 'Cargo', "https://via.placeholder.com/64x64?text=Foto");
            updateStartTime('--:--');
            showView(false);
        };
```

**Reemplazar por:**
```javascript
        const resetSessionUi = () => {
            updateUserGreeting('Nombre');
            updateUserProfile('Nombre Apellido', 'Cargo', "https://via.placeholder.com/64x64?text=Foto");
            updateStartTime('--:--');
            sessionStorage.removeItem('startTimeLabel');
            showView(false);
        };
```

#### 4.4 Actualizar `switchToDashboard` para aplicar ready class

**Buscar:**
```javascript
        const switchToDashboard = () => {
            showView(true);
        };
```

**Reemplazar por:**
```javascript
        const switchToDashboard = () => {
            const wrap = dashboardView?.querySelector('.stagger');
            wrap?.classList.remove('ready');
            showView(true);
            requestAnimationFrame(() => wrap?.classList.add('ready'));
        };
```

#### 4.5 Actualizar `onAuthStateChanged` para restaurar start-time

**Buscar la línea que dice:**
```javascript
                    // No actualizar startTime aquí, mantener el valor previo o usar sessionStorage
                    switchToDashboard();
```

**Reemplazar por:**
```javascript
                    const saved = sessionStorage.getItem('startTimeLabel');
                    if (saved) updateStartTime(saved);
                    switchToDashboard();
```

#### 4.6 Actualizar login handler completo

**Buscar:**
```javascript
        if (googleLoginBtn) {
            googleLoginBtn.addEventListener('click', async () => {
                try {
                    const result = await signInWithPopup(auth, provider);
                    const user = result.user;
                    const email = user.email || '';
                    if (!isAllowedDomain(email)) {
                        await signOut(auth);
                        alert('Solo se permite iniciar sesión con correos @aeropost.com');
                        console.warn(`[DEPURACIÓN] Dominio no permitido: ${email}`);
                        return;
                    }

                    const now = new Date();
                    const name = safeDisplayName(user);
                    updateUserGreeting(name);
                    updateUserProfile(name, email, user.photoURL);
                    updateStartTime(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
                    switchToDashboard();
                    console.log(`[DEPURACIÓN] Login Firebase OK | uid: ${user.uid} | email: ${email} | ISO: ${now.toISOString()}`);
                } catch (err) {
                    console.error('[DEPURACIÓN] Error login Firebase', err);
                    alert('No se pudo iniciar sesión con Google.');
                }
            });
        }
```

**Reemplazar por:**
```javascript
        if (googleLoginBtn) {
            googleLoginBtn.addEventListener('click', async () => {
                try {
                    setLoginLoading(true);
                    const result = await signInWithPopup(auth, provider);
                    const user = result.user;
                    const email = user.email || '';
                    if (!isAllowedDomain(email)) {
                        await signOut(auth);
                        showToast('Solo se permite iniciar sesión con correos @aeropost.com', 'warning');
                        console.warn(`[DEPURACIÓN] Dominio no permitido: ${email}`);
                        return;
                    }

                    const now = new Date();
                    const name = safeDisplayName(user);
                    updateUserGreeting(name);
                    updateUserProfile(name, email, user.photoURL);
                    const startLabel = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
                    updateStartTime(startLabel);
                    switchToDashboard();
                    console.log(`[DEPURACIÓN] Login Firebase OK | uid: ${user.uid} | email: ${email} | ISO: ${now.toISOString()}`);
                } catch (err) {
                    console.error('[DEPURACIÓN] Error login Firebase', err);
                    showToast('No se pudo iniciar sesión con Google', 'error');
                } finally {
                    setLoginLoading(false);
                }
            });
        }
```

#### 4.7 Reemplazar `setInterval` con reloj sincronizado

**Buscar al final del script:**
```javascript
        updateClock();
        setInterval(updateClock, 1000);
        attachDebugLogging();
```

**Reemplazar por:**
```javascript
        const startPreciseClock = () => {
            const tick = () => {
                updateClock();
                const now = new Date();
                const msToNext = 1000 - now.getMilliseconds();
                setTimeout(tick, msToNext);
            };
            tick();
        };

        updateClock();
        startPreciseClock();
        attachDebugLogging();
```

## 🎯 Beneficios de estas Mejoras

1. **Stagger seguro**: No deja elementos invisibles si falla animación
2. **Loader en botón**: Previene doble-click y mejora feedback visual
3. **Toast en vez de alert**: UX premium consistente con el diseño
4. **sessionStorage**: Mantiene hora de inicio al recargar
5. **Reloj sincronizado**: No deriva con el tiempo
6. **type="button"**: Previene submit accidental en futuros forms

## 📊 Estado Actual

- **CSS**: ✅ 100% completo
- **HTML estructural**: ✅ 100% completo  
- **HTML botones/toast**: ⏳ Pendiente aplicar manual
- **JavaScript**: ⏳ Pendiente aplicar manual

---

**Documentado:** 13 de enero de 2026  
**Versión:** BePresent v1.0.0  
**Firebase Auth**: Configurado para @aeropost.com
