import { useCallback, useEffect, useState } from 'react'
import { driversApi, tripsApi, vehiclesApi } from '../api/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import { useToast } from '../context/ToastContext'

export function TripsPage() {
  const { showToast } = useToast()

  const [trips, setTrips] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    title: '',
    routeDetails: '',
    vehicleid: '',
    driverid: '',
  })
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({ title: '', routeDetails: '', duedate: '' })
  const [editError, setEditError] = useState('')
  const [editing, setEditing] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [allTrips, allVehicles, allDrivers] = await Promise.all([
        tripsApi.getAll(),
        vehiclesApi.getAll(),
        driversApi.getAll(),
      ])
      setTrips(allTrips)
      setVehicles(allVehicles)
      setDrivers(allDrivers)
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
  const driverMap = new Map(drivers.map((d) => [d.id, d]))

  function openCreate() {
    setCreateForm({
      title: '',
      routeDetails: '',
      vehicleid: vehicles[0] ? String(vehicles[0].id) : '',
      driverid: drivers[0] ? String(drivers[0].id) : '',
    })
    setCreateError('')
    setCreateOpen(true)
  }

  async function handleCreate(e) {
    e.preventDefault()
    setCreateError('')

    if (!createForm.title.trim()) return setCreateError('Trip title is required.')
    if (!createForm.routeDetails.trim()) return setCreateError('Route details are required.')
    if (!createForm.vehicleid) return setCreateError('Please select a vehicle.')
    if (!createForm.driverid) return setCreateError('Please select a driver.')

    setCreating(true)
    try {
      const created = await tripsApi.create(createForm.driverid, createForm.vehicleid, {
        title: createForm.title.trim(),
        routeDetails: createForm.routeDetails.trim(),
      })
      showToast(`Created trip "${created.title}".`)
      setCreateOpen(false)
      await load()
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setCreating(false)
    }
  }

  function openEdit(trip) {
    setEditTarget(trip)
    setEditForm({
      title: trip.title || '',
      routeDetails: trip.routeDetails || '',
      duedate: trip.duedate || '',
    })
    setEditError('')
  }

  async function handleEdit(e) {
    e.preventDefault()
    setEditError('')

    if (!editForm.title.trim()) return setEditError('Trip title is required.')
    if (!editForm.routeDetails.trim()) return setEditError('Route details are required.')

    setEditing(true)
    try {
      const payload = {
        title: editForm.title.trim(),
        routeDetails: editForm.routeDetails.trim(),
      }
      if (editForm.duedate) payload.duedate = editForm.duedate
      await tripsApi.update(editTarget.id, payload)
      showToast(`Updated trip "${payload.title}".`)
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
      await tripsApi.remove(deleteTarget.id)
      showToast(`Deleted trip "${deleteTarget.title}".`)
      setDeleteTarget(null)
      await load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <LoadingState message="Loading trips..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const canCreate = vehicles.length > 0 && drivers.length > 0

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Trips</h2>
          <p className="muted">Coordinate trips by assigning a vehicle and a driver.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreate}
          disabled={!canCreate}
        >
          + Create Trip
        </button>
      </div>

      {!canCreate && (
        <div className="alert alert-info">
          Add at least one vehicle and one driver before creating a trip.
        </div>
      )}

      <section className="card">
        {trips.length === 0 ? (
          <EmptyState
            title="No trips scheduled"
            description="Create a trip to assign a vehicle and driver to a route."
            action={
              canCreate && (
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                  Create Trip
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Route Details</th>
                  <th>Vehicle</th>
                  <th>Driver</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((t) => {
                  const vehicle = vehicleMap.get(t.vehicleid)
                  const driver = driverMap.get(t.driverid)
                  return (
                    <tr key={t.id}>
                      <td>#{t.id}</td>
                      <td>
                        <strong>{t.title}</strong>
                      </td>
                      <td>{t.routeDetails}</td>
                      <td>
                        {vehicle ? (
                          <div>
                            <strong>{vehicle.vehicleName}</strong>
                            <div className="cell-sub">{vehicle.model}</div>
                          </div>
                        ) : (
                          `Vehicle #${t.vehicleid}`
                        )}
                      </td>
                      <td>
                        {driver ? (
                          <div>
                            <strong>{driver.name}</strong>
                            <div className="cell-sub">{driver.specialization}</div>
                          </div>
                        ) : (
                          `Driver #${t.driverid}`
                        )}
                      </td>
                      <td>{t.duedate || '—'}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => openEdit(t)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setDeleteTarget(t)}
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

      <Modal open={createOpen} title="Create Trip" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="trip-title">Title</label>
            <input
              id="trip-title"
              placeholder="Airport Transfer"
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="trip-route">Route Details</label>
            <input
              id="trip-route"
              placeholder="Downtown Hub → Terminal 2"
              value={createForm.routeDetails}
              onChange={(e) => setCreateForm({ ...createForm, routeDetails: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="trip-vehicle">Vehicle</label>
            <select
              id="trip-vehicle"
              value={createForm.vehicleid}
              onChange={(e) => setCreateForm({ ...createForm, vehicleid: e.target.value })}
              required
            >
              <option value="">Select a vehicle...</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vehicleName} — {v.model}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="trip-driver">Driver</label>
            <select
              id="trip-driver"
              value={createForm.driverid}
              onChange={(e) => setCreateForm({ ...createForm, driverid: e.target.value })}
              required
            >
              <option value="">Select a driver...</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.specialization})
                </option>
              ))}
            </select>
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
              {creating ? 'Creating...' : 'Create Trip'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        title={editTarget ? `Edit Trip #${editTarget.id}` : 'Edit Trip'}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleEdit} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="edit-trip-title">Title</label>
            <input
              id="edit-trip-title"
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="edit-trip-route">Route Details</label>
            <input
              id="edit-trip-route"
              value={editForm.routeDetails}
              onChange={(e) => setEditForm({ ...editForm, routeDetails: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="edit-trip-date">Date</label>
            <input
              id="edit-trip-date"
              type="date"
              value={editForm.duedate}
              onChange={(e) => setEditForm({ ...editForm, duedate: e.target.value })}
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
        title="Delete Trip"
        message={
          deleteTarget
            ? `Are you sure you want to delete trip "${deleteTarget.title}"?`
            : ''
        }
        confirmLabel="Delete Trip"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
