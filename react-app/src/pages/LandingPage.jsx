import { motion } from "framer-motion"
import { Building2, Pill, TestTubes, Stethoscope, Activity, CreditCard, Ambulance, Users, HeartPulse, ActivitySquare } from "lucide-react"

const roles = [
  { id: 'patient', name: 'Patient', icon: HeartPulse, desc: 'Book appointments & records', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  { id: 'doctor', name: 'Doctor', icon: Stethoscope, desc: 'Manage patients & consults', color: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' },
  { id: 'admin', name: 'Admin', icon: Building2, desc: 'Hospital management', color: 'bg-purple-500/10 text-purple-500 border-purple-500/20' },
  { id: 'pharmacy', name: 'Pharmacy', icon: Pill, desc: 'Medicines & dispensing', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
  { id: 'lab', name: 'Laboratory', icon: TestTubes, desc: 'Tests & lab results', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
  { id: 'radiology', name: 'Radiology', icon: ActivitySquare, desc: 'X-Ray, MRI & scans', color: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20' },
  { id: 'nurse', name: 'Nurse', icon: Activity, desc: 'Ward & patient care', color: 'bg-rose-500/10 text-rose-500 border-rose-500/20' },
  { id: 'billing', name: 'Billing', icon: CreditCard, desc: 'Invoices & payments', color: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' },
  { id: 'ambulance', name: 'Ambulance', icon: Ambulance, desc: 'Emergency dispatch', color: 'bg-red-500/10 text-red-500 border-red-500/20' },
  { id: 'reception', name: 'Reception', icon: Users, desc: 'Front desk & queue', color: 'bg-teal-500/10 text-teal-500 border-teal-500/20' },
]

export default function LandingPage() {
  const handleRoleSelect = (roleId) => {
    // Crucial requirement: open in new tab
    window.open(`/auth?role=${roleId}`, '_blank')
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background Aceternity-style grid/beams */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 text-center max-w-4xl mx-auto"
      >
        <div className="mb-12">
          <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="flex flex-col items-center justify-center space-y-6"
        >
          <div className="w-20 h-20 bg-slate-800/50 rounded-2xl flex items-center justify-center shadow-lg border border-slate-700/50 overflow-hidden">
            <img src="/logo.jpg" alt="MediVault Logo" className="w-full h-full object-cover mix-blend-screen" />
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-lg">
            Medi<span className="text-blue-500">Vault</span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            The complete medical ERP platform. Select your domain to continue.
            <br/>
            <span className="text-sm text-blue-400 mt-2 block">(Opens securely in a new tab)</span>
          </p>
          </motion.div>
        </div>

        {/* Originkit-style animated grid */}
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.05
              }
            }
          }}
          className="grid grid-cols-2 md:grid-cols-5 gap-4"
        >
          {roles.map((role) => {
            const Icon = role.icon
            return (
              <motion.button
                key={role.id}
                variants={{
                  hidden: { y: 20, opacity: 0 },
                  visible: { y: 0, opacity: 1 }
                }}
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleRoleSelect(role.id)}
                className={`p-6 rounded-2xl border bg-slate-900/50 backdrop-blur-sm text-left flex flex-col items-center justify-center text-center group cursor-pointer transition-colors hover:bg-slate-800/80 ${role.color}`}
              >
                <div className="mb-4 p-3 rounded-full bg-slate-950/50 group-hover:scale-110 transition-transform duration-300">
                  <Icon size={32} />
                </div>
                <h3 className="font-semibold text-slate-200 mb-1">{role.name}</h3>
                <p className="text-xs text-slate-500">{role.desc}</p>
              </motion.button>
            )
          })}
        </motion.div>
      </motion.div>
    </div>
  )
}
