const QT_SHEET_NAME = '큐티기록';
const QT_SHEET_PROPERTY = 'QT_SPREADSHEET_ID';
const QT_HEADERS = ['날짜', '시간', '이름'];
const QT_TIME_ZONE = 'Asia/Seoul';

// 스프레드시트에서 이 스크립트를 열고, 배포 전에 편집기에서 한 번 실행합니다.
function setup() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('구글 시트의 확장 프로그램 메뉴에서 Apps Script를 여세요.');
  const sheet = spreadsheet.getSheetByName(QT_SHEET_NAME)
    || spreadsheet.insertSheet(QT_SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, QT_HEADERS.length).setValues([QT_HEADERS]);
    sheet.setFrozenRows(1);
  } else {
    const headers = sheet.getRange(1, 1, 1, QT_HEADERS.length).getDisplayValues()[0];
    if (headers.some((header, index) => header !== QT_HEADERS[index])) {
      throw new Error('큐티기록 시트의 A1:C1을 날짜, 시간, 이름 순서로 확인하세요.');
    }
  }
  PropertiesService.getScriptProperties().setProperty(QT_SHEET_PROPERTY, spreadsheet.getId());
}

function doGet() {
  return respond_(function () {
    const today = today_(new Date());
    return { ok: true, date: today, count: namesForDate_(sheet_(), today).size };
  });
}

function doPost(event) {
  const body = event && event.postData && event.postData.contents;
  if (typeof body !== 'string' || body.length > 512) {
    return json_({ ok: false, error: 'invalid_request' });
  }
  let data;
  try {
    data = JSON.parse(body);
  } catch (error) {
    return json_({ ok: false, error: 'invalid_request' });
  }
  const name = data && typeof data.name === 'string'
    ? data.name.normalize('NFC').trim().replace(/\s+/g, ' ')
    : '';
  // 이름은 글자로 시작하도록 제한하여 시트에서 수식으로 해석되지 않게 합니다.
  if (!/^[\p{L}][\p{L}\p{M} .·'’\-]{0,39}$/u.test(name)) {
    return json_({ ok: false, error: 'invalid_name' });
  }
  return respond_(function () {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(8000)) return { ok: false, error: 'busy' };
    try {
      const now = new Date();
      const today = today_(now);
      const sheet = sheet_();
      const names = namesForDate_(sheet, today);
      const key = nameKey_(name);
      if (names.has(key)) return { ok: true, date: today, count: names.size, duplicate: true };

      const row = sheet.getLastRow() + 1;
      if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
      const time = Utilities.formatDate(now, QT_TIME_ZONE, 'HH:mm:ss');
      sheet.getRange(row, 1, 1, 3).setNumberFormat('@').setValues([[today, time, name]]);
      SpreadsheetApp.flush();
      return { ok: true, date: today, count: names.size + 1, duplicate: false };
    } finally {
      lock.releaseLock();
    }
  });
}

function today_(date) {
  return Utilities.formatDate(date, QT_TIME_ZONE, 'yyyy-MM-dd');
}

function nameKey_(name) {
  return name.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

function sheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(QT_SHEET_PROPERTY);
  if (!id) throw new Error('setup을 먼저 실행하세요.');
  const sheet = SpreadsheetApp.openById(id).getSheetByName(QT_SHEET_NAME);
  if (!sheet) throw new Error('큐티기록 탭을 찾을 수 없습니다.');
  return sheet;
}

function namesForDate_(sheet, today) {
  const count = sheet.getLastRow() - 1;
  if (count < 1) return new Set();
  const rows = sheet.getRange(2, 1, count, 3).getValues();
  const names = new Set();
  for (const [date, , name] of rows) {
    const writtenDate = date instanceof Date ? today_(date) : date;
    if (writtenDate === today && typeof name === 'string' && name.trim()) {
      names.add(nameKey_(name));
    }
  }
  return names;
}

function respond_(action) {
  try {
    return json_(action());
  } catch (error) {
    return json_({ ok: false, error: 'unavailable' });
  }
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
