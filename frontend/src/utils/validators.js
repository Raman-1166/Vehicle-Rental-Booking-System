export function validateEmail(value) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return 'Email is required.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address.'
  }
  return ''
}

export function validateMobile(value) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return 'Mobile number is required.'
  if (!/^\d+$/.test(trimmed)) {
    return 'Mobile number must contain digits only.'
  }
  if (trimmed.length < 7 || trimmed.length > 15) {
    return 'Mobile number should be between 7 and 15 digits.'
  }
  return ''
}

export function validateIntRange(value, label, { min = 1, max = 2147483647 } = {}) {
  const raw = String(value ?? '').trim()
  if (!raw) return `${label} is required.`
  if (!/^-?\d+$/.test(raw)) return `${label} must be a whole number.`
  const num = Number(raw)
  if (num < min) return `${label} must be at least ${min}.`
  if (num > max) return `${label} must be at most ${max}.`
  return ''
}

export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—'
  return `₹${Number(amount).toLocaleString('en-IN')}`
}
