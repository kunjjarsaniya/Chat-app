import { motion } from 'framer-motion';

const AuthLayout = ({ children, title, subtitle }) => {
  return (
    <div className="auth-shell">
      <motion.div 
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="relative hidden overflow-hidden rounded-2xl bg-brand p-10 text-white shadow-soft lg:flex lg:flex-col lg:justify-between xl:p-12"
      >
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(16,185,129,0.42),transparent_42%),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(0deg,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:auto,48px_48px,48px_48px]" />
        </div>

        <div className="relative z-10">
          <motion.div 
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.06, duration: 0.16 }}
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-xl font-bold shadow-card backdrop-blur-xl"
          >
            MX
          </motion.div>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="mb-4 text-4xl font-bold leading-tight text-white xl:text-5xl">{title}</h1>
          <p className="text-base leading-relaxed text-white/72 xl:text-lg">
            {subtitle}
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3 text-xs font-medium text-white/70">
          <span className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center">Private</span>
          <span className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center">Fast</span>
          <span className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center">Connected</span>
        </div>
      </motion.div>

      <div className="flex min-h-[calc(100vh-3rem)] flex-col justify-center lg:min-h-[calc(100vh-3rem)] lg:px-10 xl:px-16">
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="glass-panel mx-auto w-full max-w-md rounded-2xl p-5 sm:p-7 lg:p-8"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
};

export default AuthLayout;
