function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('BePresent')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ID de tu hoja de cálculo desde la URL de EDICIÓN (no la publicada)
// Ejemplo: https://docs.google.com/spreadsheets/d/TU_ID_AQUI/edit
// IMPORTANTE: Debes tener permisos de edición en la hoja
const SPREADSHEET_ID = '1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ';
const SHEET_NAME = 'Marcacion'; // Nombre de la pestaña

/**
 * Obtiene las marcaciones del usuario autenticado
 * 
 * Estructura de la hoja:
 * D (índice 3): Hora de Entrada
 * E (índice 4): Hora Inicio de Almuerzo
 * F (índice 5): Hora Retorno de Almuerzo
 * G (índice 6): Hora de Salida
 * H (índice 7): Correo
 * 
 * @param {string} email - Correo del usuario (ej: caramirez@aeropost.com)
 * @returns {object|null} Objeto con entrada, salidaComer, regresoComer, salida o null
 */
function obtenerMarcacionesHoy(email) {
  if (!email) return null;
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      Logger.log('❌ ERROR: No se encontró la hoja "' + SHEET_NAME + '"');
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
          
          Logger.log('📊 Datos extraídos:');
          Logger.log('  Entrada: ' + entrada);
          Logger.log('  Salida Comer: ' + salidaComer);
          Logger.log('  Regreso Comer: ' + regresoComer);
          Logger.log('  Salida: ' + salida);
          
          return {
            entrada: entrada,
            salidaComer: salidaComer,
            regresoComer: regresoComer,
            salida: salida
          };
        } else {
          Logger.log('⚠️  Email coincide pero fecha NO coincide (esperado: ' + fechaHoyStr + ', encontrado: ' + fechaFila + ')');
        }
      }
    }
    
    Logger.log('⚠️  No se encontró registro para: ' + emailLower + ' en la fecha ' + fechaHoyStr);
    return null; // No hay registro para este usuario y fecha
  } catch (error) {
    Logger.log('❌ ERROR en obtenerMarcacionesHoy: ' + error.toString());
    throw new Error('Error al obtener marcaciones: ' + error.message);
  }
}

/**
 * Extrae la fecha de una celda en formato DD/MM/YYYY
 * 
 * Maneja múltiples formatos:
 * - Date object: Convierte a DD/MM/YYYY
 * - String "DD/MM/YYYY HH:MM:SS": Extrae DD/MM/YYYY
 * - String "DD/MM/YYYY": Retorna tal cual
 * - Vacío: Retorna ''
 * 
 * @param {*} val - Valor de la celda
 * @returns {string} - Fecha en formato DD/MM/YYYY o string vacío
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
 * Extrae la hora de una celda en formato HH:MM:SS
 * 
 * Maneja múltiples formatos:
 * - Date object: Formatea como HH:MM:SS
 * - String "HH:MM:SS": Retorna tal cual
 * - String "DD/MM/YYYY HH:MM:SS": Extrae solo HH:MM:SS
 * - Vacío: Retorna ''
 * 
 * @param {*} val - Valor de la celda
 * @returns {string} - Hora formateada o string vacío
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
