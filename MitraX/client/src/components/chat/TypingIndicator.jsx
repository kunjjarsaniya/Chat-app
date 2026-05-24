import { motion } from 'framer-motion';

const TypingIndicator = ({ username }) => {
  return (
    <div className="flex items-center gap-3 px-1 py-1">
      <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-2xl bg-surface border border-border shadow-sm relative">
        {/* Visual Tail for typing bubble */}
        <div className="absolute top-0 -left-1.5 w-3 h-3 text-surface">
          <svg viewBox="0 0 12 12" className="w-full h-full" fill="currentColor">
            <path d="M12 0 C 8 0, 4 2, 0 12 L 0 0 Z" />
          </svg>
          <svg viewBox="0 0 12 12" className="absolute top-0 left-0 w-full h-full text-border/60" fill="none" stroke="currentColor" strokeWidth="0.5">
            <path d="M12 0 C 8 0, 4 2, 0 12 L 0 0 Z" />
          </svg>
        </div>

        <div className="flex gap-1">
          {[0, 0.15, 0.3].map((delay) => (
            <motion.span
              key={delay}
              className="w-1.5 h-1.5 bg-brand rounded-full"
              animate={{ 
                scale: [1, 1.3, 1],
                opacity: [0.4, 1, 0.4] 
              }}
              transition={{ 
                duration: 1.2, 
                repeat: Infinity, 
                delay,
                ease: "easeInOut" 
              }}
            />
          ))}
        </div>
      </div>
      {username && (
        <span className="text-[11px] font-medium text-text-tertiary italic">
          {username} typing
        </span>
      )}
    </div>
  );
};

export default TypingIndicator;
