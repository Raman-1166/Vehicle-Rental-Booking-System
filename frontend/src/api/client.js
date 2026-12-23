const API_BASE = '/api'

function buildQuery(params) {
  if (!params) return ''
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  if (!entries.length) return ''
  return '?' + new URLSearchParams(entries).toString()
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new Error('Unable to reach the backend server. Check that the Gateway and services are running.')
  }

  const rawText = await response.text()
  let parsed = null
  if (rawText) {
    try {
      parsed = JSON.parse(rawText)
    } catch {
      parsed = rawText
    }
  }

  if (!response.ok) {
    const serverMessage =
      (parsed && typeof parsed === 'object' && (parsed.message || parsed.error)) ||
      (typeof parsed === 'string' ? parsed : '')
    if (response.status === 404) {
      throw new Error(serverMessage || `Record not found (404) on ${path}.`)
    }
    throw new Error(serverMessage || `Request failed (${response.status}) on ${path}.`)
  }

  // Handle empty body (e.g., GET /{id} returning null in Spring) cleanly
  return parsed
}

export const customersApi = {
  getAll: async () => (await request('/customers')) || [],
  getById: (id) => request(`/customers/${id}`),
  create: (body) => request('/customers', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
}

export const vehiclesApi = {
  getAll: async () => (await request('/vehicles')) || [],
  getById: (id) => request(`/vehicles/${id}`),
  create: (body) => request('/vehicles', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
}

export const driversApi = {
  getAll: async () => (await request('/drivers')) || [],
  getById: (id) => request(`/drivers/${id}`),
  create: (body) => request('/drivers', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/drivers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/drivers/${id}`, { method: 'DELETE' }),
}

export const bookingsApi = {
  getAll: async () => (await request('/books')) || [],
  getById: (id) => request(`/books/${id}`),
  create: (customerid, vehicleid, body) =>
    request(`/books${buildQuery({ customerid, vehicleid })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id, body) => request(`/books/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  cancel: (id, durationDays) =>
    request(`/books/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ durationDays, status: 'CANCELLED' }),
    }),
}

export const paymentsApi = {
  getAll: async () => (await request('/payments')) || [],
  getById: (id) => request(`/payments/${id}`),
  create: (bookingid, customerid, body) =>
    request(`/payments${buildQuery({ bookingid, customerid })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id, body) => request(`/payments/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
}

export const tripsApi = {
  getAll: async () => (await request('/trips')) || [],
  getById: (id) => request(`/trips/${id}`),
  create: (driverid, vehicleid, body) =>
    request(`/trips${buildQuery({ driverid, vehicleid })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id, body) => request(`/trips/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/trips/${id}`, { method: 'DELETE' }),
}

export const feedbackApi = {
  getAll: async () => (await request('/feedbacks')) || [],
  getById: (id) => request(`/feedbacks/${id}`),
  create: (bookingid, customerid, tripid, body) =>
    request(`/feedbacks${buildQuery({ bookingid, customerid, tripid })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id, body) => request(`/feedbacks/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/feedbacks/${id}`, { method: 'DELETE' }),
}
