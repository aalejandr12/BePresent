# Estructura de Google Sheets - BePresent v1.0.0

## Arquitectura de Datos

El sistema utiliza **Event Sourcing + Compensating Transactions** para garantizar integridad de datos al estilo bancario, asegurando que ninguna marcación se pierda bajo ninguna circunstancia.

---

## Hoja: **Log** (Tabla de Auditoría/Eventos)

### Propósito
Registro de auditoría inmutable para todas las marcaciones. Cada intento de marcación genera un evento que queda permanentemente registrado. Implementa patrón de compensating transactions para auto-recuperación en caso de fallos.

### Estructura de Columnas

| Columna | Nombre | Tipo | Descripción | Ejemplo |
|---------|--------|------|-------------|---------|
| **A** | ID | Numérico | Identificador único auto-incremental | 1, 2, 3... |
| **B** | Timestamp | DateTime | Fecha/hora de creación del evento (ISO 8601) | `2026-01-14T09:15:30Z` |
| **C** | Email | String | Correo del empleado (@aeropost.com) | `juan.garcia@aeropost.com` |
| **D** | Nombre | String | Nombre completo (obtenido de hoja Usuarios) | `Juan García` |
| **E** | Acción | String | Tipo de marcación | `Entrada`, `Salida a Comer`, `Regreso de Comer`, `Salida` |
| **F** | Hora Marcada | String | Hora exacta formateada (dd/mm/yyyy HH:MM:SS) | `14/01/2026 09:15:30` |
| **G** | Estado | String | Estado del evento | `PENDIENTE`, `COMPLETADO`, `ERROR` |
| **H** | Intentos | Numérico | Contador de intentos de procesamiento | 1, 2, 3, 4, 5 |
| **I** | Último Intento | DateTime | Timestamp del último intento | `2026-01-14T09:15:35Z` |
| **J** | Mensaje Error | String | Descripción del error (vacío si OK) | `Usuario no registrado`, `""` |
| **K** | ID Asistencia | String/Numérico | Referencia a fila en hoja Marcacion | `45`, `102` |

### Notas Técnicas
- **Columna D (Nombre)**: Se complementa automáticamente buscando el correo (columna C) en hoja Usuarios
- **Columna A (Código)**: Se obtiene de hoja Usuarios al buscar por correo
- **Inmutabilidad**: Los eventos nunca se borran, solo se actualiza su estado
- **Máximo de reintentos**: 5 intentos antes de enviar alerta por email

---

## Hoja: **Marcacion** (Registros de Asistencia del Día)

### Propósito
Tabla de marcaciones diarias. Cada fila representa una jornada de un empleado. Las columnas se van llenando secuencialmente a medida que el empleado marca Entrada → Salida a Comer → Regreso → Salida.

### Estructura de Columnas

| Columna | Nombre | Tipo | Descripción | Ejemplo |
|---------|--------|------|-------------|---------|
| **A** | Código | String | Código del empleado (obtenido de Usuarios) | `EMP001`, `EMP042` |
| **B** | Nombre | String | Nombre completo del empleado | `Juan García` |
| **C** | Lugar de Marcaje | String | Ubicación de marcación | `Home Office`, `Oficina Central` |
| **D** | Hora de Entrada | String | Fecha/hora de entrada (dd/mm/yyyy HH:MM:SS) | `14/01/2026 09:15:30` |
| **E** | Hora Inicio de Almuerzo | String | Fecha/hora de salida a comer | `14/01/2026 13:00:15` |
| **F** | Hora Retorno de Almuerzo | String | Fecha/hora de regreso de comer | `14/01/2026 14:05:00` |
| **G** | Hora de Salida | String | Fecha/hora de salida del día | `14/01/2026 18:30:00` |
| **H** | Correo | String | Email del empleado | `juan.garcia@aeropost.com` |

### Lógica de Actualización
- **Nueva jornada**: Si no existe fila con correo (H) + fecha de hoy en columna D, se crea nueva fila
- **Actualización secuencial**: Si ya existe fila del día, se actualiza la columna correspondiente:
  - Botón "Entrada" → actualiza columna D
  - Botón "Salida a Comer" → actualiza columna E
  - Botón "Regreso de Comer" → actualiza columna F
  - Botón "Salida" → actualiza columna G
- **Identificación de fila**: Se busca por combinación de correo (H) + fecha actual comparando solo la fecha (sin hora) de columna D

### Notas Técnicas
- **Columna C (Lugar)**: Por el momento fijo en `"Home Office"`, será configurable en futuras versiones
- **Formato de fecha**: `dd/mm/yyyy HH:MM:SS` (día/mes/año hora:minutos:segundos)
- **Marcación secuencial**: Los botones se habilitan progresivamente según la lógica del frontend

---

## Hoja: **Usuarios** (Catálogo de Empleados)

### Propósito
Catálogo maestro de empleados registrados en el sistema. Contiene información de empleados y su estado actual (en línea, en break, desconectado). Se actualiza dinámicamente con cada marcación.

### Estructura de Columnas

| Columna | Nombre | Tipo | Descripción | Ejemplo |
|---------|--------|------|-------------|---------|
| **A** | Código | String | Código único del empleado | `EMP001`, `EMP042` |
| **B** | Nombre | String | Nombre completo del empleado | `Juan García` |
| **C** | Estado | String | Estado actual del empleado | `Online`, `Break`, `Offline` |
| **D** | Ubicación | String | Ubicación actual de trabajo | `Home Office`, `Oficina Central` |
| **E** | Correo | String | Email corporativo (@aeropost.com) | `juan.garcia@aeropost.com` |

### Lógica de Actualización de Estado
El estado (columna C) se actualiza automáticamente según la acción de marcación:

| Acción | Estado Resultante |
|--------|-------------------|
| **Entrada** | `Online` |
| **Salida a Comer** | `Break` |
| **Regreso de Comer** | `Online` |
| **Salida** | `Offline` |

### Notas Técnicas
- **Columna D (Ubicación)**: Por el momento fija en `"Home Office"`, será configurable en futuras versiones
- **Validación crítica**: Si un usuario intenta marcar y su correo no existe en esta tabla, se genera ERROR inmediato y se envía email de alerta a `caramirez@aeropost.com`
- **Búsqueda**: Se realiza por columna E (Correo) para obtener Código (A) y Nombre (B)

---

## Flujo de Datos (Event Sourcing Pattern)

```
1. Usuario presiona botón (ej: "Entrada")
   ↓
2. Frontend captura datos exactos:
   - Timestamp ISO: 2026-01-14T09:15:30Z
   - Fecha/Hora formateada: 14/01/2026 09:15:30
   - Email: usuario@aeropost.com
   - Acción: Entrada
   ↓
3. Apps Script doPost() recibe datos
   ↓
4. PASO 1: Crear evento en Log (INMEDIATO)
   - Buscar usuario en hoja Usuarios por correo
   - Si NO existe → ERROR + email a caramirez@aeropost.com
   - Si existe → Crear evento PENDIENTE con Código y Nombre
   ↓
5. PASO 2: Escribir en Marcacion (TRANSACCIÓN)
   - Buscar fila del día (correo + fecha de hoy)
   - Si no existe → crear nueva fila
   - Si existe → actualizar columna correspondiente (D/E/F/G)
   ↓
6. PASO 3: Actualizar estado en Usuarios
   - Actualizar columna C (Estado) según acción
   - Actualizar columna D (Ubicación) = "Home Office"
   ↓
7. VALIDACIÓN:
   ✓ Todo OK → Actualizar Log:
       - Estado: COMPLETADO
       - ID Asistencia: número de fila en Marcacion
   ✗ Falló → Actualizar Log:
       - Estado: ERROR
       - Mensaje Error: descripción
   ↓
8. Responder al frontend con resultado
   ↓
9. SI FALLÓ: Trigger automático (cada 5 minutos)
   - Buscar eventos con Estado=ERROR o PENDIENTE
   - Reintentar pasos 5-6
   - Incrementar columna Intentos
   - Actualizar Último Intento
   - Si Intentos > 5 → Email a caramirez@aeropost.com
```

---

## Garantías del Sistema

1. **Inmutabilidad**: Los eventos en Log nunca se borran, solo se actualizan estado
2. **Auditabilidad**: Historial completo de intentos y errores con timestamps exactos
3. **Recuperación Automática**: Sistema auto-repara errores mediante reintentos programados
4. **Integridad de Datos**: Datos exactos capturados en el momento del clic, sin alteración
5. **Trazabilidad Completa**: Cada marcación tiene ID único, timestamps precisos y estados
6. **Validación de Usuario**: No se permite marcación de usuarios no registrados
7. **Alertas Proactivas**: Emails automáticos en caso de errores críticos o usuarios no registrados
8. **Secuencialidad**: Marcaciones progresivas (Entrada → Salida a Comer → Regreso → Salida)

---

## Sistema de Alertas por Email

### Destinatario
Todas las alertas se envían a: **caramirez@aeropost.com**

### Tipos de Alertas

#### 1. Usuario No Registrado (Inmediato)
**Trigger**: Usuario intenta marcar pero su correo no existe en hoja Usuarios

**Contenido del email**:
```
Asunto: ⚠️ BePresent - Usuario No Registrado

Usuario no registrado intentó marcar asistencia:

• Email: juan.nuevo@aeropost.com
• Acción: Entrada
• Fecha/Hora: 14/01/2026 09:15:30
• Estado: ERROR - Usuario no existe en sistema

Acción requerida: Registrar usuario en hoja Usuarios antes de permitir marcaciones.
```

#### 2. Fallo Después de 5 Intentos
**Trigger**: Evento en Log tiene 5 intentos fallidos

**Contenido del email**:
```
Asunto: 🔴 BePresent - Fallo Crítico en Marcación

Marcación falló después de 5 intentos:

• ID Evento: 142
• Usuario: Juan García (juan.garcia@aeropost.com)
• Acción: Salida a Comer
• Fecha/Hora: 14/01/2026 13:00:15
• Intentos: 5
• Último error: [descripción del error]

Acción requerida: Revisar logs de Google Sheets y estado del sistema.
```

---

## Notas Técnicas

- **Zona Horaria**: Timestamps en formato local (dd/mm/yyyy HH:MM:SS)
- **ID Auto-incremental**: Generado por Apps Script (última fila + 1)
- **Reintentos**: Máximo 5 intentos con frecuencia de 5 minutos
- **Trigger**: Apps Script Time-driven trigger configurado cada 5 minutos
- **Acceso Log**: Solo administradores deben tener acceso a hoja Log completa
- **Formato de fecha**: dd/mm/yyyy HH:MM:SS (día/mes/año hora:minutos:segundos)
- **Ubicación por defecto**: "Home Office" (configurable en futuras versiones)

---

## Validaciones Implementadas

1. **Validación de usuario**: Correo debe existir en hoja Usuarios
2. **Validación de secuencia**: Marcaciones deben seguir orden lógico (frontend)
3. **Validación de fecha**: Solo se actualiza fila del día corriente
4. **Validación de correo**: Solo dominios @aeropost.com permitidos (frontend)
5. **Validación de reintentos**: Máximo 5 intentos antes de alerta

---

*Última actualización: 14 de enero de 2026*  
*Versión: BePresent v1.0.0*  
*Patrón: Event Sourcing + Compensating Transactions*
