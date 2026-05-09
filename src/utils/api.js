export const callGoogleApi = async (options, retryCount = 1) => {
  const { url, method = 'GET', body = null, timeout = 25000 } = options;
  let lastError = null;

  for (let i = 0; i <= retryCount; i++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const fetchOptions = {
        method: method,
        redirect: 'follow',
        signal: controller.signal,
        mode: 'cors'
      };
      if (body) {
        fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
      }

      const response = await fetch(url, fetchOptions);
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        return data;
      } catch (e) {
        if (text.includes('<!DOCTYPE html>') || text.includes('<html>')) {
          throw new Error('API returned an HTML page instead of data. Check if Apps Script is deployed as "Anyone".');
        }
        throw new Error('Invalid data format received from API.');
      }
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;
      if (err.name === 'AbortError') {
        if (i < retryCount) continue;
        throw new Error('Connection timed out.');
      }
      if (err.message.includes('Failed to fetch')) {
        if (i < retryCount) {
          await new Promise(r => setTimeout(r, 1000));
          continue;
        }
      }
      throw err;
    }
  }
  throw lastError;
};

export const googleApiPost = async (action, sheetName, payload) => {
  const url = localStorage.getItem('google_api_url');
  const sheetId = localStorage.getItem('google_sheet_id');
  if (!url) return null;

  return callGoogleApi({
    url,
    method: 'POST',
    body: {
      action,
      sheetId,
      sheetName,
      payload
    }
  });
};

export const googleApiDelete = async (sheetName, idValue) => {
  const url = localStorage.getItem('google_api_url');
  const sheetId = localStorage.getItem('google_sheet_id');
  if (!url) return null;

  return callGoogleApi({
    url,
    method: 'POST',
    body: {
      action: 'delete',
      sheetId,
      sheetName,
      id: idValue
    }
  });
};
