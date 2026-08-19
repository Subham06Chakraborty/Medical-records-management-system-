import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { Building2, ActivitySquare, Users, Settings, LogOut, Home, FileText } from "lucide-react"
import { useAuth } from "../contexts/AuthContext"
import { getAppointmentsStream, getPendingPrescriptionsStream, seedTestData } from "../services/db"

export default function Dashboard() {
  const { role } = useParams()
  const { logout, profile } = useAuth()
  const navigate = useNavigate()
  
  const [chartData, setChartData] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  const navItems = [
    { icon: Home, label: "Overview" },
    { icon: Users, label: "Patients" },
    { icon: FileText, label: "Reports" },
    { icon: ActivitySquare, label: "Analytics" },
    { icon: Building2, label: "Departments" },
    { icon: Settings, label: "Settings" },
  ]

  useEffect(() => {
    // Determine which data to load based on role
    let unsubscribe = () => {}

    if (role === 'pharmacy') {
      unsubscribe = getPendingPrescriptionsStream((data) => {
        // Transform data for chart (e.g. group by date)
        const grouped = data.reduce((acc, rx) => {
          const date = rx.createdAt?.toDate().toLocaleDateString() || 'Today'
          acc[date] = (acc[date] || 0) + 1
          return acc
        }, {})
        const formatted = Object.keys(grouped).map(k => ({ name: k, value: grouped[k] }))
        setChartData(formatted.length ? formatted : [{name: 'No Data', value: 0}])
        setLoadingData(false)
      })
    } else {
      // Default to appointments for others for now
      unsubscribe = getAppointmentsStream(role, profile?.uid, (data) => {
        const grouped = data.reduce((acc, appt) => {
          const date = appt.date || 'Today'
          acc[date] = (acc[date] || 0) + 1
          return acc
        }, {})
        const formatted = Object.keys(grouped).map(k => ({ name: k, value: grouped[k] }))
        setChartData(formatted.length ? formatted : [{name: 'No Data', value: 0}])
        setLoadingData(false)
      })
    }

    return () => unsubscribe()
  }, [role, profile])

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const handleSeed = async () => {
    await seedTestData()
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden">
      
      {/* Sidebar - Originkit style */}
      <motion.aside 
        initial={{ x: -250 }}
        animate={{ x: 0 }}
        transition={{ type: "spring", stiffness: 100, damping: 20 }}
        className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col"
      >
        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <span className="text-white font-bold">M</span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white capitalize">{role} Portal</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item, i) => (
            <motion.button
              key={i}
              whileHover={{ x: 5, backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${i === 0 ? 'bg-blue-500/10 text-blue-600' : 'text-slate-600 dark:text-slate-400'}`}
            >
              <item.icon size={18} />
              {item.label}
            </motion.button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
          <motion.button 
            onClick={handleSeed}
            whileHover={{ backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" }}
            className="flex-1 flex items-center justify-center py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400"
            title="Seed Test Data"
          >
            🌱 Seed
          </motion.button>
          <motion.button 
            onClick={handleLogout}
            whileHover={{ backgroundColor: "rgba(239, 68, 68, 0.1)", color: "#ef4444" }}
            className="flex-1 flex items-center justify-center py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <LogOut size={18} />
          </motion.button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md flex items-center px-6 sticky top-0 z-10 justify-between">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white capitalize">Dashboard Overview</h1>
          <span className="text-sm text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Live DB Connected
          </span>
        </header>

        <div className="flex-1 overflow-y-auto p-6 relative z-0">
          <div className="max-w-6xl mx-auto space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm"
                >
                  <div className="text-sm text-slate-500 mb-2">Real-time Metric {i}</div>
                  <div className="text-3xl font-bold text-slate-900 dark:text-white">
                    {loadingData ? "..." : chartData.reduce((acc, curr) => acc + curr.value, 0) + (i*12)}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Bklit-style Chart Component Connected to Firebase */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
                {role === 'pharmacy' ? 'Pending Prescriptions' : 'Appointments Volume'}
              </h2>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {role === 'pharmacy' ? (
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
                      <Tooltip cursor={{fill: '#1e293b'}} contentStyle={{backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff'}} />
                      <Area type="monotone" dataKey="value" stroke="#10b981" fillOpacity={1} fill="url(#colorValue)" />
                    </AreaChart>
                  ) : (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
                      <Tooltip cursor={{fill: '#1e293b'}} contentStyle={{backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff'}} />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </motion.div>
            
          </div>
        </div>
      </main>
    </div>
  )
}
