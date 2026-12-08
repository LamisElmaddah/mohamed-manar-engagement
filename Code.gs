const SHEET_NAME = "Sheet1";
const MAX_NAME_LENGTH = 80;
const MAX_MESSAGE_LENGTH = 500;

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || "{}");

    const name = String(data.name || "").trim();
    const message = String(data.message || "").trim();

    if (name.length < 2 || name.length > MAX_NAME_LENGTH) {
      throw new Error("Please enter a valid name.");
    }

    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      throw new Error("Please enter a message (up to 500 characters).");
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) throw new Error('Could not find the "' + SHEET_NAME + '" tab.');

    // Prevent user-submitted text from being interpreted as a spreadsheet formula.
    const safeName = /^[=+\-@]/.test(name) ? "'" + name : name;
    const safeMessage = /^[=+\-@]/.test(message) ? "'" + message : message;

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet.appendRow([safeName, safeMessage]);
    } finally {
      lock.releaseLock();
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// JSONP lets the public invitation page read messages without a CORS fetch.
function doGet(e) {
  const callback = String((e && e.parameter && e.parameter.callback) || "");

  if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
    return ContentService
      .createTextOutput("Invalid callback")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    return ContentService
      .createTextOutput(callback + "([]);")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  const lastRow = sheet.getLastRow();
  const messages = lastRow < 2
    ? []
    : sheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues()
        .filter(([name, message]) => name.trim() && message.trim())
        .map(([name, message]) => ({ name, message }));

  return ContentService
    .createTextOutput(callback + "(" + JSON.stringify(messages) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
