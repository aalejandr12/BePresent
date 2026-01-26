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
  USUARIOS: 'Usuarios',
  SUDO: 'Sudo'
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
 * Función que el frontend HTML puede llamar directamente con google.script.run.
 * Implementa patrón Event Sourcing: primero registra evento, luego procesa.
 * 
 * @param {Object} data - Objeto con {email, accion, timestamp, horaFormateada}
 * @returns {Object} Objeto con {success, message, debugLogs, marcacionRow}
 * 
 * Flujo:
 * 1. Validar datos recibidos
 * 2. Crear evento en Log (PENDIENTE)
 * 3. Procesar marcación (Marcacion + Usuarios)
 * 4. Actualizar evento en Log (COMPLETADO o ERROR)
 * 5. Retornar respuesta al frontend
 */
function procesarMarcacion(data) {
  try {
    // Validar campos requeridos
    if (!data.email || !data.accion || !data.timestamp || !data.horaFormateada) {
      return {
        success: false,
        message: 'Datos incompletos en la petición',
        debugLogs: ['ERROR: Datos incompletos']
      };
    }
    
    // Obtener spreadsheet
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // PASO 1: Crear evento en Log (Event Sourcing)
    const logId = createLogEvent(ss, data);
    
    if (logId === null) {
      // Usuario no registrado, email ya enviado en createLogEvent
      return {
        success: false,
        message: 'Usuario no registrado en el sistema',
        debugLogs: ['ERROR: Usuario ' + data.email + ' no encontrado en hoja Usuarios']
      };
    }
    
    Logger.log('📝 Evento creado en Log con ID: ' + logId);
    
    // PASO 2: Procesar marcación (Compensating Transaction)
    const result = procesaMarcacionInternal(ss, data, logId);
    
    Logger.log('🔄 Marcación procesada - Success: ' + result.success);
    
    // PASO 3: Actualizar evento en Log con resultado
    try {
      updateLogEvent(ss, logId, result);
      Logger.log('✅ Evento actualizado en Log - ID: ' + logId);
    } catch (updateError) {
      Logger.log('⚠️ ERROR al actualizar Log (ID: ' + logId + '): ' + updateError.toString());
      // Agregar a debugLogs pero no fallar la marcación
      if (result.debugLogs) {
        result.debugLogs.push('⚠️ ADVERTENCIA: Error al actualizar estado en Log: ' + updateError.toString());
      }
    }
    
    // PASO 4: Enviar logs por email para diagnóstico
    enviarLogsPorEmail(data, result, logId);
    
    // PASO 5: Retornar respuesta (incluye debugLogs)
    return result;
    
  } catch (error) {
    Logger.log('Error en procesarMarcacion: ' + error.toString());
    return {
      success: false,
      message: 'Error interno del servidor: ' + error.toString(),
      debugLogs: ['ERROR CRÍTICO: ' + error.toString()]
    };
  }
}

/**
 * Función principal que recibe peticiones POST del frontend externo (Web App).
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
    
    // Usar la misma lógica que procesarMarcacion
    const result = procesarMarcacion(data);
    
    // Retornar como JSON (para Web App externo)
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
  try {
    const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
    const data = logSheet.getDataRange().getValues();
    
    let encontrado = false;
    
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
        
        encontrado = true;
        Logger.log('✅ Evento actualizado - ID: ' + logId + ', Estado: ' + (result.success ? 'COMPLETADO' : 'ERROR'));
        break;
      }
    }
    
    // Alerta si no se encontró el evento (problema crítico)
    if (!encontrado) {
      Logger.log('⚠️ ADVERTENCIA: No se encontró evento con ID: ' + logId + ' para actualizar');
      // Intentar buscar en las últimas 10 filas (por si hay delay en append)
      const lastRow = logSheet.getLastRow();
      const startRow = Math.max(2, lastRow - 9); // Últimas 10 filas
      const recentData = logSheet.getRange(startRow, 1, lastRow - startRow + 1, 11).getValues();
      
      for (let i = 0; i < recentData.length; i++) {
        if (recentData[i][0] === logId) {
          const rowIndex = startRow + i;
          logSheet.getRange(rowIndex, 7).setValue(result.success ? 'COMPLETADO' : 'ERROR');
          logSheet.getRange(rowIndex, 9).setValue(new Date());
          if (!result.success && result.error) {
            logSheet.getRange(rowIndex, 10).setValue(result.error);
          }
          if (result.success && result.marcacionRow) {
            logSheet.getRange(rowIndex, 11).setValue(result.marcacionRow);
          }
          Logger.log('✅ Evento encontrado en segunda búsqueda y actualizado - ID: ' + logId);
          encontrado = true;
          break;
        }
      }
      
      // Si aún no se encontró, es un error crítico
      if (!encontrado) {
        Logger.log('❌ ERROR CRÍTICO: Evento ID ' + logId + ' no existe en Log');
      }
    }
    
  } catch (error) {
    Logger.log('❌ ERROR en updateLogEvent: ' + error.toString());
    // No lanzar error para no interrumpir flujo (la marcación ya se guardó)
  }
}

// ================================================================
// PROCESAMIENTO DE MARCACIÓN - COMPENSATING TRANSACTION
// ================================================================

/**
 * Obtiene una frase aleatoria de la hoja "Frase" según la condición.
 * Usado para mensajes personalizados en el frontend.
 * 
 * @param {string} condicion - "Inicio", "Break" o "Fin"
 * @returns {string} - Frase aleatoria o null si no hay frases
 */
function obtenerFraseAleatoria(condicion) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const fraseSheet = ss.getSheetByName('Frase');
    
    if (!fraseSheet) {
      Logger.log('[FRASE] Hoja "Frase" no encontrada');
      return null;
    }
    
    const data = fraseSheet.getDataRange().getValues();
    const frasesFiltradas = [];
    
    // Filtrar frases por condición (ignorar fila de encabezado)
    for (let i = 1; i < data.length; i++) {
      const condicionFila = data[i][0]; // Columna A
      const frase = data[i][1];         // Columna B
      
      if (condicionFila === condicion && frase) {
        frasesFiltradas.push(frase);
      }
    }
    
    if (frasesFiltradas.length === 0) {
      Logger.log(`[FRASE] No se encontraron frases para condición: ${condicion}`);
      return null;
    }
    
    // Seleccionar frase aleatoria
    const indiceAleatorio = Math.floor(Math.random() * frasesFiltradas.length);
    const fraseSeleccionada = frasesFiltradas[indiceAleatorio];
    
    Logger.log(`[FRASE] Condición: ${condicion} | Frases disponibles: ${frasesFiltradas.length} | Seleccionada: "${fraseSeleccionada}"`);
    return fraseSeleccionada;
    
  } catch (error) {
    Logger.log('[FRASE ERROR] ' + error.toString());
    return null;
  }
}

/**
 * Procesa la marcación en hojas Marcacion y Usuarios (función interna).
 * Esta es la transacción compensable: si falla, queda registrada en Log para reintento.
 * 
 * @param {Spreadsheet} ss - Objeto Spreadsheet
 * @param {Object} data - Datos de la marcación
 * @param {number} logId - ID del evento en Log
 * @returns {Object} Resultado con {success, message, marcacionRow, error}
 */
function procesaMarcacionInternal(ss, data, logId) {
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
    const writeMarcacionResult = writeMarcacion(marcacionSheet, data, usuario, usuariosSheet);
    
    // TRANSACCIÓN 2: Actualizar estado en Usuarios
    // Pasar ss y timestamp para validar que no haya eventos más recientes
    updateUserStatus(usuariosSheet, data.email, data.accion, ss, data.timestamp);
    
    // TRANSACCIÓN 3: Obtener frase personalizada según acción
    // Mapear acción a condición de frase
    const mapaCondiciones = {
      'Entrada': 'Inicio',
      'Salida a Comer': 'Break',
      'Salida': 'Fin'
      // 'Regreso de Comer' no tiene frase personalizada
    };
    
    // Obtener frase personalizada si corresponde
    let mensajePersonalizado = null;
    if (mapaCondiciones[data.accion]) {
      mensajePersonalizado = obtenerFraseAleatoria(mapaCondiciones[data.accion]);
    }
    
    return {
      success: true,
      message: 'Marcación registrada correctamente',
      mensajePersonalizado: mensajePersonalizado, // ← Mensaje personalizado para el frontend
      marcacionRow: writeMarcacionResult.row,
      debugLogs: writeMarcacionResult.logs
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
 * @param {Sheet} usuariosSheet - Hoja Usuarios (para obtener ubicación guardada)
 * @returns {number} Número de fila afectada
 * 
 * Columnas Marcacion:
 * A: Código | B: Nombre | C: Lugar | D: Entrada | E: Salida a Comer
 * F: Regreso | G: Salida | H: Correo
 */
function writeMarcacion(sheet, data, usuario, usuariosSheet) {
  const allData = sheet.getDataRange().getValues();
  const today = extraerFecha(data.horaFormateada); // Solo fecha sin hora
  
  // Obtener ubicación guardada del usuario
  let ubicacionUsuario = CONFIG.DEFAULT_LOCATION;
  if (usuariosSheet) {
    const usuariosData = usuariosSheet.getDataRange().getValues();
    for (let i = 1; i < usuariosData.length; i++) {
      if (usuariosData[i][4] === data.email) { // Columna E (0-indexed = 4)
        const ubicacion = usuariosData[i][3]; // Columna D (0-indexed = 3)
        if (ubicacion) {
          ubicacionUsuario = ubicacion;
        }
        break;
      }
    }
  }
  
  // Array para logs de diagnóstico
  const debugLogs = [];
  
  debugLogs.push('=== BÚSQUEDA DE FILA ===');
  debugLogs.push('Fecha de hoy extraída: "' + today + '"');
  debugLogs.push('Email a buscar: "' + data.email + '"');
  debugLogs.push('Ubicación usuario: "' + ubicacionUsuario + '"');
  debugLogs.push('Total de filas: ' + allData.length);
  
  Logger.log('=== BÚSQUEDA DE FILA ===');
  Logger.log('Fecha de hoy extraída: "' + today + '"');
  Logger.log('Email a buscar: "' + data.email + '"');
  Logger.log('Total de filas: ' + allData.length);
  
  // Buscar fila del día: correo (H) + fecha en cualquier columna de hora
  let targetRow = null;
  
  for (let i = 1; i < allData.length; i++) {
    const rowEmail = allData[i][7]; // Columna H
    
    debugLogs.push('--- Fila ' + (i + 1) + ' ---');
    debugLogs.push('  Email fila: "' + rowEmail + '"');
    debugLogs.push('  Email match: ' + (rowEmail === data.email));
    
    Logger.log('--- Fila ' + (i + 1) + ' ---');
    Logger.log('  Email fila: "' + rowEmail + '"');
    Logger.log('  Email match: ' + (rowEmail === data.email));
    
    if (rowEmail === data.email) {
      debugLogs.push('  ✓ Email coincide!');
      Logger.log('  ✓ Email coincide!');
      
      // Buscar fecha en cualquier columna (D, E, F o G)
      const rowEntrada = allData[i][3]; // Columna D
      const rowSalidaComer = allData[i][4]; // Columna E
      const rowRegresoComer = allData[i][5]; // Columna F
      const rowSalida = allData[i][6]; // Columna G
      
      // Usar la primera columna con valor
      const dateValue = rowEntrada || rowSalidaComer || rowRegresoComer || rowSalida;
      
      if (dateValue) {
        debugLogs.push('  Valor fecha encontrado: ' + dateValue + ' (tipo: ' + typeof dateValue + ')');
        Logger.log('  Valor fecha encontrado: ' + dateValue + ' (tipo: ' + typeof dateValue + ')');
        const rowDate = extraerFecha(dateValue);
        debugLogs.push('  Fecha extraída: "' + rowDate + '"');
        debugLogs.push('  Fecha match: ' + (rowDate === today));
        Logger.log('  Fecha extraída: "' + rowDate + '"');
        Logger.log('  Fecha match: ' + (rowDate === today));
        
        if (rowDate === today) {
          targetRow = i + 1; // +1 porque arrays son 0-indexed
          debugLogs.push('  ✓✓ FILA ENCONTRADA: ' + targetRow);
          Logger.log('  ✓✓ FILA ENCONTRADA: ' + targetRow);
          break;
        } else {
          debugLogs.push('  ✗ Fecha NO coincide (esperado: "' + today + '", obtenido: "' + rowDate + '")');
          Logger.log('  ✗ Fecha NO coincide (esperado: "' + today + '", obtenido: "' + rowDate + '")');
        }
      } else {
        debugLogs.push('  ⚠ No hay valores de fecha en ninguna columna');
        Logger.log('  ⚠ No hay valores de fecha en ninguna columna');
      }
    }
  }
  
  // Determinar columna según acción
  const targetColumn = ACTION_TO_COLUMN[data.accion];
  
  if (!targetColumn) {
    throw new Error('Acción no válida: ' + data.accion);
  }
  
  debugLogs.push('Columna objetivo: ' + targetColumn + ' (' + data.accion + ')');
  Logger.log('Columna objetivo: ' + targetColumn + ' (' + data.accion + ')');
  
  if (targetRow) {
    // Actualizar fila existente
    debugLogs.push('>>> ACTUALIZANDO fila ' + targetRow + ', columna ' + targetColumn);
    Logger.log('>>> ACTUALIZANDO fila ' + targetRow + ', columna ' + targetColumn);
    sheet.getRange(targetRow, targetColumn).setValue(data.horaFormateada);
    debugLogs.push('Marcación actualizada - Fila: ' + targetRow + ', Columna: ' + targetColumn);
    Logger.log('Marcación actualizada - Fila: ' + targetRow + ', Columna: ' + targetColumn);
    
  } else {
    // Crear nueva fila para hoy
    debugLogs.push('>>> CREANDO NUEVA FILA');
    Logger.log('>>> CREANDO NUEVA FILA');
    const newRow = [
      usuario.codigo,           // A: Código
      usuario.nombre,           // B: Nombre
      ubicacionUsuario,         // C: Lugar (ubicación guardada del usuario)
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
    debugLogs.push('Nueva fila de marcación creada - Fila: ' + targetRow);
    Logger.log('Nueva fila de marcación creada - Fila: ' + targetRow);
  }
  
  return { row: targetRow, logs: debugLogs };
}

/**
 * Actualiza el estado del usuario en hoja Usuarios.
 * IMPORTANTE: Solo actualiza si el timestamp es más reciente que eventos anteriores
 * para evitar que reintentos sobreescriban estados más actuales.
 * 
 * @param {Sheet} sheet - Hoja Usuarios
 * @param {String} email - Correo del usuario
 * @param {String} accion - Acción realizada (Entrada, Salida, etc.)
 * @param {Spreadsheet} ss - Objeto Spreadsheet (para validar timestamps)
 * @param {Date} timestamp - Timestamp del evento actual
 * 
 * Columnas Usuarios:
 * A: Código | B: Nombre | C: Estado | D: Ubicación | E: Correo
 */
function updateUserStatus(sheet, email, accion, ss, timestamp) {
  try {
    // VALIDACIÓN CRÍTICA: Verificar que no haya eventos más recientes COMPLETADOS
    const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
    const logData = logSheet.getDataRange().getValues();
    
    // Buscar eventos más recientes del mismo usuario que estén COMPLETADOS
    let hayEventoMasReciente = false;
    
    for (let i = 1; i < logData.length; i++) {
      const rowEmail = logData[i][2];        // Columna C: Email
      const rowTimestamp = logData[i][1];    // Columna B: Timestamp
      const rowEstado = logData[i][6];       // Columna G: Estado
      
      if (rowEmail === email && rowEstado === 'COMPLETADO') {
        // Comparar timestamps
        const eventTime = new Date(rowTimestamp);
        const currentTime = new Date(timestamp);
        
        if (eventTime > currentTime) {
          hayEventoMasReciente = true;
          Logger.log('⚠️ SKIP updateUserStatus - Hay evento más reciente para ' + email + 
                    ' (Actual: ' + currentTime.toISOString() + ', Más reciente: ' + eventTime.toISOString() + ')');
          break;
        }
      }
    }
    
    // Si hay evento más reciente, NO actualizar estado (evita sobreescribir)
    if (hayEventoMasReciente) {
      Logger.log('⏭️ Estado de usuario NO actualizado (hay eventos más recientes) - Email: ' + email);
      return;
    }
    
    // Buscar usuario por correo (columna E)
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][4] === email) { // Columna E (0-indexed = 4)
        const rowIndex = i + 1;
        
        // Actualizar estado (columna C)
        const newState = ACTION_TO_STATE[accion];
        sheet.getRange(rowIndex, 3).setValue(newState);
        
        // Actualizar ubicación: leer de la celda actual (no sobrescribir)
        // Si ya tiene ubicación, mantenerla; si no, usar default
        const ubicacionActual = data[i][3]; // Columna D (0-indexed = 3)
        const ubicacionFinal = ubicacionActual || CONFIG.DEFAULT_LOCATION;
        sheet.getRange(rowIndex, 4).setValue(ubicacionFinal);
        
        Logger.log('✅ Estado de usuario actualizado - Email: ' + email + ', Nuevo estado: ' + newState + 
                  ', Ubicación: ' + ubicacionFinal + ' (Timestamp: ' + new Date(timestamp).toISOString() + ')');
        break;
      }
    }
  } catch (error) {
    Logger.log('❌ ERROR en updateUserStatus: ' + error.toString());
    // No lanzar error para no romper flujo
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
 * Guarda la ubicación del usuario en la hoja Usuarios.
 * Se ejecuta cuando el usuario selecciona "Oficina Central" o "Home Office" al iniciar sesión.
 * 
 * @param {String} email - Correo del usuario
 * @param {String} ubicacion - "Oficina Central" o "Home Office"
 * @returns {Object} {success, message}
 * 
 * Columnas Usuarios:
 * A: Código | B: Nombre | C: Estado | D: Ubicación | E: Correo
 */
function guardarUbicacionUsuario(email, ubicacion) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const usuariosSheet = ss.getSheetByName(SHEET_NAMES.USUARIOS);
    
    if (!usuariosSheet) {
      return { success: false, message: 'Hoja Usuarios no encontrada' };
    }
    
    // Validar ubicación
    const ubicacionesValidas = ['Oficina Central', 'Home Office'];
    if (!ubicacionesValidas.includes(ubicacion)) {
      Logger.log('⚠️ Ubicación no válida: ' + ubicacion);
      return { success: false, message: 'Ubicación no válida' };
    }
    
    const data = usuariosSheet.getDataRange().getValues();
    
    // Buscar usuario por correo (columna E, 0-indexed = 4)
    for (let i = 1; i < data.length; i++) {
      if (data[i][4] === email) {
        const rowIndex = i + 1;
        
        // Actualizar ubicación (columna D, 1-indexed = 4)
        usuariosSheet.getRange(rowIndex, 4).setValue(ubicacion);
        
        Logger.log('✅ Ubicación guardada - Email: ' + email + ', Ubicación: ' + ubicacion);
        return { 
          success: true, 
          message: 'Ubicación guardada: ' + ubicacion 
        };
      }
    }
    
    // Usuario no encontrado
    Logger.log('❌ Usuario no encontrado para guardar ubicación: ' + email);
    return { success: false, message: 'Usuario no encontrado' };
    
  } catch (error) {
    Logger.log('❌ ERROR en guardarUbicacionUsuario: ' + error.toString());
    return { success: false, message: 'Error al guardar ubicación: ' + error.toString() };
  }
}

/**
 * TEMPORAL HR: Marca entrada automáticamente cuando usuario selecciona "Oficina Central".
 * Esta función simula el flujo normal de marcación pero ejecutado automáticamente.
 * 
 * @param {String} email - Correo del usuario
 * @param {String} ubicacion - "Oficina Central" (debe coincidir exactamente)
 * @returns {Object} {success, message, debugLogs}
 * 
 * Flujo:
 * 1. Validar que ubicación sea "Oficina Central"
 * 2. Construir objeto data como lo hace el frontend
 * 3. Llamar a procesarMarcacion() con acción "Entrada"
 * 4. Retornar resultado
 */
function marcarEntradaAutomatica(email, ubicacion) {
  try {
    // VALIDACIÓN: Solo para Oficina Central
    if (ubicacion !== 'Oficina Central') {
      Logger.log('⚠️ marcarEntradaAutomatica solo funciona con "Oficina Central", recibido: ' + ubicacion);
      return {
        success: false,
        message: 'Esta función solo es para Oficina Central',
        debugLogs: ['ERROR: Ubicación inválida para marcación automática: ' + ubicacion]
      };
    }
    
    // Generar timestamp actual
    const ahora = new Date();
    const dia = String(ahora.getDate()).padStart(2, '0');
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const anio = ahora.getFullYear();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');
    const horaFormateada = dia + '/' + mes + '/' + anio + ' ' + horas + ':' + minutos + ':' + segundos;
    
    // Construir objeto data (mismo formato que frontend)
    const data = {
      email: email,
      accion: 'Entrada',
      timestamp: ahora.toISOString(),
      horaFormateada: horaFormateada
    };
    
    Logger.log('📝 TEMPORAL HR: Marcación automática de Entrada para ' + email);
    Logger.log('   Ubicación: ' + ubicacion);
    Logger.log('   Hora: ' + horaFormateada);
    
    // Ejecutar flujo normal de marcación
    const resultado = procesarMarcacion(data);
    
    if (resultado.success) {
      Logger.log('✅ TEMPORAL HR: Entrada marcada automáticamente para ' + email);
    } else {
      Logger.log('❌ TEMPORAL HR: Error al marcar entrada automática: ' + resultado.message);
    }
    
    return resultado;
    
  } catch (error) {
    Logger.log('❌ ERROR en marcarEntradaAutomatica: ' + error.toString());
    return {
      success: false,
      message: 'Error al marcar entrada automática: ' + error.toString(),
      debugLogs: ['ERROR CRÍTICO en marcarEntradaAutomatica: ' + error.toString()]
    };
  }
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
      
      const result = procesaMarcacionInternal(ss, dataToRetry, row[0]);
      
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

/**
 * Envía logs de diagnóstico por email después de cada marcación.
 * Útil para diagnosticar problemas cuando los logs no son visibles.
 * 
 * Mejoras v1.1:
 * - Resumen ejecutivo con tiempo de procesamiento
 * - Timeline visual de marcaciones del día
 * - Información completa del usuario (nombre, rol, ubicación)
 * - Estado antes/después de la marcación
 * - Análisis de integridad (detecta marcaciones faltantes)
 * - Métricas calculadas (horas trabajadas, tiempo en break)
 * 
 * @param {Object} data - Datos de la marcación
 * @param {Object} result - Resultado del procesamiento
 * @param {number} logId - ID del evento en Log
 */
function enviarLogsPorEmail(data, result, logId) {
  try {
    const tiempoInicio = new Date().getTime();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // Obtener información completa del usuario
    const usuarioInfo = obtenerInfoUsuario(ss, data.email);
    
    // Obtener todas las marcaciones del día para contexto
    const marcacionesHoy = obtenerMarcacionesDelDia(ss, data.email);
    
    // Calcular métricas
    const metricas = calcularMetricasDia(marcacionesHoy);
    
    // Determinar estado del sistema
    const estadoIcon = result.success ? '✅' : '❌';
    const estadoTexto = result.success ? 'EXITOSA' : 'FALLIDA';
    
    const subject = `${estadoIcon} BePresent - ${data.accion} [${estadoTexto}]`;
    
    let body = `
╔════════════════════════════════════════════════════════════════╗
║           REPORTE DE MARCACIÓN - BePresent v1.0.0              ║
╚════════════════════════════════════════════════════════════════╝

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  📊 RESUMEN EJECUTIVO                                        ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

Estado:            ${estadoIcon} ${estadoTexto}
Acción:            ${data.accion}
Usuario:           ${usuarioInfo.nombre} (${usuarioInfo.rol})
Email:             ${data.email}
Ubicación:         ${usuarioInfo.ubicacion}
Fecha/Hora:        ${data.horaFormateada}
ID Evento Log:     #${logId}
Fila Marcacion:    ${result.marcacionRow || 'N/A'}
${result.error ? '⚠️ Error: ' + result.error : ''}

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  📅 TIMELINE DE MARCACIONES DEL DÍA                          ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

${generarTimelineVisual(marcacionesHoy)}

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  📈 MÉTRICAS CALCULADAS                                      ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

⏰ Hora de entrada:        ${metricas.horaEntrada || 'N/A'}
🍽️  Tiempo en almuerzo:     ${metricas.tiempoAlmuerzo || 'N/A'}
💼 Horas trabajadas (est.): ${metricas.horasTrabajadas || 'N/A'}
📍 Estado actual:           ${metricas.estadoActual || 'Pendiente entrada'}
✓  Jornada completa:        ${metricas.jornadaCompleta ? 'Sí ✓' : 'No ✗'}

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  🔍 ANÁLISIS DE INTEGRIDAD                                   ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

${generarAnalisisIntegridad(marcacionesHoy)}

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  🔧 LOGS TÉCNICOS DE DIAGNÓSTICO                             ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

📋 Datos recibidos del frontend:
   • Email: ${data.email}
   • Acción: ${data.accion}
   • Timestamp ISO: ${data.timestamp}
   • Hora formateada: ${data.horaFormateada}

💾 Operaciones en base de datos:
`;
    
    if (result.debugLogs && result.debugLogs.length > 0) {
      result.debugLogs.forEach(function(log) {
        body += '   ' + log + '\n';
      });
    } else {
      body += '   ⚠️ No hay debugLogs disponibles\n';
    }
    
    const tiempoFin = new Date().getTime();
    const tiempoProcesamiento = tiempoFin - tiempoInicio;
    
    body += `
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  ⚡ RENDIMIENTO                                               ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

Tiempo de procesamiento: ${tiempoProcesamiento}ms
Generación de reporte:   ${new Date().toLocaleString('es-ES', { timeZone: 'America/Guatemala' })}

────────────────────────────────────────────────────────────────
BePresent v1.0.0 - Sistema de Control de Asistencia
Reporte automático generado por el sistema
────────────────────────────────────────────────────────────────
`;
    
    MailApp.sendEmail(ADMIN_EMAIL, subject, body);
    Logger.log('✉️ Email de diagnóstico enviado a ' + ADMIN_EMAIL + ' (Procesamiento: ' + tiempoProcesamiento + 'ms)');
    
  } catch (error) {
    Logger.log('❌ Error al enviar email de diagnóstico: ' + error.toString());
    // Enviar email de fallback con error
    try {
      MailApp.sendEmail(ADMIN_EMAIL, 
        '⚠️ BePresent - Error al generar reporte',
        'Error al generar reporte de diagnóstico:\n\n' + error.toString() + '\n\nDatos originales:\n' + JSON.stringify(data, null, 2)
      );
    } catch (e) {
      Logger.log('❌ Error crítico al enviar email de fallback: ' + e.toString());
    }
  }
}

/**
 * Obtiene información completa del usuario desde la hoja Usuarios.
 * 
 * @param {Spreadsheet} ss - Spreadsheet activo
 * @param {string} email - Email del usuario
 * @returns {Object} Información del usuario {nombre, rol, ubicacion, estado}
 */
function obtenerInfoUsuario(ss, email) {
  try {
    const usuariosSheet = ss.getSheetByName(SHEET_NAMES.USUARIOS);
    const data = usuariosSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0].toLowerCase() === email.toLowerCase()) {
        return {
          nombre: data[i][1] || 'N/A',
          rol: data[i][2] || 'N/A',
          ubicacion: data[i][3] || 'Home Office',
          estado: data[i][4] || 'Offline'
        };
      }
    }
  } catch (error) {
    Logger.log('⚠️ Error al obtener info del usuario: ' + error.toString());
  }
  
  return {
    nombre: 'Desconocido',
    rol: 'N/A',
    ubicacion: 'N/A',
    estado: 'N/A'
  };
}

/**
 * Obtiene todas las marcaciones del día actual para un usuario.
 * 
 * @param {Spreadsheet} ss - Spreadsheet activo
 * @param {string} email - Email del usuario
 * @returns {Object} Objeto con las marcaciones {entrada, salidaComer, regresoComer, salida}
 */
function obtenerMarcacionesDelDia(ss, email) {
  try {
    const marcacionSheet = ss.getSheetByName(SHEET_NAMES.MARCACION);
    const data = marcacionSheet.getDataRange().getValues();
    const hoy = extraerFecha(new Date());
    
    for (let i = 1; i < data.length; i++) {
      const emailFila = data[i][1];
      const fechaFila = extraerFecha(data[i][2]);
      
      if (emailFila.toLowerCase() === email.toLowerCase() && fechaFila === hoy) {
        return {
          entrada: data[i][3] || null,
          salidaComer: data[i][4] || null,
          regresoComer: data[i][5] || null,
          salida: data[i][6] || null
        };
      }
    }
  } catch (error) {
    Logger.log('⚠️ Error al obtener marcaciones del día: ' + error.toString());
  }
  
  return {
    entrada: null,
    salidaComer: null,
    regresoComer: null,
    salida: null
  };
}

/**
 * Genera un timeline visual de las marcaciones del día.
 * 
 * @param {Object} marcaciones - Objeto con las marcaciones del día
 * @returns {string} Timeline formateado con emojis
 */
function generarTimelineVisual(marcaciones) {
  let timeline = '';
  
  if (marcaciones.entrada) {
    timeline += `🟢 08:00 AM  │  ✓ Entrada registrada: ${extraerHora(marcaciones.entrada)}\n`;
  } else {
    timeline += `⚪ 08:00 AM  │  ✗ Entrada: Pendiente\n`;
  }
  
  if (marcaciones.salidaComer) {
    timeline += `🔵 12:00 PM  │  ✓ Salida a comer: ${extraerHora(marcaciones.salidaComer)}\n`;
  } else {
    timeline += `⚪ 12:00 PM  │  ✗ Salida a comer: ${marcaciones.entrada ? 'Pendiente' : 'N/A'}\n`;
  }
  
  if (marcaciones.regresoComer) {
    timeline += `🟢 01:00 PM  │  ✓ Regreso de comer: ${extraerHora(marcaciones.regresoComer)}\n`;
  } else {
    timeline += `⚪ 01:00 PM  │  ✗ Regreso de comer: ${marcaciones.salidaComer ? 'Pendiente' : 'N/A'}\n`;
  }
  
  if (marcaciones.salida) {
    timeline += `🔴 05:00 PM  │  ✓ Salida: ${extraerHora(marcaciones.salida)}\n`;
  } else {
    timeline += `⚪ 05:00 PM  │  ✗ Salida: ${marcaciones.regresoComer ? 'Pendiente' : 'N/A'}\n`;
  }
  
  return timeline || '⚪ Sin marcaciones registradas hoy';
}

/**
 * Calcula métricas del día basándose en las marcaciones.
 * 
 * @param {Object} marcaciones - Objeto con las marcaciones del día
 * @returns {Object} Métricas calculadas
 */
function calcularMetricasDia(marcaciones) {
  const metricas = {
    horaEntrada: null,
    tiempoAlmuerzo: null,
    horasTrabajadas: null,
    estadoActual: null,
    jornadaCompleta: false
  };
  
  try {
    if (marcaciones.entrada) {
      metricas.horaEntrada = extraerHora(marcaciones.entrada);
      
      // Calcular tiempo de almuerzo
      if (marcaciones.salidaComer && marcaciones.regresoComer) {
        const salidaDate = new Date(marcaciones.salidaComer);
        const regresoDate = new Date(marcaciones.regresoComer);
        const diffMs = regresoDate - salidaDate;
        const diffMins = Math.round(diffMs / 60000);
        metricas.tiempoAlmuerzo = diffMins + ' minutos';
      }
      
      // Calcular horas trabajadas (estimado)
      if (marcaciones.salida) {
        const entradaDate = new Date(marcaciones.entrada);
        const salidaDate = new Date(marcaciones.salida);
        let diffMs = salidaDate - entradaDate;
        
        // Restar tiempo de almuerzo si aplica
        if (marcaciones.salidaComer && marcaciones.regresoComer) {
          const almuerzoMs = new Date(marcaciones.regresoComer) - new Date(marcaciones.salidaComer);
          diffMs -= almuerzoMs;
        }
        
        const horas = Math.floor(diffMs / 3600000);
        const minutos = Math.floor((diffMs % 3600000) / 60000);
        metricas.horasTrabajadas = horas + 'h ' + minutos + 'min';
        metricas.jornadaCompleta = true;
      } else if (marcaciones.regresoComer) {
        metricas.horasTrabajadas = 'En progreso...';
      }
      
      // Determinar estado actual
      if (marcaciones.salida) {
        metricas.estadoActual = 'Offline (Jornada finalizada)';
      } else if (marcaciones.regresoComer) {
        metricas.estadoActual = 'Online (Trabajando)';
      } else if (marcaciones.salidaComer) {
        metricas.estadoActual = 'Break (En almuerzo)';
      } else {
        metricas.estadoActual = 'Online (Trabajando)';
      }
    }
  } catch (error) {
    Logger.log('⚠️ Error al calcular métricas: ' + error.toString());
  }
  
  return metricas;
}

/**
 * Genera análisis de integridad de las marcaciones.
 * Detecta marcaciones faltantes o fuera de secuencia.
 * 
 * @param {Object} marcaciones - Objeto con las marcaciones del día
 * @returns {string} Análisis formateado
 */
function generarAnalisisIntegridad(marcaciones) {
  let analisis = '';
  const issues = [];
  
  // Verificar secuencia completa
  if (!marcaciones.entrada) {
    issues.push('⚠️ Falta marcación de Entrada');
  } else {
    if (!marcaciones.salidaComer) {
      issues.push('⚠️ Falta marcación de Salida a Comer');
    } else if (!marcaciones.regresoComer) {
      issues.push('⚠️ Falta marcación de Regreso de Comer');
    } else if (!marcaciones.salida) {
      issues.push('⚠️ Falta marcación de Salida');
    }
  }
  
  // Verificar orden cronológico
  if (marcaciones.entrada && marcaciones.salidaComer) {
    if (new Date(marcaciones.salidaComer) < new Date(marcaciones.entrada)) {
      issues.push('❌ ERROR: Salida a Comer es anterior a Entrada');
    }
  }
  
  if (marcaciones.salidaComer && marcaciones.regresoComer) {
    if (new Date(marcaciones.regresoComer) < new Date(marcaciones.salidaComer)) {
      issues.push('❌ ERROR: Regreso de Comer es anterior a Salida a Comer');
    }
  }
  
  if (marcaciones.regresoComer && marcaciones.salida) {
    if (new Date(marcaciones.salida) < new Date(marcaciones.regresoComer)) {
      issues.push('❌ ERROR: Salida es anterior a Regreso de Comer');
    }
  }
  
  if (issues.length > 0) {
    analisis = issues.join('\n');
  } else {
    if (marcaciones.salida) {
      analisis = '✅ Jornada completa y sin inconsistencias';
    } else {
      analisis = '✓ Sin inconsistencias detectadas (jornada en progreso)';
    }
  }
  
  return analisis;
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

/**
 * Función de prueba para simular una marcación y ver logs de diagnóstico.
 * 
 * INSTRUCCIONES:
 * 1. Abre el editor de Apps Script
 * 2. Selecciona esta función en el dropdown
 * 3. Haz clic en "Ejecutar"
 * 4. Ve a Ver > Registros (o Ctrl+Enter) para ver los logs
 * 
 * PERSONALIZACIÓN:
 * - Cambia el email por el tuyo (debe existir en hoja Usuarios)
 * - Cambia la acción: 'Entrada', 'Salida a Comer', 'Regreso de Comer', 'Salida'
 */
function testMarcacion() {
  Logger.log('');
  Logger.log('========================================');
  Logger.log('INICIANDO TEST DE MARCACIÓN');
  Logger.log('========================================');
  Logger.log('');
  
  // ===== DATOS DE PRUEBA (CAMBIAR SEGÚN NECESITES) =====
  const dataPrueba = {
    email: 'caramirez@aeropost.com',  // Tu email (debe existir en Usuarios)
    accion: 'Salida a Comer',          // Acción a simular
    timestamp: new Date().toISOString(),
    horaFormateada: '14/01/2026 19:15:30'  // Formato: dd/mm/yyyy HH:MM:SS
  };
  
  Logger.log('📋 DATOS DE PRUEBA:');
  Logger.log('  Email: ' + dataPrueba.email);
  Logger.log('  Acción: ' + dataPrueba.accion);
  Logger.log('  Hora: ' + dataPrueba.horaFormateada);
  Logger.log('');
  
  try {
    // Llamar a la función principal
    Logger.log('🚀 Llamando a procesarMarcacion()...');
    Logger.log('');
    
    const resultado = procesarMarcacion(dataPrueba);
    
    Logger.log('');
    Logger.log('========================================');
    Logger.log('RESULTADO DE LA MARCACIÓN');
    Logger.log('========================================');
    Logger.log('');
    Logger.log('✅ Success: ' + resultado.success);
    Logger.log('📝 Message: ' + resultado.message);
    
    if (resultado.marcacionRow) {
      Logger.log('📍 Fila afectada: ' + resultado.marcacionRow);
    }
    
    if (resultado.error) {
      Logger.log('❌ Error: ' + resultado.error);
    }
    
    Logger.log('');
    Logger.log('========================================');
    Logger.log('LOGS DE DIAGNÓSTICO (debugLogs)');
    Logger.log('========================================');
    Logger.log('');
    
    if (resultado.debugLogs && resultado.debugLogs.length > 0) {
      resultado.debugLogs.forEach(function(log) {
        Logger.log(log);
      });
    } else {
      Logger.log('⚠️ No hay debugLogs en la respuesta');
    }
    
    Logger.log('');
    Logger.log('========================================');
    Logger.log('TEST COMPLETADO');
    Logger.log('========================================');
    
    // Retornar resultado para ver en consola
    return resultado;
    
  } catch (error) {
    Logger.log('');
    Logger.log('========================================');
    Logger.log('❌ ERROR CRÍTICO EN TEST');
    Logger.log('========================================');
    Logger.log('');
    Logger.log(error.toString());
    Logger.log('Stack: ' + error.stack);
    
    throw error;
  }
}

// ================================================================
// FUNCIONES DE LECTURA PARA FRONTEND (CARGAR ESTADO ACTUAL)
// ================================================================

/**
 * Obtiene las marcaciones del usuario para el día actual.
 * Utilizada por el frontend para mostrar horas ya marcadas y habilitar/deshabilitar botones.
 * 
 * @param {String} email - Correo del usuario (ej: caramirez@aeropost.com)
 * @returns {Object|null} Objeto con {entrada, salidaComer, regresoComer, salida} o null
 * 
 * Estructura de la hoja Marcacion:
 * D (índice 3): Hora de Entrada
 * E (índice 4): Hora Inicio de Almuerzo
 * F (índice 5): Hora Retorno de Almuerzo
 * G (índice 6): Hora de Salida
 * H (índice 7): Correo
 */
function obtenerMarcacionesHoy(email) {
  if (!email) return null;
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAMES.MARCACION);
    
    if (!sheet) {
      Logger.log('❌ ERROR: No se encontró la hoja "' + SHEET_NAMES.MARCACION + '"');
      return null;
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length < 2) {
      Logger.log('❌ ERROR: La hoja está vacía (solo encabezados)');
      return null;
    }
    
    // Índices de columnas (0-based)
    const ENTRADA_IDX = 3;      // Columna D
    const SALIDA_COMER_IDX = 4; // Columna E
    const REGRESO_COMER_IDX = 5; // Columna F
    const SALIDA_IDX = 6;       // Columna G
    const CORREO_IDX = 7;       // Columna H
    
    const emailLower = email.toLowerCase().trim();
    
    // Obtener fecha de HOY en formato DD/MM/YYYY para comparar
    const hoy = new Date();
    const diaHoy = String(hoy.getDate()).padStart(2, '0');
    const mesHoy = String(hoy.getMonth() + 1).padStart(2, '0');
    const anioHoy = hoy.getFullYear();
    const fechaHoyStr = diaHoy + '/' + mesHoy + '/' + anioHoy;
    
    Logger.log('📧 Buscando: ' + emailLower);
    Logger.log('📅 Fecha de HOY: ' + fechaHoyStr);
    
    // Iterar filas (comenzar desde fila 1 para saltar encabezados)
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Obtener correo de la fila
      const rowCorreo = row[CORREO_IDX] ? row[CORREO_IDX].toString().toLowerCase().trim() : '';
      
      if (rowCorreo === emailLower) {
        // Validar que sea de HOY
        const entradaRaw = row[ENTRADA_IDX];
        const fechaFila = extraerFecha(entradaRaw);
        
        Logger.log('📆 Fila ' + (i + 1) + ' - Fecha: ' + fechaFila + ' | Email: ' + rowCorreo);
        
        // Solo retornar si la fecha coincide con HOY
        if (fechaFila === fechaHoyStr) {
          Logger.log('✅ COINCIDENCIA COMPLETA en fila ' + (i + 1));
          
          // Extraer valores de las celdas
          const entrada = extraerHora(entradaRaw);
          const salidaComer = extraerHora(row[SALIDA_COMER_IDX]);
          const regresoComer = extraerHora(row[REGRESO_COMER_IDX]);
          const salida = extraerHora(row[SALIDA_IDX]);
          
          // TEMPORAL HR: Obtener ubicación de columna C (índice 2)
          const UBICACION_IDX = 2; // Columna C
          const ubicacion = row[UBICACION_IDX] || CONFIG.DEFAULT_LOCATION;
          
          Logger.log('📊 Datos extraídos:');
          Logger.log('  Entrada: ' + entrada);
          Logger.log('  Salida Comer: ' + salidaComer);
          Logger.log('  Regreso Comer: ' + regresoComer);
          Logger.log('  Salida: ' + salida);
          Logger.log('  Ubicación: ' + ubicacion); // TEMPORAL HR
          
          return {
            entrada: entrada,
            salidaComer: salidaComer,
            regresoComer: regresoComer,
            salida: salida,
            ubicacion: ubicacion, // TEMPORAL HR: Incluir ubicación para lógica condicional en frontend
            requiereUbicacion: false // Ya tiene Entrada
          };
        } else {
          Logger.log('⚠️  Email coincide pero fecha NO coincide (esperado: ' + fechaHoyStr + ', encontrado: ' + fechaFila + ')');
        }
      }
    }
    
    Logger.log('⚠️  No se encontró registro para: ' + emailLower + ' en la fecha ' + fechaHoyStr);
    // No hay registro del día: Mostrar modal de ubicación
    return {
      entrada: null,
      salidaComer: null,
      regresoComer: null,
      salida: null,
      requiereUbicacion: true // Mostrar modal de ubicación
    };
  } catch (error) {
    Logger.log('❌ ERROR en obtenerMarcacionesHoy: ' + error.toString());
    throw new Error('Error al obtener marcaciones: ' + error.message);
  }
}

/**
 * Extrae la fecha de una celda en formato DD/MM/YYYY.
 * Utilizada para comparar fechas y buscar registros del día actual.
 * 
 * Maneja múltiples formatos:
 * - Date object: Convierte a DD/MM/YYYY
 * - String "DD/MM/YYYY HH:MM:SS": Extrae DD/MM/YYYY
 * - String "DD/MM/YYYY": Retorna tal cual
 * - Vacío: Retorna ''
 * 
 * @param {*} val - Valor de la celda
 * @returns {String} Fecha en formato DD/MM/YYYY o string vacío
 */
function extraerFecha(val) {
  if (!val) return '';
  
  try {
    // Si es un Date object
    if (val instanceof Date) {
      const dia = String(val.getDate()).padStart(2, '0');
      const mes = String(val.getMonth() + 1).padStart(2, '0');
      const anio = val.getFullYear();
      return dia + '/' + mes + '/' + anio;
    }
    
    // Si es string
    if (typeof val === 'string') {
      const valTrim = val.trim();
      if (!valTrim) return '';
      
      // Buscar patrón DD/MM/YYYY en el string (con o sin hora)
      const match = valTrim.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (match) {
        const dia = match[1].padStart(2, '0');
        const mes = match[2].padStart(2, '0');
        const anio = match[3];
        return dia + '/' + mes + '/' + anio;
      }
    }
    
    return '';
  } catch (e) {
    Logger.log('⚠️ Error al extraer fecha de: ' + val);
    return '';
  }
}

/**
 * Extrae la hora de una celda en formato HH:MM:SS.
 * Utilizada para mostrar horas en el frontend.
 * 
 * Maneja múltiples formatos:
 * - Date object: Formatea como HH:MM:SS
 * - String "HH:MM:SS": Retorna tal cual
 * - String "DD/MM/YYYY HH:MM:SS": Extrae solo HH:MM:SS
 * - Vacío: Retorna ''
 * 
 * @param {*} val - Valor de la celda
 * @returns {String} Hora formateada o string vacío
 */
function extraerHora(val) {
  if (!val) return '';
  
  try {
    // Si es un Date object
    if (val instanceof Date) {
      return Utilities.formatDate(val, Session.getScriptTimeZone(), 'HH:mm:ss');
    }
    
    // Si es string
    if (typeof val === 'string') {
      const valTrim = val.trim();
      if (!valTrim) return '';
      
      // Buscar patrón HH:MM:SS
      const match = valTrim.match(/(\d{1,2}):(\d{2}):(\d{2})/);
      if (match) {
        return match[1].padStart(2, '0') + ':' + match[2] + ':' + match[3];
      }
      
      // Si no tiene formato de hora, retornar el string tal cual
      return valTrim;
    }
    
    return '';
  } catch (e) {
    Logger.log('⚠️ Error al extraer hora de: ' + val);
    return '';
  }
}

// ================================================================
// FUNCIONES DE MANTENIMIENTO Y CORRECCIÓN
// ================================================================

/**
 * Corrige estados de usuarios en hoja Usuarios basándose en su última acción COMPLETADA en Log.
 * 
 * CUÁNDO USAR:
 * - Después de un bug donde reintentos sobreescribieron estados
 * - Para sincronizar estado de Usuarios con Log
 * - Mantenimiento periódico
 * 
 * CÓMO EJECUTAR:
 * 1. Apps Script Editor → Seleccionar función en dropdown
 * 2. Clic en "Ejecutar"
 * 3. Revisar logs para ver cambios
 * 
 * @returns {Object} Resultado con estadísticas de corrección
 */
function corregirEstadosUsuarios() {
  Logger.log('');
  Logger.log('========================================');
  Logger.log('CORRECCIÓN DE ESTADOS DE USUARIOS');
  Logger.log('========================================');
  Logger.log('');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const logSheet = ss.getSheetByName(SHEET_NAMES.LOG);
    const usuariosSheet = ss.getSheetByName(SHEET_NAMES.USUARIOS);
    
    const logData = logSheet.getDataRange().getValues();
    const usuariosData = usuariosSheet.getDataRange().getValues();
    
    let corregidos = 0;
    let sinCambios = 0;
    
    // Para cada usuario en la hoja Usuarios
    for (let i = 1; i < usuariosData.length; i++) {
      const email = usuariosData[i][4]; // Columna E: Correo
      const estadoActual = usuariosData[i][2]; // Columna C: Estado
      
      if (!email) continue;
      
      // Buscar última acción COMPLETADA de este usuario en Log
      let ultimaAccion = null;
      let ultimoTimestamp = null;
      
      for (let j = 1; j < logData.length; j++) {
        const rowEmail = logData[j][2];        // Columna C: Email
        const rowAccion = logData[j][4];       // Columna E: Acción
        const rowEstado = logData[j][6];       // Columna G: Estado
        const rowTimestamp = logData[j][1];    // Columna B: Timestamp
        
        if (rowEmail === email && rowEstado === 'COMPLETADO') {
          const eventTime = new Date(rowTimestamp);
          
          // Si es el primer evento o es más reciente que el anterior
          if (!ultimoTimestamp || eventTime > ultimoTimestamp) {
            ultimaAccion = rowAccion;
            ultimoTimestamp = eventTime;
          }
        }
      }
      
      // Si encontramos última acción, verificar si el estado es correcto
      if (ultimaAccion) {
        const estadoEsperado = ACTION_TO_STATE[ultimaAccion];
        
        if (estadoEsperado && estadoActual !== estadoEsperado) {
          // CORREGIR ESTADO
          const rowIndex = i + 1;
          usuariosSheet.getRange(rowIndex, 3).setValue(estadoEsperado);
          
          Logger.log('✅ CORREGIDO: ' + email);
          Logger.log('   Última acción: ' + ultimaAccion + ' (' + ultimoTimestamp.toLocaleString('es-ES') + ')');
          Logger.log('   Estado anterior: ' + estadoActual);
          Logger.log('   Estado nuevo: ' + estadoEsperado);
          Logger.log('');
          
          corregidos++;
        } else {
          Logger.log('✓ OK: ' + email + ' - Estado correcto: ' + estadoActual);
          sinCambios++;
        }
      } else {
        Logger.log('⚠️ SKIP: ' + email + ' - No tiene eventos completados en Log');
      }
    }
    
    Logger.log('');
    Logger.log('========================================');
    Logger.log('RESUMEN DE CORRECCIÓN');
    Logger.log('========================================');
    Logger.log('✅ Usuarios corregidos: ' + corregidos);
    Logger.log('✓ Usuarios sin cambios: ' + sinCambios);
    Logger.log('📊 Total revisados: ' + (corregidos + sinCambios));
    Logger.log('');
    Logger.log('========================================');
    Logger.log('CORRECCIÓN COMPLETADA');
    Logger.log('========================================');
    
    return {
      success: true,
      corregidos: corregidos,
      sinCambios: sinCambios,
      total: corregidos + sinCambios
    };
    
  } catch (error) {
    Logger.log('');
    Logger.log('========================================');
    Logger.log('❌ ERROR EN CORRECCIÓN');
    Logger.log('========================================');
    Logger.log(error.toString());
    
    return {
      success: false,
      error: error.toString()
    };
  }
}

// ================================================================
// SISTEMA SUDO - ACCESO ADMINISTRATIVO
// ================================================================

/**
 * Verifica credenciales de administrador contra hoja Sudo
 * 
 * @param {string} username - Usuario ingresado
 * @param {string} password - Contraseña ingresada
 * @returns {Object} {success: boolean, message: string}
 */
function verificarCredencialesSudo(username, password) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sudoSheet = ss.getSheetByName(SHEET_NAMES.SUDO);
    
    if (!sudoSheet) {
      Logger.log('[SUDO] Hoja Sudo no encontrada');
      return { success: false, message: 'Hoja Sudo no configurada' };
    }
    
    const data = sudoSheet.getDataRange().getValues();
    
    // Buscar usuario (columna A) y contraseña (columna B)
    for (let i = 1; i < data.length; i++) { // Empezar en 1 para saltar encabezados
      const user = data[i][0]; // Columna A
      const pass = data[i][1]; // Columna B
      
      if (user === username && pass === password) {
        Logger.log(`[SUDO] Acceso concedido para usuario: ${username}`);
        return { success: true, message: 'Acceso concedido' };
      }
    }
    
    Logger.log(`[SUDO] Credenciales incorrectas para: ${username}`);
    return { success: false, message: 'Credenciales incorrectas' };
    
  } catch (error) {
    Logger.log('[SUDO ERROR] ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

/**
 * Exporta marcaciones en formato CSV filtrado por rango de fechas
 * 
 * @param {string} fechaInicio - Fecha inicio en formato YYYY-MM-DD
 * @param {string} fechaFin - Fecha fin en formato YYYY-MM-DD
 * @returns {Object} {content: string, filename: string, registros: number}
 */
function exportarMarcacionesCSV(fechaInicio, fechaFin) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const marcacionSheet = ss.getSheetByName(SHEET_NAMES.MARCACION);
    
    if (!marcacionSheet) {
      Logger.log('[EXPORT] Hoja Marcacion no encontrada');
      return null;
    }
    
    const data = marcacionSheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      Logger.log('[EXPORT] No hay datos en la hoja Marcacion');
      return null;
    }
    
    // Convertir fechas de entrada a objetos Date (solo fecha, sin hora)
    const fechaInicioObj = new Date(fechaInicio + 'T00:00:00');
    const fechaFinObj = new Date(fechaFin + 'T23:59:59');
    
    Logger.log(`[EXPORT] Rango: ${fechaInicio} - ${fechaFin}`);
    
    // Encabezados (primeras 8 columnas A-H)
    const headers = data[0].slice(0, 8);
    const csvRows = [headers.join(',')];
    
    let registrosEncontrados = 0;
    
    // Filtrar por fecha en columna C (Lugar de Marcaje)
    for (let i = 1; i < data.length; i++) {
      const lugarMarcaje = data[i][2]; // Columna C (índice 2)
      
      // Si columna C tiene una fecha válida
      if (lugarMarcaje instanceof Date) {
        // Comparar solo fechas (sin hora)
        const fechaMarcaje = new Date(lugarMarcaje.toDateString());
        
        if (fechaMarcaje >= new Date(fechaInicioObj.toDateString()) && 
            fechaMarcaje <= new Date(fechaFinObj.toDateString())) {
          
          // Tomar columnas A-H (índices 0-7)
          const row = data[i].slice(0, 8);
          
          // Formatear valores para CSV
          const formattedRow = row.map(cell => {
            if (cell instanceof Date) {
              return Utilities.formatDate(cell, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
            }
            if (typeof cell === 'string' && cell.includes(',')) {
              return `"${cell}"`;
            }
            return cell;
          });
          
          csvRows.push(formattedRow.join(','));
          registrosEncontrados++;
        }
      }
    }
    
    if (registrosEncontrados === 0) {
      Logger.log('[EXPORT] No se encontraron registros en el rango de fechas');
      return null;
    }
    
    const csvContent = csvRows.join('\n');
    const filename = `marcaciones_${fechaInicio}_${fechaFin}.csv`;
    
    Logger.log(`[EXPORT] CSV generado: ${registrosEncontrados} registros`);
    
    return {
      content: csvContent,
      filename: filename,
      registros: registrosEncontrados
    };
    
  } catch (error) {
    Logger.log('[EXPORT ERROR] ' + error.toString());
    throw error;
  }
}