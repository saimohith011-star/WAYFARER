const API_BASE = '/api';

export function getStoredToken() {
  const raw = localStorage.getItem('wayfarer_token');
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') {
    return '';
  }
  // Basic JWT structural check (header.payload.signature)
  if (trimmed.split('.').length !== 3) {
    return '';
  }
  return trimmed;
}

function handleUnauthorizedResponse(endpoint, message) {
  const isAuthCredentialCheck =
    endpoint.startsWith('/auth/login') || endpoint.startsWith('/auth/register');
  if (isAuthCredentialCheck) return;

  localStorage.removeItem('wayfarer_token');
  localStorage.removeItem('wayfarer_user');
  localStorage.removeItem('wayfarer_active_group_id');

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('wayfarer:unauthorized', {
        detail: { message: message || 'Session expired. Please sign in again.' },
      })
    );
  }
}

export const api = {
  getHeaders() {
    const token = getStoredToken();
    const headers = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  },

  async request(endpoint, options = {}) {
    let res;
    try {
      res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...(options.headers || {}),
        },
      });
    } catch {
      throw new Error('Network error — unable to reach Wayfarer server. Please check your connection.');
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const fallbackMsg =
        res.status >= 500
          ? 'Server error occurred. Please try again shortly.'
          : res.status === 401
          ? 'Session expired or invalid. Please sign in again.'
          : 'Request failed';
      if (res.status === 401) {
        handleUnauthorizedResponse(endpoint, err.message);
      }
      throw new Error(err.message || fallbackMsg);
    }
    return res.json();
  },

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  del(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },

  async uploadPhoto(formData, groupId = null) {
    const token = getStoredToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const targetUrl = groupId
      ? `${API_BASE}/photos/${groupId}/upload`
      : `${API_BASE}/photos/upload`;

    let res;
    try {
      res = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: formData,
      });
    } catch {
      throw new Error('Network error during photo upload. Please check your connection.');
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const fallbackMsg =
        res.status === 413
          ? 'Photo exceeds maximum allowed upload size.'
          : res.status >= 500
          ? 'Server error during photo upload. Please try again.'
          : 'Upload failed';
      if (res.status === 401) {
        handleUnauthorizedResponse('/photos/upload', err.message);
      }
      throw new Error(err.message || fallbackMsg);
    }
    return res.json();
  },
};
