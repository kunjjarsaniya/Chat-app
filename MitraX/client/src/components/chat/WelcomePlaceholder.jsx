import { MessageCircle, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const WelcomePlaceholder = () => {
  return (
    <div className="relative flex h-full flex-1 select-none flex-col items-center justify-center overflow-hidden bg-background-primary p-8 [background-image:linear-gradient(rgba(18,52,45,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(18,52,45,0.025)_1px,transparent_1px)] [background-size:32px_32px]">
      {/* Decorative gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-brand-soft/10 via-transparent to-brand-accent/5 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="z-10 flex max-w-md flex-col items-center text-center"
      >
        <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-brand text-white shadow-soft shadow-brand/20">
          <MessageCircle size={36} />
          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-brand-accent"></span>
          </span>
        </div>

        <h2 className="mb-2 text-2xl font-bold tracking-tight text-text-primary">MitraX Web</h2>
        <p className="mb-8 max-w-sm text-sm leading-relaxed text-text-secondary">
          Send and receive messages instantly. Real-time updates, media attachments, audio recording, and customizable reactions.
        </p>

        <div className="status-pill">
          <ShieldCheck size={14} className="text-brand-accent" />
          <span>End-to-end secure messaging</span>
        </div>
      </motion.div>
    </div>
  );
};

export default WelcomePlaceholder;
