import React from 'react';
import { motion } from 'framer-motion';

const AuthLayout = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen w-full flex bg-background-primary overflow-hidden">
      {/* Left Pane - Graphic/Branding */}
      <motion.div 
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="hidden lg:flex flex-1 bg-background-secondary flex-col items-center justify-center p-12 relative"
      >
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden opacity-20 pointer-events-none">
          <div className="absolute -top-[20%] -left-[10%] w-[70%] h-[70%] rounded-full bg-brand-accent blur-3xl mix-blend-multiply"></div>
          <div className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] rounded-full bg-brand blur-3xl mix-blend-multiply"></div>
        </div>

        <div className="relative z-10 max-w-lg text-center">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="w-24 h-24 bg-brand text-white rounded-3xl flex items-center justify-center mx-auto mb-8 text-4xl font-bold shadow-xl shadow-brand/20"
          >
            MX
          </motion.div>
          <h1 className="text-4xl font-bold text-brand mb-4">{title}</h1>
          <p className="text-text-secondary text-lg leading-relaxed">
            {subtitle}
          </p>
        </div>
      </motion.div>

      {/* Right Pane - Form */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-12 lg:px-24 bg-white relative">
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="w-full max-w-md mx-auto"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
};

export default AuthLayout;
