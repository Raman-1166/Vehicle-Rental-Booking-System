import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingsApi, paymentsApi, vehiclesApi } from '../api/client'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency, validateIntRange } from '../utils/validators'

export function PaymentsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [payments, setPayments] = useState([])
  const [bookings, setBookings] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [payError, setPayError] = useState('')
  const [paying, setPaying] = useState(false)
  const [payingRowId, setPayingRowId] = useState(null)

  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({ amount: '', status: 'PAID' })
  const [editError, setEditError] = useState('')
  const [editing, setEditing] = useState(false)

  const fetchAll = useCallback(async () => {
    const [allPayments, allBookings, allVehicles] = await Promise.all([
      paymentsApi.getAll(),
      bookingsApi.getAll(),
      vehiclesApi.getAll(),
    ])
    setPayments(allPayments)
    setBookings(allBookings)
    setVehicles(allVehicles)
    return { allPayments, allBookings }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      await fetchAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [fetchAll])

  useEffect(() => {
    load()
  }, [load])

  // If a booking was just created, give Kafka consumer a moment to materialize its PENDING payment
  useEffect(() => {
    if (loading || error) return
    const paymentBookingIds = new Set(
      payments.filter((p) => p.customerid === user.id).map((p) => p.bookingid),
    )
    const awaitingSync = bookings.some(
      (b) =>
        b.customerid === user.id &&
        String(b.status).toUpperCase() !== 'CANCELLED' &&
        !paymentBookingIds.has(b.id),
    )
    if (!awaitingSync) return

    const timer = setTimeout(() => {
      fetchAll().catch(() => {})
    }, 1500)
    return () => clearTimeout(timer)
  }, [loading, error, bookings, payments, user.id, fetchAll])

  const vehicleMap = useMemo(() => new Map(vehicles.map((v) => [v.id, v])), [vehicles])
  const bookingMap = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings])

  const myPayments = useMemo(
    () =>
      [...payments]
        .filter((p) => p.customerid === user.id)
        .sort((a, b) => b.id - a.id),
    [payments, user.id],
  )

  const unpaidBookings = useMemo(() => {
    const paidBookingIds = new Set(
      myPayments
        .filter((p) => String(p.status).toUpperCase() === 'PAID')
        .map((p) => p.bookingid),
    )
    const pendingByBooking = new Map(
      myPayments
        .filter((p) => String(p.status).toUpperCase() === 'PENDING')
        .map((p) => [p.bookingid, p]),
    )
    return bookings
      .filter(
        (b) =>
          b.customerid === user.id &&
          String(b.status).toUpperCase() !== 'CANCELLED' &&
          !paidBookingIds.has(b.id),
      )
      .map((b) => {
        const vehicle = vehicleMap.get(b.vehicleid)
        const pendingPayment = pendingByBooking.get(b.id) || null
        const computedAmount = vehicle ? vehicle.dailyFee * b.durationDays : null
        const amount =
          pendingPayment && Number(pendingPayment.amount) > 0
            ? Number(pendingPayment.amount)
            : computedAmount
        return { booking: b, vehicle, pendingPayment, amount }
      })
      .filter((item) => item.amount !== null)
  }, [bookings, myPayments, user.id, vehicleMap])

  useEffect(() => {
    if (!unpaidBookings.length) {
      if (selectedBookingId !== '') setSelectedBookingId('')
    } else if (!unpaidBookings.some((u) => String(u.booking.id) === String(selectedBookingId))) {
      setSelectedBookingId(String(unpaidBookings[0].booking.id))
    }
  }, [unpaidBookings, selectedBookingId])

  const activeChoice = unpaidBookings.find(
    (u) => String(u.booking.id) === String(selectedBookingId),
  )

  async function handlePay(e) {
    e.preventDefault()
    setPayError('')
    if (!activeChoice) return setPayError('Select an unpaid booking.')

    setPaying(true)
    try {
      if (activeChoice.pendingPayment) {
        await paymentsApi.update(activeChoice.pendingPayment.id, {
          amount: activeChoice.amount,
          status: 'PAID',
        })
      } else {
        await paymentsApi.create(activeChoice.booking.id, user.id, {
          amount: activeChoice.amount,
          status: 'PAID',
        })
      }
      showToast(
        `Payment of ${formatCurrency(activeChoice.amount)} completed for booking #${activeChoice.booking.id}.`,
      )
      await load()
    } catch (err) {
      setPayError(err.message)
    } finally {
      setPaying(false)
    }
  }

  async function handleQuickPay(payment) {
    setPayingRowId(payment.id)
    try {
      await paymentsApi.update(payment.id, {
        amount: payment.amount,
        status: 'PAID',
      })
      showToast(
        `Payment #${payment.id} (${formatCurrency(payment.amount)}) marked as PAID.`,
      )
      await load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setPayingRowId(null)
    }
  }

  function openEdit(payment) {
    setEditTarget(payment)
    setEditForm({
      amount: String(payment.amount ?? ''),
      status: payment.status || 'PAID',
    })
    setEditError('')
  }

  async function handleEdit(e) {
    e.preventDefault()
    setEditError('')
    const amtErr = validateIntRange(editForm.amount, 'Amount', { min: 1 })
    if (amtErr) return setEditError(amtErr)
    if (!editForm.status.trim()) return setEditError('Status is required.')

    setEditing(true)
    try {
      await paymentsApi.update(editTarget.id, {
        amount: Number(editForm.amount),
        status: editForm.status.trim().toUpperCase(),
      })
      showToast(`Updated payment #${editTarget.id}.`)
      setEditTarget(null)
      await load()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setEditing(false)
    }
  }

  if (loading) return <LoadingState message="Loading payments..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>My Payments</h2>
          <p className="muted">Settle unpaid bookings and review your payment history.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load}>
          Refresh
        </button>
      </div>

      <section className="card">
        <h3>Pay for an Unpaid Booking</h3>
        {unpaidBookings.length === 0 ? (
          <EmptyState
            title="All caught up!"
            description="You have no active unpaid bookings."
            action={
              <Link to="/bookings" className="btn btn-secondary">
                Go to My Bookings
              </Link>
            }
          />
        ) : (
          <form onSubmit={handlePay} className="pay-form" noValidate>
            <div className="field">
              <label htmlFor="pay-booking">Unpaid Booking</label>
              <select
                id="pay-booking"
                value={selectedBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                required
              >
                {unpaidBookings.map(({ booking, vehicle, amount }) => (
                  <option key={booking.id} value={booking.id}>
                    #{booking.id} — {vehicle ? vehicle.vehicleName : `Vehicle #${booking.vehicleid}`} (
                    {booking.durationDays} days
                    {vehicle ? ` × ${formatCurrency(vehicle.dailyFee)}` : ''} = {formatCurrency(amount)})
                  </option>
                ))}
              </select>
            </div>

            {activeChoice && (
              <div className="summary-total">
                <span>
                  {activeChoice.vehicle
                    ? `Amount Due (${activeChoice.booking.durationDays} × ${formatCurrency(activeChoice.vehicle.dailyFee)}):`
                    : `Amount Due (${activeChoice.booking.durationDays} days):`}
                </span>
                <strong>{formatCurrency(activeChoice.amount)}</strong>
              </div>
            )}

            {payError && (
              <div className="alert alert-error" role="alert">
                {payError}
              </div>
            )}

            <div>
              <button type="submit" className="btn btn-primary" disabled={paying}>
                {paying ? 'Processing Payment...' : 'Pay Now'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card">
        <h3>Payment History</h3>
        {myPayments.length === 0 ? (
          <EmptyState
            title="No payment records yet"
            description="Payments you make for your bookings will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Booking & Vehicle</th>
                  <th>Amount</th>
                  <th>Payment Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {myPayments.map((p) => {
                  const booking = bookingMap.get(p.bookingid)
                  const vehicle = booking ? vehicleMap.get(booking.vehicleid) : null
                  return (
                    <tr key={p.id}>
                      <td>#{p.id}</td>
                      <td>
                        <div>
                          <strong>Booking #{p.bookingid}</strong>
                          <div className="cell-sub">
                            {vehicle
                              ? `${vehicle.vehicleName} (${booking.durationDays} days)`
                              : booking
                                ? `${booking.durationDays} days`
                                : 'Booking details unavailable'}
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{formatCurrency(p.amount)}</strong>
                      </td>
                      <td>{p.paymentDate || '—'}</td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {String(p.status).toUpperCase() === 'PENDING' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              disabled={payingRowId === p.id}
                              onClick={() => handleQuickPay(p)}
                            >
                              {payingRowId === p.id ? 'Paying...' : 'Pay Now'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => openEdit(p)}
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(editTarget)}
        title={editTarget ? `Edit Payment #${editTarget.id}` : 'Edit Payment'}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleEdit} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="edit-pay-amount">Amount (₹)</label>
            <input
              id="edit-pay-amount"
              type="number"
              min="1"
              value={editForm.amount}
              onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="edit-pay-status">Status</label>
            <select
              id="edit-pay-status"
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
            >
              <option value="PAID">PAID</option>
              <option value="PENDING">PENDING</option>
              <option value="REFUNDED">REFUNDED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          {editError && (
            <div className="alert alert-error" role="alert">
              {editError}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={editing}>
              {editing ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
