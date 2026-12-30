import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, X, Check } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { useTheme } from '../../context/ThemeContext'
import { formService } from '../../services/formService'
import { formatDateShort } from '../../utils/helpers'

const formatTime = t => {
  if (!t) return ''
  const [h, m] = String(t).split(':')
  const hr = Number(h)
  return Number.isNaN(hr) ? t : `${hr % 12 || 12}:${m} ${hr < 12 ? 'AM' : 'PM'}`
}

export default function CoverageAdmin() {
  const { isDark } = useTheme()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [showCovered, setShowCovered] = useState(false)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    formService.getCoverageRequests()
      .then(d => setRequests(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const pendingCount = requests.filter(r => !r.is_covered).length
  const coveredCount = requests.length - pendingCount
  const visible = showCovered ? requests : requests.filter(r => !r.is_covered)

  const toggleCovered = async req => {
    const next = !req.is_covered
    setBusyId(req.id)
    try {
      await formService.setCoverageCovered(req.id, next)
      setRequests(prev => prev.map(r => (r.id === req.id ? { ...r, is_covered: next } : r)))
      return true
    } catch (err) {
      alert(err.message || 'Could not update. Please try again.')
      return false
    } finally {
      setBusyId(null)
    }
  }

  const cardBg = isDark ? 'bg-[#111] border-gray-800' : 'bg-white border-gray-200'
  const modalBg = isDark ? 'bg-[#111] text-white border-gray-800' : 'bg-white text-raw-ink border-gray-200'

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="section-eyebrow mb-1">Incoming</p>
            <h1 className={`font-display text-3xl font-bold ${isDark ? 'text-white' : 'text-raw-ink'}`}>Coverage Requests</h1>
            <p className={`font-serif text-sm italic mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{pendingCount} pending requests</p>
          </div>
          {coveredCount > 0 && (
            <button
              onClick={() => setShowCovered(s => !s)}
              className={`font-oswald text-xs tracking-widest uppercase px-3 py-2 border transition-colors ${isDark ? 'border-gray-700 text-gray-400 hover:text-white' : 'border-gray-300 text-gray-500 hover:text-raw-ink'}`}
            >
              {showCovered ? 'Hide' : 'Show'} covered ({coveredCount})
            </button>
          )}
        </div>

        <div className={`border ${cardBg}`}>
          <div className={`hidden md:grid grid-cols-12 gap-4 px-5 py-3 border-b font-oswald text-xs tracking-widest uppercase ${isDark ? 'border-gray-800 text-gray-500' : 'border-gray-200 text-gray-400'}`}>
            <span className="col-span-1">Done</span>
            <span className="col-span-3">Event</span>
            <span className="col-span-3">Committee</span>
            <span className="col-span-2">Coverage</span>
            <span className="col-span-2">Date</span>
            <span className="col-span-1 text-right">View</span>
          </div>

          {loading ? (
            <div className="py-10 text-center"><div className={`font-condensed text-xl animate-pulse ${isDark ? 'text-gray-600' : 'text-gray-300'}`}>Loading...</div></div>
          ) : visible.length === 0 ? (
            <div className="py-16 text-center px-4">
              <p className={`font-display text-lg italic ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {requests.length === 0 ? 'No coverage requests yet.' : 'All requests are covered.'}
              </p>
            </div>
          ) : visible.map((req, i) => (
            <motion.div key={req.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
              className={`flex items-start gap-3 px-4 py-4 border-b last:border-0 md:grid md:grid-cols-12 md:gap-4 md:items-center md:px-5 ${req.is_covered ? 'opacity-50' : ''} ${isDark ? 'border-gray-800 hover:bg-gray-900/40' : 'border-gray-100 hover:bg-gray-50'}`}>
              <div className="md:col-span-1">
                <button
                  onClick={() => toggleCovered(req)}
                  disabled={busyId === req.id}
                  aria-label={req.is_covered ? 'Mark as not covered' : 'Mark as covered'}
                  title={req.is_covered ? 'Mark as not covered' : 'Mark as covered'}
                  className={`w-6 h-6 border flex items-center justify-center flex-shrink-0 transition-colors disabled:opacity-50 ${req.is_covered ? 'bg-raw-accent border-raw-accent text-white' : isDark ? 'border-gray-600 hover:border-raw-accent' : 'border-gray-300 hover:border-raw-accent'}`}
                >
                  {req.is_covered && <Check size={14} />}
                </button>
              </div>

              <div className="flex-1 min-w-0 md:col-span-3">
                <p className={`font-display text-sm font-bold break-words ${isDark ? 'text-white' : 'text-raw-ink'}`}>{req.event_name}</p>
                <p className={`font-oswald text-[10px] tracking-wider break-words ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{req.venue}</p>
                {/* Mobile-only details */}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 md:hidden">
                  <span className="font-oswald text-[10px] tracking-widest uppercase px-2 py-0.5 bg-raw-accent/20 text-raw-accent">{req.coverage_type}</span>
                  <span className={`font-oswald text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {formatDateShort(req.date)}{req.event_time ? ` · ${formatTime(req.event_time)}` : ''}
                  </span>
                  <span className={`font-sans text-xs w-full ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{req.committee}</span>
                </div>
              </div>

              <p className={`hidden md:block md:col-span-3 font-sans text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{req.committee}</p>
              <span className="hidden md:block md:col-span-2">
                <span className="font-oswald text-[10px] tracking-widest uppercase px-2 py-0.5 bg-raw-accent/20 text-raw-accent">{req.coverage_type}</span>
              </span>
              <p className={`hidden md:block md:col-span-2 font-oswald text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{formatDateShort(req.date)}</p>

              <div className="md:col-span-1 flex justify-end">
                <button onClick={() => setSelected(req)} aria-label="View details" className={`p-1.5 ${isDark ? 'text-gray-500 hover:text-white' : 'text-gray-400 hover:text-raw-ink'}`}><Eye size={16} /></button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className={`${modalBg} w-full max-w-lg max-h-[85vh] overflow-y-auto border`}>
            <div className={`sticky top-0 px-5 sm:px-7 pt-6 pb-4 border-b ${isDark ? 'bg-[#111] border-gray-800' : 'bg-white border-gray-200'} flex justify-between gap-3`}>
              <div className="min-w-0">
                <h2 className={`font-display text-2xl font-bold break-words ${isDark ? 'text-white' : 'text-raw-ink'}`}>{selected.event_name}</h2>
                <p className={`font-oswald text-xs tracking-widest uppercase mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{selected.committee}</p>
              </div>
              <button onClick={() => setSelected(null)} aria-label="Close"><X size={18} className="text-gray-400" /></button>
            </div>
            <div className="px-5 sm:px-7 py-6 space-y-4">
              {[
                { label: 'Venue', value: selected.venue },
                { label: 'Event Date', value: formatDateShort(selected.date) },
                { label: 'Event Time', value: formatTime(selected.event_time) },
                { label: 'Coverage Type', value: selected.coverage_type },
                { label: 'Contact Person', value: selected.contact_person },
                { label: 'Contact Email', value: selected.email },
                { label: 'Contact Phone', value: selected.phone },
                { label: 'Expected Crowd', value: selected.expected_crowd },
              ].map(item => (
                <div key={item.label} className={`flex gap-4 py-2 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                  <span className={`font-oswald text-xs tracking-widest uppercase w-28 sm:w-32 flex-shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{item.label}</span>
                  <span className={`font-sans text-sm min-w-0 break-words ${isDark ? 'text-white' : 'text-raw-ink'}`}>{item.value || '—'}</span>
                </div>
              ))}
              {selected.description && (
                <div>
                  <p className={`font-oswald text-xs tracking-widest uppercase mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Description</p>
                  <p className={`font-serif text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{selected.description}</p>
                </div>
              )}
              {selected.special_requirements && (
                <div>
                  <p className={`font-oswald text-xs tracking-widest uppercase mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Special Requirements</p>
                  <p className={`font-serif text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{selected.special_requirements}</p>
                </div>
              )}
              <button
                onClick={async () => { if (await toggleCovered(selected)) setSelected(null) }}
                disabled={busyId === selected.id}
                className="btn-primary w-full justify-center"
              >
                {selected.is_covered ? 'Mark as not covered' : 'Mark as covered'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}