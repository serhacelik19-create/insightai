const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

const getHeaders = (isMultipart = false) => {
  const headers = {};
  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

const handleResponse = async (response) => {
  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event('auth-error'));
    }
    const errorData = await response.json().catch(() => ({}));
    const message =
      (typeof errorData.detail === 'string' && errorData.detail) ||
      (typeof errorData.message === 'string' && errorData.message) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }
  return response.json();
};

const request = (path, options = {}) => {
  const { isMultipart = false, ...fetchOptions } = options;
  return fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers: {
      ...getHeaders(isMultipart),
      ...(fetchOptions.headers || {}),
    },
    credentials: 'include',
  }).then(handleResponse);
};

export const api = {
  // Auth
  register: (
    email,
    password,
    businessName,
    businessType,
    currency = 'USD',
    cashBalance = 0,
    language = 'en'
  ) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        business_name: businessName,
        business_type: businessType,
        currency,
        cash_balance: Number(cashBalance) || 0,
        language: language === 'tr' ? 'tr' : 'en',
      }),
    }),

  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    request('/api/auth/logout', {
      method: 'POST',
    }),

  getMe: () => request('/api/auth/me'),

  // Profile
  getProfile: () => request('/api/profile'),

  updateProfile: (payloadOrName, businessType, currency, cashBalance, language) => {
    const payload =
      typeof payloadOrName === 'object' && payloadOrName !== null
        ? payloadOrName
        : {
            business_name: payloadOrName,
            business_type: businessType,
            ...(currency !== undefined ? { currency } : {}),
            ...(cashBalance !== undefined
              ? { cash_balance: Number(cashBalance) || 0 }
              : {}),
            ...(language !== undefined ? { language } : {}),
          };
    return request('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateCredentials: (email, password) =>
    request('/api/profile/credentials', {
      method: 'POST',
      body: JSON.stringify({
        email: email || null,
        password: password || null,
      }),
    }),

  // Financial & Product Data
  getData: () => request('/api/data'),

  previewUpload: (fileOrFormData) => {
    const formData =
      fileOrFormData instanceof FormData
        ? fileOrFormData
        : (() => {
            const fd = new FormData();
            fd.append('file', fileOrFormData);
            return fd;
          })();
    return request('/api/upload/preview', {
      method: 'POST',
      isMultipart: true,
      body: formData,
    });
  },

  uploadFile: (fileOrFormData, options = {}) => {
    let formData;
    if (fileOrFormData instanceof FormData) {
      formData = fileOrFormData;
    } else {
      formData = new FormData();
      formData.append('file', fileOrFormData);
    }
    if (options.columnMapping) {
      formData.set('column_mapping', JSON.stringify(options.columnMapping));
    }
    if (options.importMode) {
      formData.set('import_mode', options.importMode);
    }
    return request('/api/upload', {
      method: 'POST',
      isMultipart: true,
      body: formData,
    });
  },

  createFinancialRecord: (record) =>
    request('/api/data/record', {
      method: 'POST',
      body: JSON.stringify(record),
    }),

  updateFinancialRecord: (recordId, record) =>
    request(`/api/data/record/${recordId}`, {
      method: 'PUT',
      body: JSON.stringify(record),
    }),

  deleteFinancialRecord: (recordId) =>
    request(`/api/data/record/${recordId}`, {
      method: 'DELETE',
    }),

  createProduct: (product) =>
    request('/api/data/product', {
      method: 'POST',
      body: JSON.stringify(product),
    }),

  updateProduct: (productId, product) =>
    request(`/api/data/product/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),

  deleteProduct: (productId) =>
    request(`/api/data/product/${productId}`, {
      method: 'DELETE',
    }),

  loadDemoData: () =>
    request('/api/demo', {
      method: 'POST',
    }),

  exportCsvUrl: () => `${API_BASE}/api/data/export`,

  // Analytics, Benchmarks & AI
  getAnalyticsSummary: (lang = 'en') =>
    request(`/api/analytics/summary?lang=${encodeURIComponent(lang === 'tr' ? 'tr' : 'en')}`),

  getHealthScore: () => request('/api/health'),

  getBenchmark: (businessType) => request(`/api/benchmark/${businessType}`),

  analyze: (force = false, lang = 'en') =>
    request(
      `/api/analyze?force=${Boolean(force)}&lang=${encodeURIComponent(lang === 'tr' ? 'tr' : 'en')}`,
      {
        method: 'POST',
      }
    ),

  runScenario: ({ scenarioType, params = {}, lang = 'en' }) =>
    request('/api/scenario', {
      method: 'POST',
      body: JSON.stringify({
        scenario_type: scenarioType,
        params,
        lang: lang === 'tr' ? 'tr' : 'en',
      }),
    }),

  // Chat
  getChatHistory: () => request('/api/chat/history'),

  sendChatMessage: (message, lang = 'en') =>
    request('/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        lang: lang === 'tr' ? 'tr' : 'en',
      }),
    }),

  clearChat: () =>
    request('/api/chat/clear', {
      method: 'POST',
    }),
};
