import { useCallback, useEffect, useState } from 'react'
import { bookingsApi, feedbackApi, tripsApi, vehiclesApi } from '../api/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Modal } from '../components/Modal'
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StarRatingDisplay,
  StarRatingInput,
} from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function FeedbackPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [feedbacks, setFeedbacks] = useState([])
  const [bookings, setBookings] = useState([])
  const [trips, setTrips] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    bookingid: '',
    tripid: '',
    ratingscore: 5,
    comments: '',
  })
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({ ratingscore: 5, comments: '', feedbackdate: '' })
  const [editError, setEditError] = useState('')
  const [editing, setEditing] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [allFeedbacks, allBookings, allTrips, allVehicles] = await Promise.all([
        feedbackApi.getAll(),
        bookingsApi.getAll(),
        tripsApi.getAll(),
        vehiclesApi.getAll(),
      ])
      setFeedbacks(allFeedbacks)
      setBookings(allBookings)
      setTrips(allTrips)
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
  const bookingMap = new Map(bookings.map((b) => [b.id, b]))
  const tripMap = new Map(trips.map((t) => [t.id, t]))

  const myBookings = bookings.filter((b) => b.customerid === user.id)
  const myFeedbacks = [...feedbacks]
    .filter((f) => f.customerid === user.id)
    .sort((a, b) => b.id - a.id)

  const canCreate = myBookings.length > 0 && trips.length > 0

  function openCreate() {
    setCreateForm({
      bookingid: myBookings[0] ? String(myBookings[0].id) : '',
      tripid: trips[0] ? String(trips[0].id) : '',
      ratingscore: 5,
      comments: '',
    })
    setCreateError('')
    setCreateOpen(true)
  }

  async function handleCreate(e) {
    e.preventDefault()
    setCreateError('')

    if (!createForm.bookingid) return setCreateError('Please select a booking.')
    if (!createForm.tripid) return setCreateError('Please select a trip.')
    if (!createForm.ratingscore || createForm.ratingscore < 1 || createForm.ratingscore > 5) {
      return setCreateError('Please select a rating between 1 and 5 stars.')
    }
    if (!createForm.comments.trim()) return setCreateError('Comments are required.')

    setCreating(true)
    try {
      await feedbackApi.create(createForm.bookingid, user.id, createForm.tripid, {
        ratingscore: Number(createForm.ratingscore),
        comments: createForm.comments.trim(),
      })
      showToast('Thank you! Feedback submitted.')
      setCreateOpen(false)
      await load()
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setCreating(false)
    }
  }

  function openEdit(item) {
    setEditTarget(item)
    setEditForm({
      ratingscore: item.ratingscore || 5,
      comments: item.comments || '',
      feedbackdate: item.feedbackdate || '',
    })
    setEditError('')
  }

  async function handleEdit(e) {
    e.preventDefault()
    setEditError('')

    if (!editForm.ratingscore || editForm.ratingscore < 1 || editForm.ratingscore > 5) {
      return setEditError('Rating must be between 1 and 5 stars.')
    }
    if (!editForm.comments.trim()) return setEditError('Comments are required.')

    setEditing(true)
    try {
      const payload = {
        ratingscore: Number(editForm.ratingscore),
        comments: editForm.comments.trim(),
      }
      if (editForm.feedbackdate) payload.feedbackdate = editForm.feedbackdate
      await feedbackApi.update(editTarget.id, payload)
      showToast(`Updated feedback #${editTarget.id}.`)
      setEditTarget(null)
      await load()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setEditing(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await feedbackApi.remove(deleteTarget.id)
      showToast('Feedback deleted.')
      setDeleteTarget(null)
      await load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <LoadingState message="Loading your feedback..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>My Feedback</h2>
          <p className="muted">Rate your trips and bookings and share comments.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreate}
          disabled={!canCreate}
        >
          + Give Feedback
        </button>
      </div>

      {!canCreate && (
        <div className="alert alert-info">
          You need at least one booking and one trip before submitting feedback.
        </div>
      )}

      <section className="card">
        {myFeedbacks.length === 0 ? (
          <EmptyState
            title="No feedback submitted yet"
            description="Share how your trip went once you have a booking and trip."
            action={
              canCreate && (
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                  Give Feedback
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Trip</th>
                  <th>Rating</th>
                  <th>Comments</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {myFeedbacks.map((f) => {
                  const booking = bookingMap.get(f.bookingid)
                  const vehicle = booking ? vehicleMap.get(booking.vehicleid) : null
                  const trip = tripMap.get(f.tripid)
                  return (
                    <tr key={f.id}>
                      <td>
                        <div>
                          <strong>Booking #{f.bookingid}</strong>
                          <div className="cell-sub">
                            {vehicle ? vehicle.vehicleName : booking?.bookingDate || ''}
                          </div>
                        </div>
                      </td>
                      <td>
                        {trip ? (
                          <div>
                            <strong>{trip.title}</strong>
                            <div className="cell-sub">{trip.routeDetails}</div>
                          </div>
                        ) : (
                          `Trip #${f.tripid}`
                        )}
                      </td>
                      <td>
                        <StarRatingDisplay score={f.ratingscore} />
                      </td>
                      <td>{f.comments}</td>
                      <td>{f.feedbackdate || '—'}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => openEdit(f)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setDeleteTarget(f)}
                          >
                            Delete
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

      <Modal open={createOpen} title="Give Feedback" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="fb-booking">Booking</label>
            <select
              id="fb-booking"
              value={createForm.bookingid}
              onChange={(e) => setCreateForm({ ...createForm, bookingid: e.target.value })}
              required
            >
              <option value="">Select booking...</option>
              {myBookings.map((b) => {
                const vehicle = vehicleMap.get(b.vehicleid)
                return (
                  <option key={b.id} value={b.id}>
                    #{b.id} — {vehicle ? vehicle.vehicleName : `Vehicle #${b.vehicleid}`} (
                    {b.bookingDate})
                  </option>
                )
              })}
            </select>
          </div>

          <div className="field">
            <label htmlFor="fb-trip">Trip</label>
            <select
              id="fb-trip"
              value={createForm.tripid}
              onChange={(e) => setCreateForm({ ...createForm, tripid: e.target.value })}
              required
            >
              <option value="">Select trip...</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} — {t.routeDetails}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Rating</label>
            <StarRatingInput
              value={createForm.ratingscore}
              onChange={(score) => setCreateForm({ ...createForm, ratingscore: score })}
            />
          </div>

          <div className="field">
            <label htmlFor="fb-comments">Comments</label>
            <textarea
              id="fb-comments"
              rows="3"
              placeholder="How was the vehicle and ride experience?"
              value={createForm.comments}
              onChange={(e) => setCreateForm({ ...createForm, comments: e.target.value })}
              required
            />
          </div>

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
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        title={editTarget ? `Edit Feedback #${editTarget.id}` : 'Edit Feedback'}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleEdit} className="form-stack" noValidate>
          <div className="field">
            <label>Rating</label>
            <StarRatingInput
              value={editForm.ratingscore}
              onChange={(score) => setEditForm({ ...editForm, ratingscore: score })}
            />
          </div>

          <div className="field">
            <label htmlFor="edit-fb-comments">Comments</label>
            <textarea
              id="edit-fb-comments"
              rows="3"
              value={editForm.comments}
              onChange={(e) => setEditForm({ ...editForm, comments: e.target.value })}
              required
            />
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Feedback"
        message="Are you sure you want to delete this feedback entry?"
        confirmLabel="Delete Feedback"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
