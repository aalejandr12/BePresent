# 🐛 Solución: Pantalla Oscura en Login/Logout

## Problema Identificado

**Síntoma**: A veces, al hacer login o logout, la pantalla se queda completamente oscura (solo fondo y logo), sin mostrar ninguno de los views (`#view-login` o `#view-dashboard`).

**Causa Raíz**: Listeners de `transitionend` "colgados"

El problema ocurría por:
1. El sistema de transiciones agregaba un listener a `transitionend`
2. Si la transición no se completaba (o se interrumpía) el listener nunca se disparaba
3. Si se llamaba `showView()` varias veces seguidas, los listeners antiguos podían quedar "pegados"
4. Cuando ese mismo elemento volvía a animar, el listener viejo disparaba y lo ocultaba aunque fuera el que querías mostrar

**Diagrama del problema**:
```
Llamada 1: showView(true)
├─ Login se oculta
└─ Listener A se agrega a transitionend de Login

Llamada 2: showView(true) [MIENTRAS TRANSICIÓN DE LOGOUT EN PROGRESO]
├─ Listener A NUNCA se dispara (transición interrumpida)
└─ Listener B se agrega a transitionend de Login (nuevo)

Llamada 3: showView(false)
├─ Login vuelve a hacer transición
├─ Listener A dispara (VIEJO)
├─ Login se oculta (INCORRECTO, debería estar visible)
└─ Listener B nunca se dispara (removido al ocultar)

RESULTADO: Ambos views quedan hidden → Pantalla oscura
```

---

## Solución Implementada

### 1. Sistema de Token para Prevenir Listeners Colgados

```javascript
// Variable global para tracking
let viewToken = 0;

const showView = (toDashboard) => {
    // ...
    const token = ++viewToken; // Incrementar token para cada cambio de vista
    
    const finalizeHide = () => {
        // Si ya hubo otro cambio de vista, no hagas nada
        if (token !== viewToken) return;
        hideEl.classList.add('hidden');
    };
    
    // ...
};
```

**Cómo funciona**:
- Cada llamada a `showView()` incrementa `viewToken`
- El listener guarda el token actual en su closure
- Al disparar, verifica si el token es todavía válido
- Si cambió de vista en el medio, `finalizeHide()` no hace nada

**Flujo corregido**:
```
Llamada 1: showView(true) → token = 1
├─ Listener A se agrega con token=1

Llamada 2: showView(true) → token = 2 [Interrumpe transición]
├─ Listener A nunca dispara (ok, transición interrumpida)
└─ Listener B se agrega con token=2

Llamada 3: showView(false) → token = 3
├─ Listener B vuelve a disparar con token=2
├─ Verifica: ¿token 2 === viewToken 3? NO
├─ finalizeHide() retorna sin hacer nada (SEGURO)
└─ Listener C se agrega con token=3

RESULTADO: Solo el listener C correcto procede
```

### 2. `{ once: true }` para Seguridad Extra

```javascript
hideEl.addEventListener(
    'transitionend',
    (e) => { /* ... */ },
    { once: true }  // ← Se elimina automáticamente después de disparar
);
```

**Beneficio**: Aunque el token no lo hubiera evitado, `{ once: true }` garantiza que el listener se elimina automáticamente, impidiendo que quede colgado.

### 3. Fallback con setTimeout

```javascript
const finalizeHide = () => {
    if (token !== viewToken) return;
    hideEl.classList.add('hidden');
};

// Fallback: si por cualquier razón no se dispara transitionend
const fallback = setTimeout(finalizeHide, 320);

hideEl.addEventListener(
    'transitionend',
    (e) => {
        if (e.propertyName !== 'opacity') return;
        clearTimeout(fallback);
        finalizeHide();
    },
    { once: true }
);
```

**Lógica**:
- Si `transitionend` dispara: `clearTimeout()` cancela el fallback
- Si `transitionend` NO dispara en 320ms: el fallback ejecuta `finalizeHide()`
- En ambos casos: el elemento se oculta correctamente

**Seguridad**: El token sigue validando, así que incluso el fallback respeta si cambió de vista.

### 4. Permitir Transición Incluso si ya estaba Hidden

```javascript
// Preparar el que se oculta
hideEl.classList.remove('hidden'); // ← IMPORTANTE
void hideEl.offsetHeight;
hideEl.classList.remove('view-visible');
hideEl.classList.add('view-hidden');
```

**Por qué**: Si `hideEl` estaba con `display: none` (hidden), la transición de CSS no se aplica. Al remover `hidden` permitimos que la transición ocurra normalmente.

---

## Mejoras Adicionales

### 5. Limpiar Modal en resetSessionUi()

```javascript
const resetSessionUi = () => {
    // Apagar spinner de login (por si quedó pegado)
    setLoginLoading(false);
    
    // ... resto de resets ...
    
    // CRÍTICO: Cerrar modal de ubicación si está abierto
    const modal = document.getElementById('ubicacion-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    
    showView(false);
};
```

**Beneficios**:
- Cierra el modal de ubicación en cualquier reset de sesión
- Apaga loading spinner por si quedó pegado
- Garantiza que la pantalla no queda oscura

### 6. Evitar Doble Reset en Logout

```javascript
// ANTES (problemático)
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await signOut(auth);
        resetSessionUi(); // Reset manual
    });
}

// onAuthStateChanged también hace resetSessionUi()
// → Doble reset, posible race condition

// DESPUÉS (correcto)
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await signOut(auth);
        // NO llamar resetSessionUi() aquí
        // onAuthStateChanged se encargará
    });
}
```

**Ventaja**: Una sola fuente de verdad (onAuthStateChanged), sin race conditions.

---

## Verificación Rápida en Consola

Si la pantalla se queda oscura, abre DevTools y ejecuta:

```javascript
// Verificar qué views están ocultos
document.getElementById('view-login').className
document.getElementById('view-dashboard').className

// Debería mostrar algo como:
// "view hidden view-hidden"
// "view view-visible" (o "view-hidden" si es el que se oculta)

// Si ambos muestran "hidden", ese es el problema identificado.
```

Para verificar que el token funciona:

```javascript
// Ver el token actual
console.log('viewToken:', viewToken);

// Simular cambios rápidos
showView(true);
console.log('viewToken después de true:', viewToken);

showView(false);
console.log('viewToken después de false:', viewToken);
```

---

## Testing Manual

### Test 1: Logout Normal
1. Haz login
2. Haz logout
3. Verifica que aparezca login nuevamente (no oscuro)

### Test 2: Login Rápido
1. Abre DevTools (F12)
2. Haz login
3. Mientras carga, abre otra pestaña y olvídalo
4. Vuelve a la pestaña anterior
5. Debería mostrar dashboard, no oscuro

### Test 3: Dominio No Autorizado
1. Intenta login con email no @aeropost.com
2. Debe rechazar y mostrar login de nuevo (no oscuro)

### Test 4: Error de Red
1. Desconecta internet brevemente
2. Intenta login
3. Debería mostrar error en toast y mantener login visible

---

## Líneas de Código Modificadas

**Archivo**: `Index.html`

**Cambios**:
1. **Línea ~875**: Nueva variable `let viewToken = 0;`
2. **Líneas ~878-922**: Función `showView()` completamente reescrita
3. **Líneas ~924-954**: `resetSessionUi()` mejorada con limpieza de modal y loading
4. **Líneas ~1025-1037**: `logoutBtn` sin llamada a `resetSessionUi()`

---

## Documentación de Patrones

Estos patrones están también documentados en:
- **CODIGO_LIMPIO.md**: Sección "Guard Clauses + Race Condition Prevention"
- **ARQUITECTURA.md**: Sección "CSS Positioning Fix para Modales"

---

## Referencias

**Problema original**: Listeners de `transitionend` quedaban "colgados" si la transición se interrumpía o no ocurría.

**Solución**: Combinación de:
- Token para invalidar listeners antiguos
- `{ once: true }` para eliminar automáticamente
- Fallback con setTimeout
- Verificación de estado antes de ejecutar acciones

**Beneficio**: Pantalla nunca se queda oscura, incluso ante cambios rápidos o interrupciones.
