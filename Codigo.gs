/**
 * ================================================================
 * BePresent v1.0.0 - Sistema de Control de Asistencia
 * ================================================================
 * 
 * Backend de Google Apps Script implementando patrón Event Sourcing
 * con Compensating Transactions para garantizar integridad de datos.
 * 
 * Arquitectura:
 * - Event Sourcing: Cada marcación genera un evento inmutable en Log
 * - Compensating Transactions: Sistema de reintentos automáticos
 * - Validación de usuarios: No permite marcaciones sin registro previo
 * - Alertas automáticas: Emails en caso de errores críticos
 * 
 * @author BePresent Team
 * @version 1.0.0
 * @date 2026-01-14
 */

// ================================================================
// CONFIGURACIÓN GLOBAL
// ================================================================

/**
 * ID del Google Spreadsheet
 * URL: https://docs.google.com/spreadsheets/d/1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ/edit
 */
const SPREADSHEET_ID = '1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ';

/**
 * Nombres de las hojas en Google Sheets
 */
const SHEET_NAMES = {
  LOG: 'Log',
  MARCACION: 'Marcacion',
  USUARIOS: 'Usuarios'
};

/**
 * Email del administrador para alertas
 */
const ADMIN_EMAIL = 'caramirez@aeropost.com';

/**
 * Configuración de reintentos
 */
const CONFIG = {
  MAX_RETRY: 5,           // Máximo de intentos antes de enviar alerta
  RETRY_INTERVAL: 5,      // Minutos entre reintentos (para trigger)
  DEFAULT_LOCATION: 'Home Office'  // Ubicación por defecto
};

/**
 * Mapeo de acciones a estados de usuario
 */
const ACTION_TO_STATE = {
  'Entrada': 'Online',
  'Salida a Comer': 'Break',
  'Regreso de Comer': 'Online',
  'Salida': 'Offline'
};

/**
 * Mapeo de acciones a columnas en hoja Marcacion
 */
const ACTION_TO_COLUMN = {
  'Entrada': 4,              // Columna D
  'Salida a Comer': 5,       // Columna E
  'Regreso de Comer': 6,     // Columna F
  'Salida': 7                // Columna G
};

// ================================================================
// FUNCIÓN DOGET - SERVIR HTML
// ================================================================

/**
 * Sirve la aplicación web HTML.
 * Apps Script requiere doGet() para aplicaciones web.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('BePresent')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}


// ================================================================
// FUNCIÓN PRINCIPAL - RECIBE DATOS DEL FRONTEND
// ================================================================

/**
 * Función principal que recibe peticiones POST del frontend.
 * Implementa patrón Event Sourcing: primero registra evento, luego procesa.
 * 
 * @param {Object} e - Objeto de evento con parámetros POST
 * @returns {TextOutput} Respuesta JSON con resultado
 * 
 * Flujo:
 * 1. Validar datos recibidos
 * 2. Crear evento en Log (PENDIENTE)
 * 3. Procesar marcación (Marcacion + Usuarios)
 * 4. Actualizar evento en Log (COMPLETADO o ERROR)
 * 5. Retornar respuesta al frontend
 */
function doPost(e) {
  try {
    // Parsear datos JSON del frontend
    const data = JSON.parse(e.postData.contents);
    
    // Validar campos requeridos
    if (!data.email || !data.accion || !data.timestamp || !data.horaFormateada) {
      return createJsonResponse(false, 'Datos incompletos en la petición');
    }
    
    // Obtener spreadsheet
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // PASO 1: Crear evento en Log (Event Sourcing)
    const logId = createLogEvent(ss, data);
    
    if (logId === null) {
      // Usuario no registrado, email ya enviado en createLogEvent
      return createJsonResponse(false, 'Usuario no registrado en el sistema');
    }
    
    // PASO 2: Procesar marcación (Compensating Transaction)
    const result = processMarcacion(ss, data, logId);
    
    // PASO 3: Actualizar evento en Log con resultado
    updateLogEvent(ss, logId, result);
    
    // PASO 4: Retornar respuesta
    return createJsonResponse(result.success, result.message, result);
    
  } catch (error) {
    Logger.log('Error en doPost: ' + error.toString());
    return createJsonResponse(false, 'Error interno del servidor: ' + error.toString());
  }
}

// ================================================================
// GESTIÓN DE EVENTOS (LOG) - EVENT SOURCING
// ================================================================

/**
 * Crea un nuevo evento en la hoja Log.
 * Este es el primer paso del Event Sourcing: registrar intención antes de procesar.
 * 
 * @param {Spreadsheet} ss - Objeto Spreadsheet
 * @param {Object} data - Datos de la marcación
 * @returns {number|null} ID del evento creado, o null si usuario no existe
 * 
 * Columnas Log:
 * A: ID | B: Timestamp | C: Email | D: Nombre | E: Acción | F: Hora Marcada
 * G: Estado | H: Intentos | I: Último Intento | J: Mensaje Error | K: ID Asistencia
 */
function createLogEvent(ss, data) {
  const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
  const usuariosSheet = ss.getSheetByName(SHEET_NAMES.USUARIOS);
  
  // Buscar usuario en hoja Usuarios por correo (columna E)
  const usuario = findUserByEmail(usuariosSheet, data.email);
  
  if (!usuario) {
    // Usuario no registrado: enviar email de alerta inmediato
    sendUserNotFoundEmail(data);
    return null;
  }
  
  // Generar ID auto-incremental
  const lastRow = logSheet.getLastRow();
  const newId = lastRow > 1 ? logSheet.getRange(lastRow, 1).getValue() + 1 : 1;
  
  // Crear fila de evento
  const eventRow = [
    newId,                              // A: ID
    new Date(),                         // B: Timestamp (ISO automático)
    data.email,                         // C: Email
    usuario.nombre,                     // D: Nombre (de tabla Usuarios)
    data.accion,                        // E: Acción
    data.horaFormateada,                // F: Hora Marcada
    'PENDIENTE',                        // G: Estado
    1,                                  // H: Intentos
    new Date(),                         // I: Último Intento
    '',                                 // J: Mensaje Error (vacío)
    ''                                  // K: ID Asistencia (vacío por ahora)
  ];
  
  // Agregar evento a Log
  logSheet.appendRow(eventRow);
  
  Logger.log('Evento creado en Log - ID: ' + newId + ', Usuario: ' + usuario.nombre);
  
  return newId;
}

/**
 * Actualiza el estado de un evento en Log después de procesar.
 * 
 * @param {Spreadsheet} ss - Objeto Spreadsheet
 * @param {number} logId - ID del evento a actualizar
 * @param {Object} result - Resultado del procesamiento
 */
function updateLogEvent(ss, logId, result) {
  const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
  const data = logSheet.getDataRange().getValues();
  
  // Buscar fila del evento por ID (columna A)
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === logId) {
      const rowIndex = i + 1;
      
      // Actualizar estado (columna G)
      logSheet.getRange(rowIndex, 7).setValue(result.success ? 'COMPLETADO' : 'ERROR');
      
      // Actualizar último intento (columna I)
      logSheet.getRange(rowIndex, 9).setValue(new Date());
      
      // Actualizar mensaje de error si aplica (columna J)
      if (!result.success && result.error) {
        logSheet.getRange(rowIndex, 10).setValue(result.error);
      }
      
      // Actualizar ID Asistencia si completado (columna K)
      if (result.success && result.marcacionRow) {
        logSheet.getRange(rowIndex, 11).setValue(result.marcacionRow);
      }
      
      Logger.log('Evento actualizado - ID: ' + logId + ', Estado: ' + (result.success ? 'COMPLETADO' : 'ERROR'));
      break;
    }
  }
}

// ================================================================
// PROCESAMIENTO DE MARCACIÓN - COMPENSATING TRANSACTION
// ================================================================

/**
 * Procesa la marcación en hojas Marcacion y Usuarios.
 * Esta es la transacción compensable: si falla, queda registrada en Log para reintento.
 * 
 * @param {Spreadsheet} ss - Objeto Spreadsheet
 * @param {Object} data - Datos de la marcación
 * @param {number} logId - ID del evento en Log
 * @returns {Object} Resultado con {success, message, marcacionRow, error}
 */
function processMarcacion(ss, data, logId) {
  try {
    const marcacionSheet = ss.getSheetByName(SHEET_NAMES.MARCACION);
    const usuariosSheet = ss.getSheetByName(SHEET_NAMES.USUARIOS);
    
    // Buscar datos del usuario
    const usuario = findUserByEmail(usuariosSheet, data.email);
    
    if (!usuario) {
      return {
        success: false,
        error: 'Usuario no encontrado en sistema',
        message: 'Error: Usuario no registrado'
      };
    }
    
    // TRANSACCIÓN 1: Escribir/actualizar en Marcacion
    const marcacionRow = writeMarcacion(marcacionSheet, data, usuario);
    
    // TRANSACCIÓN 2: Actualizar estado en Usuarios
    updateUserStatus(usuariosSheet, data.email, data.accion);
    
    return {
      success: true,
      message: 'Marcación registrada correctamente',
      marcacionRow: marcacionRow
    };
    
  } catch (error) {
    Logger.log('Error en processMarcacion: ' + error.toString());
    return {
      success: false,
      error: error.toString(),
      message: 'Error al procesar marcación: ' + error.toString()
    };
  }
}


/**
 * Escribe o actualiza marcación en hoja Marcacion.
 * Lógica: busca fila del día por correo+fecha, actualiza columna específica.
 * 
 * @param {Sheet} sheet - Hoja Marcacion
 * @param {Object} data - Datos de marcación
 * @param {Object} usuario - Datos del usuario (código, nombre)
 * @returns {number} Número de fila afectada
 * 
 * Columnas Marcacion:
 * A: Código | B: Nombre | C: Lugar | D: Entrada | E: Salida a Comer
 * F: Regreso | G: Salida | H: Correo
 */
function writeMarcacion(sheet, data, usuario) {
  const allData = sheet.getDataRange().getValues();
  const today = extractDate(data.horaFormateada); // Solo fecha sin hora
  
  // Buscar fila del día: correo (H) + fecha en columna D
  let targetRow = null;
  
  for (let i = 1; i < allData.length; i++) {
    const rowEmail = allData[i][7]; // Columna H
    const rowEntrada = allData[i][3]; // Columna D (Hora de Entrada)
    
    if (rowEmail === data.email && rowEntrada) {
      const rowDate = extractDate(rowEntrada.toString());
      
      if (rowDate === today) {
        targetRow = i + 1; // +1 porque arrays son 0-indexed
        break;
      }
    }
  }
  
  // Determinar columna según acción
  const targetColumn = ACTION_TO_COLUMN[data.accion];
  
  if (!targetColumn) {
    throw new Error('Acción no válida: ' + data.accion);
  }
  
  if (targetRow) {
    // Actualizar fila existente
    sheet.getRange(targetRow, targetColumn).setValue(data.horaFormateada);
    Logger.log('Marcación actualizada - Fila: ' + targetRow + ', Columna: ' + targetColumn);
    
  } else {
    // Crear nueva fila para hoy
    const newRow = [
      usuario.codigo,           // A: Código
      usuario.nombre,           // B: Nombre
      CONFIG.DEFAULT_LOCATION,  // C: Lugar
      '',                       // D: Hora de Entrada
      '',                       // E: Hora Salida a Comer
      '',                       // F: Hora Regreso
      '',                       // G: Hora de Salida
      data.email                // H: Correo
    ];
    
    // Colocar hora en la columna correcta (índice 0-based)
    newRow[targetColumn - 1] = data.horaFormateada;
    
    sheet.appendRow(newRow);
    targetRow = sheet.getLastRow();
    Logger.log('Nueva fila de marcación creada - Fila: ' + targetRow);
  }
  
  return targetRow;
}

/**
 * Actualiza el estado del usuario en hoja Usuarios.
 * 
 * @param {Sheet} sheet - Hoja Usuarios
 * @param {String} email - Correo del usuario
 * @param {String} accion - Acción realizada (Entrada, Salida, etc.)
 * 
 * Columnas Usuarios:
 * A: Código | B: Nombre | C: Estado | D: Ubicación | E: Correo
 */
function updateUserStatus(sheet, email, accion) {
  const data = sheet.getDataRange().getValues();
  
  // Buscar usuario por correo (columna E)
  for (let i = 1; i < data.length; i++) {
    if (data[i][4] === email) { // Columna E (0-indexed = 4)
      const rowIndex = i + 1;
      
      // Actualizar estado (columna C)
      const newState = ACTION_TO_STATE[accion];
      sheet.getRange(rowIndex, 3).setValue(newState);
      
      // Actualizar ubicación (columna D)
      sheet.getRange(rowIndex, 4).setValue(CONFIG.DEFAULT_LOCATION);
      
      Logger.log('Estado de usuario actualizado - Email: ' + email + ', Nuevo estado: ' + newState);
      break;
    }
  }
}

// ================================================================
// FUNCIONES AUXILIARES
// ================================================================

/**
 * Busca un usuario en la hoja Usuarios por correo.
 * 
 * @param {Sheet} sheet - Hoja Usuarios
 * @param {String} email - Correo a buscar
 * @returns {Object|null} {codigo, nombre} o null si no existe
 */
function findUserByEmail(sheet, email) {
  const data = sheet.getDataRange().getValues();
  
  // Buscar en columna E (Correo)
  for (let i = 1; i < data.length; i++) {
    if (data[i][4] === email) {
      return {
        codigo: data[i][0],    // Columna A
        nombre: data[i][1],    // Columna B
        row: i + 1
      };
    }
  }
  
  return null;
}

/**
 * Extrae solo la fecha (dd/mm/yyyy) de un string de fecha/hora.
 * 
 * @param {String} dateTimeString - String con formato "dd/mm/yyyy HH:MM:SS"
 * @returns {String} Fecha sin hora "dd/mm/yyyy"
 */
function extractDate(dateTimeString) {
  if (!dateTimeString) return '';
  
  const str = dateTimeString.toString();
  const parts = str.split(' ');
  
  return parts[0]; // Retorna solo "dd/mm/yyyy"
}

/**
 * Crea respuesta JSON para el frontend.
 * 
 * @param {Boolean} success - Si la operación fue exitosa
 * @param {String} message - Mensaje para mostrar al usuario
 * @param {Object} data - Datos adicionales opcionales
 * @returns {TextOutput} Respuesta JSON
 */
function createJsonResponse(success, message, data = {}) {
  const response = {
    success: success,
    message: message,
    ...data
  };
  
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

// ================================================================
// SISTEMA DE REINTENTOS (TRIGGER)
// ================================================================

/**
 * Función ejecutada por trigger time-driven cada 5 minutos.
 * Busca eventos ERROR o PENDIENTE y reintenta procesarlos.
 * 
 * Para configurar trigger:
 * 1. Editor Apps Script > Triggers (reloj)
 * 2. Add Trigger > retryFailedEvents
 * 3. Time-driven > Minutes timer > Every 5 minutes
 */
function retryFailedEvents() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
    const data = logSheet.getDataRange().getValues();
    
    Logger.log('Iniciando revisión de eventos fallidos...');
    
    // Recorrer eventos (saltar header)
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const estado = row[6];      // Columna G: Estado
      const intentos = row[7];    // Columna H: Intentos
      
      // Solo procesar ERROR o PENDIENTE
      if (estado !== 'ERROR' && estado !== 'PENDIENTE') continue;
      
      // Si ya tiene 5 intentos, enviar email y marcar como finalizado
      if (intentos >= CONFIG.MAX_RETRY) {
        sendMaxRetryEmail(row);
        
        // Actualizar mensaje de error
        logSheet.getRange(i + 1, 10).setValue('Máximo de reintentos alcanzado');
        continue;
      }
      
      // Reintentar procesamiento
      Logger.log('Reintentando evento ID: ' + row[0]);
      
      const dataToRetry = {
        email: row[2],           // Columna C
        accion: row[4],          // Columna E
        timestamp: row[1],       // Columna B
        horaFormateada: row[5]   // Columna F
      };
      
      const result = processMarcacion(ss, dataToRetry, row[0]);
      
      // Actualizar evento
      const rowIndex = i + 1;
      logSheet.getRange(rowIndex, 7).setValue(result.success ? 'COMPLETADO' : 'ERROR');
      logSheet.getRange(rowIndex, 8).setValue(intentos + 1); // Incrementar intentos
      logSheet.getRange(rowIndex, 9).setValue(new Date());   // Último intento
      
      if (!result.success) {
        logSheet.getRange(rowIndex, 10).setValue(result.error);
      } else {
        logSheet.getRange(rowIndex, 11).setValue(result.marcacionRow);
      }
      
      Logger.log('Reintento completado - Éxito: ' + result.success);
    }
    
  } catch (error) {
    Logger.log('Error en retryFailedEvents: ' + error.toString());
  }
}

// ================================================================
// SISTEMA DE ALERTAS POR EMAIL
// ================================================================

/**
 * Envía email cuando un usuario no registrado intenta marcar.
 * 
 * @param {Object} data - Datos de la marcación fallida
 */
function sendUserNotFoundEmail(data) {
  const subject = '⚠️ BePresent - Usuario No Registrado';
  
  const body = `
Usuario no registrado intentó marcar asistencia:

• Email: ${data.email}
• Acción: ${data.accion}
• Fecha/Hora: ${data.horaFormateada}
• Estado: ERROR - Usuario no existe en sistema

Acción requerida: 
Registrar usuario en hoja "Usuarios" antes de permitir marcaciones.

---
BePresent v1.0.0 - Sistema de Control de Asistencia
  `;
  
  MailApp.sendEmail(ADMIN_EMAIL, subject, body);
  Logger.log('Email enviado: Usuario no registrado - ' + data.email);
}

/**
 * Envía email cuando un evento falla después de 5 reintentos.
 * 
 * @param {Array} eventRow - Fila del evento en Log
 */
function sendMaxRetryEmail(eventRow) {
  const subject = '🔴 BePresent - Fallo Crítico en Marcación';
  
  const body = `
Marcación falló después de ${CONFIG.MAX_RETRY} intentos:

• ID Evento: ${eventRow[0]}
• Usuario: ${eventRow[3]} (${eventRow[2]})
• Acción: ${eventRow[4]}
• Fecha/Hora: ${eventRow[5]}
• Intentos: ${eventRow[7]}
• Último error: ${eventRow[9] || 'No especificado'}

Acción requerida: 
Revisar logs de Google Sheets y estado del sistema.

---
BePresent v1.0.0 - Sistema de Control de Asistencia
  `;
  
  MailApp.sendEmail(ADMIN_EMAIL, subject, body);
  Logger.log('Email enviado: Máximo de reintentos - ID ' + eventRow[0]);
}

// ================================================================
// FUNCIONES DE UTILIDAD PARA DEBUGGING
// ================================================================

/**
 * Función de prueba para validar configuración.
 * Ejecutar manualmente desde Editor Apps Script para verificar conexión.
 */
function testConnection() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    Logger.log('✓ Conexión exitosa al Spreadsheet');
    
    const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
    Logger.log('✓ Hoja Log encontrada: ' + (logSheet ? 'Sí' : 'No'));
    
    const marcacionSheet = ss.getSheetByName(SHEET_NAMES.MARCACION);
    Logger.log('✓ Hoja Marcacion encontrada: ' + (marcacionSheet ? 'Sí' : 'No'));
    
    const usuariosSheet = ss.getSheetByName(SHEET_NAMES.USUARIOS);
    Logger.log('✓ Hoja Usuarios encontrada: ' + (usuariosSheet ? 'Sí' : 'No'));
    
    Logger.log('✓ Configuración validada correctamente');
    
  } catch (error) {
    Logger.log('✗ Error en configuración: ' + error.toString());
  }
}