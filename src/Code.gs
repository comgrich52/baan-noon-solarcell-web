const SHEET_ID = 'PUT_YOUR_GOOGLE_SHEET_ID_HERE';
const LEADS_SHEET = 'Leads';

function doGet() {
  try {
    return jsonOutput_({
      hero: getSheetObjects_('Hero'),
      services: getSheetObjects_('Services'),
      projects: getSheetObjects_('Projects'),
      articles: getSheetObjects_('Articles'),
      projects_gallery: getSheetObjects_('Projects_Gallery'),
      about_us: getSheetObjects_('About_Us'),
      brands: getSheetObjects_('Brands'),
    });
  } catch (error) {
    return jsonOutput_({ ok: false, error: error.message });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(LEADS_SHEET);

    if (!sheet) {
      throw new Error('Leads sheet not found');
    }

    sheet.appendRow([
      new Date(),
      payload.fullName || '',
      payload.company || '',
      payload.phone || '',
      payload.email || '',
      payload.serviceType || '',
      payload.systemSize || '',
      payload.addPmCheck ? 'Yes' : 'No',
      payload.details || '',
      payload.language || 'th',
    ]);

    return jsonOutput_({ ok: true, message: 'Saved successfully' });
  } catch (error) {
    return jsonOutput_({ ok: false, error: error.message });
  }
}

function getSheetObjects_(sheetName) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    return [];
  }

  const values = sheet.getDataRange().getValues();
  if (!values || values.length < 2) {
    return [];
  }

  const headers = values[0].map((header) => String(header || '').trim());
  const rows = values.slice(1);

  return rows
    .map((row) => {
      const obj = {};
      headers.forEach((header, index) => {
        if (header) obj[header] = row[index];
      });
      return obj;
    })
    .filter((row) => Object.values(row).some((value) => String(value || '').trim() !== ''));
}

function jsonOutput_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
