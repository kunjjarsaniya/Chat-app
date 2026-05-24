import { MessageCircle, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const WelcomePlaceholder = () => {
  return (
    <div className="flex-1 h-full flex flex-col items-center justify-center bg-background-primary p-8 select-none relative overflow-hidden [background-image:linear-gradient(rgba(18,52,45,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(18,52,45,0.02)_1px,transparent_1px)] [background-size:32px_32px]">
      {/* Decorative gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-brand-soft/10 via-transparent to-brand-accent/5 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="max-w-md text-center z-10 flex flex-col items-center"
      >
        <div className="w-20 h-20 bg-brand text-white rounded-3xl flex items-center justify-center mb-6 shadow-soft shadow-brand/20 relative">
          <MessageCircle size={36} />
          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-brand-accent"></span>
          </span>
        </div>

        <h2 className="text-2xl font-bold text-text-primary tracking-tight mb-2">MitraX Web</h2>
        <p className="text-sm text-text-secondary mb-8 leading-relaxed max-w-sm">
          Send and receive messages instantly. Real-time updates, media attachments, audio recording, and customizable reactions.
        </p>

        <div className="flex items-center gap-1.5 text-xs text-text-tertiary font-medium bg-surface/60 border border-border/40 px-4 py-2 rounded-full shadow-sm">
          <ShieldCheck size={14} className="text-brand-accent" />
          <span>End-to-end secure messaging</span>
        </div>
      </motion.div>
    </div>
  );
};

export default WelcomePlaceholder;
