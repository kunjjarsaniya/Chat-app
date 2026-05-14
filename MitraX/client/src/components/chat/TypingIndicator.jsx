import React from 'react';
import { motion } from 'framer-motion';

const TypingIndicator = ({ username }) => {
  return (
    <div className="flex items-center gap-2 px-4 py-1.5">
      <div className="flex items-center gap-1">
        <motion.span
          className="w-1.5 h-1.5 bg-text-tertiary rounded-full"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
        />
        <motion.span
          className="w-1.5 h-1.5 bg-text-tertiary rounded-full"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
        />
        <motion.span
          className="w-1.5 h-1.5 bg-text-tertiary rounded-full"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
        />
      </div>
      {username && (
        <span className="text-xs text-text-tertiary">{username} is typing...</span>
      )}
    </div>
  );
};

export default TypingIndicator;
