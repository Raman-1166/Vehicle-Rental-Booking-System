import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  bookingsApi,
  driversApi,
  feedbackApi,
  paymentsApi,
  tripsApi,
  vehiclesApi,
} from '../api/client'
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../utils/validators'

export function DashboardPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [warnings, setWarnings] = useState([])
  const [data, setData] = useState({
    vehicles: [],
    drivers: [],
    bookings: [],
    payments: [],
    trips: [],
    feedbacks: [],
  })

  const load = useCallback(async () => {
    setLoading(true)
    const keys = ['vehicles', 'drivers', 'bookings', 'payments', 'trips', 'feedbacks']
    const results = await Promise.allSettled([
      vehiclesApi.getAll(),
      driversApi.getAll(),
      bookingsApi.getAll(),
      paymentsApi.getAll(),
      tripsApi.getAll(),
      feedbackApi.getAll(),
    ])

    const nextData = {}
    const errs = []
    results.forEach((res, idx) => {
      const key = keys[idx]
      if (res.status === 'fulfilled') {
        nextData[key] = res.value || []
      } else {
        nextData[key] = []
        errs.push(`${key}: ${res.reason?.message || 'failed to load'}`)
      }
    })

    setData(nextData)
    setWarnings(errs)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <LoadingState message="Loading dashboard overview..." />

  const myBookings = data.bookings.filter((b) => b.customerid === user.id)
  const myPayments = data.payments.filter((p) => p.customerid === user.id)
  const myFeedbacks = data.feedbacks.filter((f) => f.customerid === user.id)
  const paidBookingIds = new Set(
    myPayments
      .filter((p) => String(p.status).toUpperCase() === 'PAID')
      .map((p) => p.bookingid),
  )
  const pendingPaymentsCount = myPayments.filter(
    (p) => String(p.status).toUpperCase() === 'PENDING',
  ).length
  const unpaidBookings = myBookings.filter(
    (b) => String(b.status).toUpperCase() !== 'CANCELLED' && !paidBookingIds.has(b.id),
  )
  const totalSpent = myPayments
    .filter((p) => String(p.status).toUpperCase() === 'PAID')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  const vehicleMap = new Map(data.vehicles.map((v) => [v.id, v]))
  const recentBookings = [...myBookings].sort((a, b) => b.id - a.id).slice(0, 5)

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Welcome back, {user.name}</h2>
          <p className="muted">Overview of your rentals, fleet availability, and recent activity.</p>
        </div>
        <Link to="/vehicles" className="btn btn-primary">
          Browse Vehicles
        </Link>
      </div>

      {warnings.length > 0 && (
        <ErrorState
          message={`Some services did not respond: ${warnings.join(' | ')}`}
          onRetry={load}
        />
      )}

      <section className="stats-grid" aria-label="System summary">
        <Link to="/vehicles" className="stat-card card">
          <span className="stat-label">Vehicles Available</span>
          <strong className="stat-value">{data.vehicles.length}</strong>
          <span className="stat-sub">Manage fleet & book now</span>
        </Link>

        <Link to="/bookings" className="stat-card card">
          <span className="stat-label">My Bookings</span>
          <strong className="stat-value">{myBookings.length}</strong>
          <span className="stat-sub">{unpaidBookings.length} awaiting payment</span>
        </Link>

        <Link to="/payments" className="stat-card card">
          <span className="stat-label">My Payments</span>
          <strong className="stat-value">{myPayments.length}</strong>
          <span className="stat-sub">
            {pendingPaymentsCount > 0
              ? `${pendingPaymentsCount} pending · Paid: ${formatCurrency(totalSpent)}`
              : `Total paid: ${formatCurrency(totalSpent)}`}
          </span>
        </Link>

        <Link to="/drivers" className="stat-card card">
          <span className="stat-label">Drivers</span>
          <strong className="stat-value">{data.drivers.length}</strong>
          <span className="stat-sub">Active roster</span>
        </Link>

        <Link to="/trips" className="stat-card card">
          <span className="stat-label">Trips</span>
          <strong className="stat-value">{data.trips.length}</strong>
          <span className="stat-sub">Scheduled routes</span>
        </Link>

        <Link to="/feedback" className="stat-card card">
          <span className="stat-label">My Feedback</span>
          <strong className="stat-value">{myFeedbacks.length}</strong>
          <span className="stat-sub">Reviews submitted</span>
        </Link>
      </section>

      <section className="card">
        <div className="section-header">
          <div>
            <h3>Recent Bookings</h3>
            <p className="muted">Your latest 5 rental bookings</p>
          </div>
          <Link to="/bookings" className="btn btn-secondary">
            View All Bookings
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Book a vehicle from the Vehicles page to see your rental history here."
            action={
              <Link to="/vehicles" className="btn btn-primary">
                Book a Vehicle
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Vehicle</th>
                  <th>Date</th>
                  <th>Days</th>
                  <th>Est. Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => {
                  const vehicle = vehicleMap.get(booking.vehicleid)
                  const total = vehicle ? vehicle.dailyFee * booking.durationDays : null
                  return (
                    <tr key={booking.id}>
                      <td>#{booking.id}</td>
                      <td>
                        {vehicle ? (
                          <div>
                            <strong>{vehicle.vehicleName}</strong>
                            <div className="cell-sub">{vehicle.model}</div>
                          </div>
                        ) : (
                          `Vehicle #${booking.vehicleid}`
                        )}
                      </td>
                      <td>{booking.bookingDate || '—'}</td>
                      <td>{booking.durationDays}</td>
                      <td>{formatCurrency(total)}</td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
