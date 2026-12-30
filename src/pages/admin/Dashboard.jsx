import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Calendar, Users, FileText, Inbox, ArrowRight, Plus } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { useTheme } from '../../context/ThemeContext'
import { supabase } from '../../services/supabase'

// The boolean column in `coverage_requests` that becomes true when a request is ticked.
// Change this to match your table.
const COVERAGE_TICK_COLUMN = 'is_read'

const countRows = (table) => supabase.from(table).select('id', { count: 'exact', head: true })

const StatCard = ({ label, value, icon: Icon, to, color = '#C8A96E', isDark }) => (
  <Link to={to} className="block">
    <motion.div
      whileHover={{ y: -2 }}
      className={`p-6 border transition-colors cursor-pointer ${isDark ? 'bg-[#111] border-gray-800 hover:border-gray-600' : 'bg-white border-gray-200 hover:border-gray-400'}`}
    >
      <div className="flex items-start justify-between mb-4">
        <Icon size={20} style={{ color }} />
        <ArrowRight size={14} className={isDark ? 'text-gray-600' : 'text-gray-300'} />
      </div>
      <div className={`font-condensed text-4xl mb-1 ${isDark ? 'text-white' : 'text-raw-ink'}`}>{value}</div>
      <div className={`font-oswald text-xs tracking-widest uppercase ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{label}</div>
    </motion.div>
  </Link>
)

export default function Dashboard() {
  const { isDark } = useTheme()
  // null = not loaded or failed, shown as a dash rather than a misleading 0
  const [stats, setStats] = useState({ events: null, coverage: null, applications: null, users: null })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const results = await Promise.all([
          countRows('events'),
          // counts unticked rows, including ones where the column is still empty
          countRows('coverage_requests').not(COVERAGE_TICK_COLUMN, 'is', true),
          countRows('applications'),
          countRows('profiles'),
        ])
        results.forEach(({ error }) => error && console.error('Dashboard count failed:', error))
        const [events, coverage, applications, users] = results.map(({ count, error }) => (error ? null : count))
        setStats({ events, coverage, applications, users })
      } catch (error) {
        console.error('Dashboard count failed:', error)
      }
    }
    fetchStats()
  }, [])

  const cards = [
    { label: 'Total Events', value: stats.events, icon: Calendar, to: '/admin/events', action: { label: 'Add Event', to: '/admin/events' } },
    { label: 'New Coverage Requests', value: stats.coverage, icon: Inbox, to: '/admin/coverage' },
    { label: 'Applications', value: stats.applications, icon: FileText, to: '/admin/applications' },
    { label: 'Registered Users', value: stats.users, icon: Users, to: '/admin/users' },
  ]

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <p className="section-eyebrow mb-1">Control Panel</p>
          <h1 className={`font-display text-4xl font-bold ${isDark ? 'text-white' : 'text-raw-ink'}`}>Dashboard</h1>
          <p className={`font-serif text-sm italic mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            RAW Vision Media · Admin Overview
          </p>
        </div>

        {/* Stats Grid */}
        <div>
          <p className={`font-oswald text-xs tracking-widest uppercase mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Overview</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {cards.map(({ action, ...card }, i) => (
              <motion.div key={card.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <StatCard {...card} value={card.value ?? '—'} isDark={isDark} />
                {action && (
                  <Link
                    to={action.to}
                    className={`mt-2 flex items-center justify-center gap-2 p-3 border font-oswald text-xs tracking-widest uppercase transition-colors ${isDark ? 'bg-[#111] border-gray-800 text-gray-300 hover:border-raw-accent hover:text-white' : 'bg-white border-gray-200 text-gray-600 hover:border-raw-ink hover:text-raw-ink'}`}
                  >
                    <Plus size={14} className="text-raw-accent" />
                    {action.label}
                  </Link>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}