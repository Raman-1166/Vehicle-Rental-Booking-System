import { useCallback, useEffect, useState } from 'react'
import { customersApi } from '../api/client'
import { ErrorState, LoadingState } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { validateEmail, validateMobile } from '../utils/validators'

export function ProfilePage() {
  const { user, setUser, updateProfile } = useAuth()
  const { showToast } = useToast()

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    mobile: String(user?.mobile ?? ''),
  })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setLoadError('')
    try {
      const fresh = await customersApi.getById(user.id)
      if (fresh) {
        setUser(fresh)
        setForm({
          name: fresh.name || '',
          email: fresh.email || '',
          mobile: String(fresh.mobile ?? ''),
        })
      }
    } catch (err) {
      setLoadError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user?.id, setUser])

  useEffect(() => {
    load()
  }, [load])

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    if (!form.name.trim()) return setFormError('Name is required.')
    const emailErr = validateEmail(form.email)
    if (emailErr) return setFormError(emailErr)
    const mobileErr = validateMobile(form.mobile)
    if (mobileErr) return setFormError(mobileErr)

    setSaving(true)
    try {
      await updateProfile(form)
      showToast('Profile updated successfully.')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState message="Loading profile..." />
  if (loadError) return <ErrorState message={loadError} onRetry={load} />

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>My Profile</h2>
          <p className="muted">View and update your customer contact details.</p>
        </div>
      </div>

      <div className="profile-grid">
        <section className="card">
          <h3>Account Summary</h3>
          <dl className="detail-list">
            <div>
              <dt>Customer ID</dt>
              <dd>#{user.id}</dd>
            </div>
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Mobile</dt>
              <dd>{user.mobile}</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <h3>Edit Profile</h3>
          <form onSubmit={handleSubmit} className="form-stack" noValidate>
            <div className="field">
              <label htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="profile-email">Email</label>
              <input
                id="profile-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="profile-mobile">Mobile Number</label>
              <input
                id="profile-mobile"
                inputMode="numeric"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                required
              />
            </div>

            {formError && (
              <div className="alert alert-error" role="alert">
                {formError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
