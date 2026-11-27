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
      localStorage.removeItem('onboarding_complete');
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
    cashBalance = 0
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

  updateProfile: (payloadOrName, businessType, currency, cashBalance) => {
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

  // Intelligence, Health, Benchmarks & AI
  getAnalyticsSummary: () => request('/api/analytics/summary'),

  getHealthScore: () => request('/api/health'),

  getBenchmark: (businessType) => request(`/api/benchmark/${businessType}`),

  analyze: (force = false) =>
    request(`/api/analyze?force=${Boolean(force)}`, {
      method: 'POST',
    }),

  // Chat
  getChatHistory: () => request('/api/chat/history'),

  sendChatMessage: (message, systemPrompt = '') =>
    request('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, system_prompt: systemPrompt }),
    }),

  clearChat: () =>
    request('/api/chat/clear', {
      method: 'POST',
    }),

  // Personnel & Payroll
  getPersonnel: () => request('/api/personnel'),

  getPersonnelSummary: () => request('/api/personnel/summary'),

  createPersonnel: (personnel) =>
    request('/api/personnel', {
      method: 'POST',
      body: JSON.stringify(personnel),
    }),

  updatePersonnel: (personnelId, personnel) =>
    request(`/api/personnel/${personnelId}`, {
      method: 'PUT',
      body: JSON.stringify(personnel),
    }),

  deletePersonnel: (personnelId) =>
    request(`/api/personnel/${personnelId}`, {
      method: 'DELETE',
    }),

  syncPersonnelToMonth: (date) =>
    request('/api/personnel/sync', {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),

  // Menu & Margin
  getMenu: () => request('/api/menu'),

  createMenu: (menuItem) =>
    request('/api/menu', {
      method: 'POST',
      body: JSON.stringify(menuItem),
    }),

  updateMenu: (menuId, menuItem) =>
    request(`/api/menu/${menuId}`, {
      method: 'PUT',
      body: JSON.stringify(menuItem),
    }),

  deleteMenu: (menuId) =>
    request(`/api/menu/${menuId}`, {
      method: 'DELETE',
    }),

  // Action Tracker
  getActions: () => request('/api/actions'),

  createAction: (action) =>
    request('/api/actions', {
      method: 'POST',
      body: JSON.stringify(action),
    }),

  updateAction: (actionId, payload) =>
    request(`/api/actions/${actionId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteAction: (actionId) =>
    request(`/api/actions/${actionId}`, {
      method: 'DELETE',
    }),

  // Scenarios
  createScenario: (scenario) =>
    request('/api/scenario', {
      method: 'POST',
      body: JSON.stringify(scenario),
    }),

  runScenario: (scenarioType, params = {}) =>
    request('/api/scenario', {
      method: 'POST',
      body: JSON.stringify({ scenario_type: scenarioType, params }),
    }),
};
