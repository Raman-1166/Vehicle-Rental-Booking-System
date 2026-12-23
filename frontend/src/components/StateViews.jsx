export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="state-box">
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <p className="state-title">Something went wrong</p>
      <p className="state-desc">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="state-box state-empty">
      <p className="state-title">{title}</p>
      {description && <p className="state-desc">{description}</p>}
      {action}
    </div>
  )
}

export function StatusBadge({ status }) {
  const normalized = String(status || 'UNKNOWN').toUpperCase()
  let tone = 'neutral'
  if (normalized === 'PAID' || normalized === 'CONFIRMED' || normalized === 'COMPLETED') {
    tone = 'success'
  } else if (normalized === 'BOOKED' || normalized === 'PENDING') {
    tone = 'info'
  } else if (normalized === 'CANCELLED' || normalized === 'FAILED') {
    tone = 'danger'
  }
  return <span className={`badge badge-${tone}`}>{normalized}</span>
}

export function StarRatingDisplay({ score }) {
  const count = Math.max(0, Math.min(5, Number(score) || 0))
  return (
    <span className="stars-display" aria-label={`${count} out of 5 stars`}>
      {'★'.repeat(count)}
      <span className="stars-empty">{'☆'.repeat(5 - count)}</span>
    </span>
  )
}

export function StarRatingInput({ value, onChange }) {
  return (
    <div className="stars-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star-btn ${n <= Number(value) ? 'active' : ''}`}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          aria-checked={Number(value) === n}
          role="radio"
        >
          ★
        </button>
      ))}
      <span className="stars-label">{value ? `${value} / 5` : 'Select rating'}</span>
    </div>
  )
}
