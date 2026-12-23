import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingsApi, vehiclesApi } from '../api/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency, validateIntRange } from '../utils/validators'

export function BookingsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [bookings, setBookings] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ vehicleid: '', durationDays: '1' })
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({ durationDays: '1', status: 'BOOKED' })
  const [editError, setEditError] = useState('')
  const [editing, setEditing] = useState(false)

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [allBookings, allVehicles] = await Promise.all([
        bookingsApi.getAll(),
        vehiclesApi.getAll(),
      ])
      setBookings(allBookings)
      setVehicles(allVehicles)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]))
  const myBookings = [...bookings]
    .filter((b) => b.customerid === user.id)
    .sort((a, b) => b.id - a.id)

  function openCreate() {
    setCreateForm({ vehicleid: vehicles[0] ? String(vehicles[0].id) : '', durationDays: '1' })
    setCreateError('')
    setCreateOpen(true)
  }

  async function handleCreate(e) {
    e.preventDefault()
    setCreateError('')

    if (!createForm.vehicleid) return setCreateError('Please choose a vehicle.')
    const daysErr = validateIntRange(createForm.durationDays, 'Duration (days)', { min: 1 })
    if (daysErr) return setCreateError(daysErr)

    setCreating(true)
    try {
      const created = await bookingsApi.create(user.id, createForm.vehicleid, {
        durationDays: Number(createForm.durationDays),
        status: 'BOOKED',
      })
      showToast(`Created booking #${created.id}.`)
      setCreateOpen(false)
      await load()
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setCreating(false)
    }
  }

  function openEdit(booking) {
    setEditTarget(booking)
    setEditForm({
      durationDays: String(booking.durationDays ?? 1),
      status: booking.status || 'BOOKED',
    })
    setEditError('')
  }

  async function handleEdit(e) {
    e.preventDefault()
    setEditError('')

    const daysErr = validateIntRange(editForm.durationDays, 'Duration (days)', { min: 1 })
    if (daysErr) return setEditError(daysErr)
    if (!editForm.status.trim()) return setEditError('Status is required.')

    setEditing(true)
    try {
      await bookingsApi.update(editTarget.id, {
        durationDays: Number(editForm.durationDays),
        status: editForm.status.trim().toUpperCase(),
      })
      showToast(`Updated booking #${editTarget.id}.`)
      setEditTarget(null)
      await load()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setEditing(false)
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await bookingsApi.cancel(cancelTarget.id, cancelTarget.durationDays)
      showToast(`Booking #${cancelTarget.id} has been cancelled.`)
      setCancelTarget(null)
      await load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <LoadingState message="Loading your bookings..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const selectedVehicle = vehicleMap.get(Number(createForm.vehicleid))

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>My Bookings</h2>
          <p className="muted">Create, modify, or cancel your vehicle rentals.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreate}
          disabled={vehicles.length === 0}
        >
          + New Booking
        </button>
      </div>

      <section className="card">
        {myBookings.length === 0 ? (
          <EmptyState
            title="You have no bookings yet"
            description="Create a booking here or pick a vehicle from the Vehicles page."
            action={
              vehicles.length > 0 ? (
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                  Create Booking
                </button>
              ) : (
                <Link to="/vehicles" className="btn btn-primary">
                  Add a Vehicle First
                </Link>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Vehicle</th>
                  <th>Booking Date</th>
                  <th>Duration</th>
                  <th>Est. Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {myBookings.map((b) => {
                  const vehicle = vehicleMap.get(b.vehicleid)
                  const total = vehicle ? vehicle.dailyFee * b.durationDays : null
                  const isCancelled = String(b.status).toUpperCase() === 'CANCELLED'
                  return (
                    <tr key={b.id}>
                      <td>#{b.id}</td>
                      <td>
                        {vehicle ? (
                          <div>
                            <strong>{vehicle.vehicleName}</strong>
                            <div className="cell-sub">
                              {vehicle.model} · {formatCurrency(vehicle.dailyFee)}/day
                            </div>
                          </div>
                        ) : (
                          `Vehicle #${b.vehicleid}`
                        )}
                      </td>
                      <td>{b.bookingDate || '—'}</td>
                      <td>
                        {b.durationDays} day{b.durationDays === 1 ? '' : 's'}
                      </td>
                      <td>{formatCurrency(total)}</td>
                      <td>
                        <StatusBadge status={b.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => openEdit(b)}
                          >
                            Edit
                          </button>
                          {!isCancelled && (
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => setCancelTarget(b)}
                            >
                              Cancel
                            </button>
                          )}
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

      <Modal open={createOpen} title="Create Booking" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="bk-vehicle">Vehicle</label>
            <select
              id="bk-vehicle"
              value={createForm.vehicleid}
              onChange={(e) => setCreateForm({ ...createForm, vehicleid: e.target.value })}
              required
            >
              <option value="">Select a vehicle...</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vehicleName} — {v.model} ({formatCurrency(v.dailyFee)}/day)
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="bk-days">Duration (Days)</label>
            <input
              id="bk-days"
              type="number"
              min="1"
              value={createForm.durationDays}
              onChange={(e) => setCreateForm({ ...createForm, durationDays: e.target.value })}
              required
            />
          </div>

          {selectedVehicle && Number(createForm.durationDays) > 0 && (
            <div className="summary-total">
              <span>Estimated Total:</span>
              <strong>
                {formatCurrency(selectedVehicle.dailyFee * Number(createForm.durationDays))}
              </strong>
            </div>
          )}

          {createError && (
            <div className="alert alert-error" role="alert">
              {createError}
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              Close
            </button>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Book Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        title={editTarget ? `Edit Booking #${editTarget.id}` : 'Edit Booking'}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleEdit} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="edit-bk-days">Duration (Days)</label>
            <input
              id="edit-bk-days"
              type="number"
              min="1"
              value={editForm.durationDays}
              onChange={(e) => setEditForm({ ...editForm, durationDays: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="edit-bk-status">Status</label>
            <select
              id="edit-bk-status"
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
            >
              <option value="BOOKED">BOOKED</option>
              <option value="CONFIRMED">CONFIRMED</option>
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
              Close
            </button>
            <button type="submit" className="btn btn-primary" disabled={editing}>
              {editing ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        message={
          cancelTarget
            ? `Are you sure you want to cancel booking #${cancelTarget.id}?`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        busy={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  )
}
