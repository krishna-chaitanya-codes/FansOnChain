'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Wallet,
  Users,
  Shield,
  Heart,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  ArrowLeft,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { APP_VERSION_LABEL } from '@/lib/config/appVersion';

// Static content configuration - moved outside component to prevent recreation
const CONTENT = {
  fan: {
    icon: Heart,
    iconFill: 'fill-white',
    title: 'Fan Sign In',
    subtitle: 'Welcome back! Continue discovering amazing creators',
    activeButtonGradient: 'from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 shadow-pink-500/30',
    signInButtonGradient: 'from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 shadow-pink-500/30',
    quickAccess: ['Access your subscriptions', 'Continue watching', 'Message creators', 'View your library'],
  },
  creator: {
    icon: Sparkles,
    iconFill: '',
    title: 'Creator Sign In',
    subtitle: 'Welcome back! Continue building your community',
    activeButtonGradient: 'from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] shadow-purple-500/40',
    signInButtonGradient: 'from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] shadow-purple-500/40',
    quickAccess: ['Check your earnings', 'Upload new content', 'Engage with fans', 'View analytics'],
  },
};

// Validation functions - moved outside component (pure functions)
const validateEmail = (emailValue) => {
  if (!emailValue || emailValue.trim() === '') {
    return 'Email is required';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(emailValue.trim())) {
    return 'Please enter a valid email address';
  }
  return '';
};

const validatePassword = (passwordValue) => {
  if (!passwordValue || passwordValue === '') {
    return 'Password is required';
  }
  if (passwordValue.length < 6) {
    return 'Password must be at least 6 characters';
  }
  return '';
};

export default function SignIn() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { login } = useAuth();
  const reduceMotion = useReducedMotion();
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Initialize userType from URL params, default to 'fan'
  const urlType = searchParams.get('type');
  const initialUserType = urlType === 'fan' || urlType === 'creator' ? urlType : 'fan';
  const [userType, setUserType] = useState(initialUserType);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [warning, setWarning] = useState('');
  const [loginError, setLoginError] = useState('');
  const [errors, setErrors] = useState({
    email: '',
    password: '',
  });
  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setIsSmallScreen(!!mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Memoize active content and icon component
  const activeContent = useMemo(() => CONTENT[userType], [userType]);
  const IconComponent = useMemo(() => activeContent.icon, [activeContent.icon]);

  // Memoize form validity
  const isFormValid = useMemo(
    () => !errors.email && !errors.password && email.trim() && password,
    [errors.email, errors.password, email, password]
  );

  // Handle input changes with validation - useCallback for performance
  const handleEmailChange = useCallback(
    (e) => {
      const value = e.target.value;
      setEmail(value);
      setLoginError(''); // Clear login error when user types
      if (touched.email) {
        setErrors((prev) => ({
          ...prev,
          email: validateEmail(value),
        }));
      }
    },
    [touched.email]
  );

  const handlePasswordChange = useCallback(
    (e) => {
      const value = e.target.value;
      setPassword(value);
      setLoginError(''); // Clear login error when user types
      if (touched.password) {
        setErrors((prev) => ({
          ...prev,
          password: validatePassword(value),
        }));
      }
    },
    [touched.password]
  );

  // Handle blur events to mark fields as touched - useCallback for performance
  const handleEmailBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({
      ...prev,
      email: validateEmail(email),
    }));
  }, [email]);

  const handlePasswordBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({
      ...prev,
      password: validatePassword(password),
    }));
  }, [password]);

  // Toggle password visibility - useCallback for performance
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  // Handle user type change - useCallback for performance
  const handleUserTypeChange = useCallback((type) => {
    setUserType(type);
    // Clear all form fields, errors, and touched state when switching user type
    setEmail('');
    setPassword('');
    setErrors({ email: '', password: '' });
    setTouched({ email: false, password: false });
    setWarning(''); // Also clear any warnings
    setLoginError(''); // Also clear login errors
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      // Mark all fields as touched
      setTouched({
        email: true,
        password: true,
      });

      // Validate all fields
      const emailError = validateEmail(email);
      const passwordError = validatePassword(password);

      setErrors({
        email: emailError,
        password: passwordError,
      });

      // If there are validation errors, don't submit
      if (emailError || passwordError) {
        return;
      }

      setIsLoading(true);
      setWarning(''); // Clear previous warning
      setLoginError(''); // Clear previous login error

      try {
        // Use AuthContext login method (handles cookie storage and user state)
        // Returns full response including warning and previousDeviceName
        const response = await login(email.trim(), password, userType);

        // Show warning if previous session was ended
        if (response?.warning) {
          setWarning(response.warning);
          // Still redirect after showing warning
          setTimeout(() => {
            const redirectPath = userType === 'creator' ? '/creator/overview' : '/fan/dashboard';
            router.push(redirectPath);
          }, 3000); // Show warning for 3 seconds
        } else {
          // No warning, redirect immediately
          const redirectPath = userType === 'creator' ? '/creator/overview' : '/fan/dashboard';
          router.push(redirectPath);
        }
      } catch (error) {
        // Extract error message for inline display
        const backendData = error.response?.data || {};
        const errorMessage =
          backendData.message ||
          backendData.error ||
          backendData.msg ||
          (typeof backendData === 'string' ? backendData : null) ||
          error.apiError?.message ||
          error.message ||
          'Invalid email or password';
        
        setLoginError(errorMessage);
        
        // Don't log expected auth errors (401) to console - they're user errors, not system errors
        // Only log unexpected errors for debugging
        if (error.response?.status !== 401 && error.response?.status !== 403) {
          console.error('Login failed:', error);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [email, password, userType, router]
  );

  return (
    <motion.div 
      className="min-h-[100svh] relative flex items-stretch lg:items-center justify-center p-4 lg:p-8 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Background (mobile-safe): heavy animations disabled on small screens / reduced motion */}
      <motion.div
        className="absolute inset-0 bg-linear-to-br from-[#1a0033] via-[#2d0052] to-[#1a0033] [transform:translateZ(0)] [backface-visibility:hidden]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        {!reduceMotion && !isSmallScreen ? (
          <>
            <motion.div 
              className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_30%_40%,#ff00ff_0%,#d600ff_25%,transparent_60%)] opacity-40 [will-change:transform,opacity]"
              animate={{
                scale: [1, 1.1, 1],
                opacity: [0.4, 0.5, 0.4],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            <motion.div 
              className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_70%_60%,#8b00ff_0%,transparent_50%)] opacity-30 [will-change:transform,opacity]"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.4, 0.3],
              }}
              transition={{
                duration: 10,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1,
              }}
            />
            <motion.div
              className="absolute inset-0 opacity-30 [will-change:background-position]"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(200, 200, 200, 0.15) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(200, 200, 200, 0.15) 1px, transparent 1px)
                `,
                backgroundSize: '60px 60px',
              }}
              animate={{
                backgroundPosition: ['0% 0%', '60px 60px'],
              }}
              transition={{
                duration: 20,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          </>
        ) : (
          <>
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_30%_40%,#ff00ff_0%,#d600ff_25%,transparent_60%)] opacity-35" />
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_70%_60%,#8b00ff_0%,transparent_50%)] opacity-25" />
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(200, 200, 200, 0.12) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(200, 200, 200, 0.12) 1px, transparent 1px)
                `,
                backgroundSize: '60px 60px',
              }}
            />
          </>
        )}
      </motion.div>

      <div className="w-full max-w-7xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center relative z-10">
        {/* Left Section - Brand & Features */}
        <motion.div 
          className="flex flex-col justify-center space-y-8 lg:space-y-12 text-white py-8 lg:py-0"
          initial={{ opacity: 0, x: -100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <motion.div 
            className="space-y-3"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <motion.div 
              className="flex items-center gap-3 lg:gap-4 shrink-0"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              <motion.div 
                className="w-14 h-14 lg:w-16 lg:h-16 rounded-full flex items-center justify-center shadow-lg overflow-hidden bg-white/5 backdrop-blur-sm border border-white/10 shrink-0"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.6 }}
              >
                <Image
                  src="/foc-logo.jpg"
                  alt="Fans On Chain"
                  width={64}
                  height={64}
                  className="object-contain"
                  unoptimized
                />
              </motion.div>
              <div className="shrink-0">
                <div className="flex items-baseline gap-2">
                  <h1 className="text-[20px] lg:text-[24px] font-bold leading-tight whitespace-nowrap">Fans On Chain</h1>
                  <span className="text-[8px] lg:text-[9px] font-semibold uppercase tracking-wider text-white/60 whitespace-nowrap">
                    {APP_VERSION_LABEL}
                  </span>
                </div>
                <p className="text-purple-300/80 text-[11px] lg:text-[12px] leading-tight whitespace-nowrap">Web3 Next-gen creator platform</p>
              </div>
            </motion.div>
          </motion.div>

          <motion.div 
            className="space-y-5 lg:space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {[
              { icon: Wallet, title: 'Web3-Powered', desc: 'Seamless blockchain transactions', gradient: 'from-purple-500 to-blue-500', shadow: 'shadow-purple-500/30' },
              { icon: Users, title: 'Creator Economy', desc: 'Monetize your passion directly', gradient: 'from-pink-500 to-pink-600', shadow: 'shadow-pink-500/30' },
              { icon: Shield, title: 'Secure & Private', desc: 'Enterprise-grade security', gradient: 'from-yellow-400 to-yellow-600', shadow: 'shadow-yellow-500/30' },
            ].map((feature, index) => (
              <motion.div
                key={index}
                className="flex items-start gap-3 lg:gap-4"
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.5 + index * 0.1 }}
                whileHover={{ scale: 1.05, x: 10 }}
              >
                <motion.div 
                  className={`w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-linear-to-br ${feature.gradient} flex items-center justify-center shrink-0 shadow-lg ${feature.shadow}`}
                  whileHover={{ rotate: 360, scale: 1.2 }}
                  transition={{ duration: 0.6 }}
                >
                  <feature.icon className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
                </motion.div>
                <div>
                  <h3 className="text-lg lg:text-xl font-semibold mb-0.5 lg:mb-1">{feature.title}</h3>
                  <p className="text-purple-300 text-xs lg:text-sm">{feature.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Right Section - Sign In Form */}
        <motion.div 
          className="flex items-center justify-center py-8 lg:py-0"
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
        >
          <motion.div 
            className="w-full max-w-lg bg-white/10 backdrop-blur-2xl rounded-3xl p-6 lg:p-8 border border-white/20 shadow-2xl shadow-black/20"
            initial={{ opacity: 0, scale: 0.9, rotateY: -10 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            whileHover={{ scale: 1.02 }}
            style={{ transformStyle: "preserve-3d" }}
          >
            <motion.div 
              className="flex justify-center mb-4 lg:mb-5"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <motion.div
                key={userType}
                className={`w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br ${
                  userType === 'fan'
                    ? 'from-pink-500 to-pink-600 shadow-pink-500/30'
                    : 'from-[#D100FF] to-[#8B5CF6] shadow-purple-500/40'
                } flex items-center justify-center shadow-lg`}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.5, type: "spring", stiffness: 200 }}
                whileHover={{ rotate: 360, scale: 1.1 }}
              >
                <IconComponent className={`w-7 h-7 lg:w-8 lg:h-8 text-white ${activeContent.iconFill}`} />
              </motion.div>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div 
                key={userType}
                className="text-center mb-5 lg:mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">{activeContent.title}</h2>
                <p className="text-purple-200 text-xs lg:text-sm">{activeContent.subtitle}</p>
              </motion.div>
            </AnimatePresence>

            <motion.div 
              className="flex gap-1 mb-4 lg:mb-5 bg-white/5 backdrop-blur-sm p-1 rounded-full border border-white/10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <motion.button
                onClick={() => handleUserTypeChange('fan')}
                className={`flex-1 rounded-full text-sm lg:text-base h-9 lg:h-10 flex items-center justify-center transition-all ${
                  userType === 'fan'
                    ? `bg-linear-to-r ${CONTENT.fan.activeButtonGradient} text-white shadow-lg`
                    : 'bg-transparent text-purple-200 hover:text-white hover:bg-white/5 border-0'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={false}
                animate={{
                  scale: userType === 'fan' ? 1.05 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <Heart className="w-3.5 h-3.5 lg:w-4 lg:h-4 mr-2" />
                Fan
              </motion.button>
              <motion.button
                onClick={() => handleUserTypeChange('creator')}
                className={`flex-1 rounded-full text-sm lg:text-base h-9 lg:h-10 flex items-center justify-center transition-all ${
                  userType === 'creator'
                    ? `bg-linear-to-r ${CONTENT.creator.activeButtonGradient} text-white shadow-lg`
                    : 'bg-transparent text-purple-200 hover:text-white hover:bg-white/5 border-0'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={false}
                animate={{
                  scale: userType === 'creator' ? 1.05 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 mr-2" />
                Creator
              </motion.button>
            </motion.div>

            <motion.form 
              onSubmit={handleSubmit} 
              className="space-y-3 lg:space-y-3.5 notranslate"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
            >
              {/* Email Field */}
              <motion.div 
                className="space-y-1.5"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.9 }}
              >
                <label className="text-xs lg:text-sm font-medium text-white">Email</label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={handleEmailChange}
                    onBlur={handleEmailBlur}
                    placeholder="Enter your email"
                    className={`w-full pl-4 pr-4 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl transition-all notranslate ${
                      touched.email && errors.email
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-white/20 focus:border-pink-500'
                    }`}
                  />
                </div>
                <AnimatePresence>
                  {touched.email && errors.email && (
                    <motion.div 
                      className="flex items-center gap-1.5 text-red-400 text-xs"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{errors.email}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Password Field */}
              <motion.div 
                className="space-y-1.5"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 1 }}
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs lg:text-sm font-medium text-white">Password</label>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Link
                      href={`/forgot-password?type=${userType}`}
                      className="text-xs text-purple-200 hover:text-pink-400 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </motion.div>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={handlePasswordChange}
                    onBlur={handlePasswordBlur}
                    placeholder="Enter your password"
                    className={`w-full pl-4 pr-10 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl transition-all notranslate ${
                      touched.password && errors.password
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-white/20 focus:border-pink-500'
                    }`}
                  />
                  <motion.button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-200 transition-colors"
                    whileHover={{ scale: 1.2, rotate: 15 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <AnimatePresence mode="wait">
                      {showPassword ? (
                        <motion.div
                          key="eye-off"
                          initial={{ opacity: 0, rotate: -90 }}
                          animate={{ opacity: 1, rotate: 0 }}
                          exit={{ opacity: 0, rotate: 90 }}
                          transition={{ duration: 0.2 }}
                        >
                          <EyeOff className="w-4 h-4" />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="eye"
                          initial={{ opacity: 0, rotate: -90 }}
                          animate={{ opacity: 1, rotate: 0 }}
                          exit={{ opacity: 0, rotate: 90 }}
                          transition={{ duration: 0.2 }}
                        >
                          <Eye className="w-4 h-4" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>
                <AnimatePresence>
                  {touched.password && errors.password && (
                    <motion.div 
                      className="flex items-center gap-1.5 text-red-400 text-xs"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{errors.password}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Login Error Message */}
              <AnimatePresence>
                {loginError && (
                  <motion.div 
                    className="p-3 bg-red-500/20 border border-red-500/40 rounded-xl flex items-start gap-2 text-red-300 text-sm backdrop-blur-sm"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold text-red-200">{loginError}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Warning Message (Previous Session Ended) */}
              <AnimatePresence>
                {warning && (
                  <motion.div 
                    className="p-3 bg-yellow-500/20 border border-yellow-500/40 rounded-xl flex items-start gap-2 text-yellow-300 text-sm backdrop-blur-sm"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold text-yellow-200">Previous Session Ended</p>
                      <p className="text-xs text-yellow-300/80 mt-0.5">{warning}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={isLoading || !isFormValid || (touched.email && errors.email) || (touched.password && errors.password)}
                className={`w-full h-11 bg-linear-to-r ${activeContent.signInButtonGradient} text-white font-semibold text-sm lg:text-base shadow-lg rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 1.1 }}
                whileHover={{ scale: isFormValid && !isLoading ? 1.05 : 1, y: -2 }}
                whileTap={{ scale: isFormValid && !isLoading ? 0.95 : 1 }}
              >
                {isLoading ? (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    Signing in...
                  </motion.span>
                ) : (
                  <>
                    Sign In
                    <motion.div
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </motion.div>
                  </>
                )}
              </motion.button>
            </motion.form>

            {/* Sign Up Links */}
            <motion.div 
              className="mt-4 lg:mt-5 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1.2 }}
            >
              <p className="text-xs lg:text-sm font-medium text-white mb-2.5 lg:mb-3">Don&apos;t have an account?</p>
              <div className="flex gap-2 lg:gap-2.5 items-stretch justify-center">
                <motion.div
                  className="flex-1"
                  whileHover={userType !== 'creator' ? { scale: 1.05, y: -2 } : {}}
                  whileTap={userType !== 'creator' ? { scale: 0.95 } : {}}
                >
                  {userType === 'creator' ? (
                    <button
                      disabled
                      className="w-full h-9 text-xs lg:text-sm bg-white/5 border border-white/10 text-white/40 backdrop-blur-sm rounded-2xl px-4 flex items-center justify-center cursor-not-allowed transition-all"
                    >
                      <Heart className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span className="whitespace-nowrap">Fan Sign Up</span>
                    </button>
                  ) : (
                    <Link
                      href="/sign-up?role=fan"
                      className="w-full h-9 text-xs lg:text-sm bg-white/10 border border-white/20 text-white hover:bg-white/15 hover:border-white/30 backdrop-blur-sm rounded-2xl px-4 flex items-center justify-center transition-all"
                    >
                      <Heart className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span className="whitespace-nowrap">Fan Sign Up</span>
                    </Link>
                  )}
                </motion.div>
                <motion.div
                  className="flex-1"
                  whileHover={userType !== 'fan' ? { scale: 1.05, y: -2 } : {}}
                  whileTap={userType !== 'fan' ? { scale: 0.95 } : {}}
                >
                  {userType === 'fan' ? (
                    <button
                      disabled
                      className="w-full h-9 text-xs lg:text-sm bg-white/5 border border-white/10 text-white/40 backdrop-blur-sm rounded-2xl px-4 flex items-center justify-center cursor-not-allowed transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span className="whitespace-nowrap">Creator Sign Up</span>
                    </button>
                  ) : (
                    <Link
                      href="/sign-up?role=creator"
                      className="w-full h-9 text-xs lg:text-sm bg-white/10 border border-white/20 text-white hover:bg-white/15 hover:border-white/30 backdrop-blur-sm rounded-2xl px-4 flex items-center justify-center transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span className="whitespace-nowrap">Creator Sign Up</span>
                    </Link>
                  )}
                </motion.div>
              </div>
            </motion.div>

            <motion.div 
              className="mt-5 lg:mt-6 pt-4 lg:pt-5 border-t border-white/10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1.3 }}
            >
              <p className="text-xs lg:text-sm font-medium text-white mb-2.5 lg:mb-3">Quick Access:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:gap-2.5 text-xs lg:text-sm">
                {activeContent.quickAccess.map((item, index) => (
                  <motion.button
                    key={index}
                    className="flex items-center gap-2 text-purple-200 hover:text-pink-400 transition-colors text-left"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 1.4 + index * 0.1 }}
                    whileHover={{ scale: 1.05, x: 5 }}
                  >
                    <motion.div
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ duration: 0.5, delay: 1.5 + index * 0.1 }}
                    >
                      <Check className="w-4 h-4 text-green-400 shrink-0" />
                    </motion.div>
                    <span>{item}</span>
                  </motion.button>
                ))}
              </div>

              <motion.div
                whileHover={{ scale: 1.05, x: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/"
                  className="mt-4 lg:mt-5 w-full h-9 flex items-center justify-center gap-2 text-purple-200 hover:text-white transition-all text-xs lg:text-sm rounded-full hover:bg-white/10 hover:backdrop-blur-sm hover:border hover:border-white/20"
                >
                  <motion.div
                    animate={{ x: [0, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </motion.div>
                  Back to Home
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

