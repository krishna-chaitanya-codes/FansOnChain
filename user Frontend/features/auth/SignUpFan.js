'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Users,
  Video,
  MessageCircle,
  Star,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  AlertCircle,
  FileText,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

// Validation functions - moved outside component (pure functions)
const validateFirstName = (firstNameValue) => {
  if (!firstNameValue || firstNameValue.trim() === '') {
    return 'First name is required';
  }
  if (firstNameValue.trim().length < 2) {
    return 'First name must be at least 2 characters';
  }
  return '';
};

const validateLastName = (lastNameValue) => {
  if (!lastNameValue || lastNameValue.trim() === '') {
    return 'Last name is required';
  }
  if (lastNameValue.trim().length < 2) {
    return 'Last name must be at least 2 characters';
  }
  return '';
};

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

export default function SignUpFan() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // OTP state
  const [otpStep, setOtpStep] = useState('email'); // 'email', 'otp', 'verified'
  const [otp, setOtp] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendOtpDisabled, setSendOtpDisabled] = useState(false);
  const [verifyOtpLoading, setVerifyOtpLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [otpError, setOtpError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [touched, setTouched] = useState({
    firstName: false,
    lastName: false,
    email: false,
    password: false,
  });

  // Steps configuration
  const steps = useMemo(() => [
    { number: 1, label: 'Account Info', completed: currentStep > 1 },
    { number: 2, label: 'Terms', completed: currentStep > 2 },
  ], [currentStep]);

  // Countdown timer effect for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setSendOtpDisabled(false);
    }
  }, [countdown]);

  // Memoize form validity
  const isFormValid = useMemo(
    () =>
      !errors.firstName &&
      !errors.lastName &&
      !errors.email &&
      !errors.password &&
      formData.firstName.trim() &&
      formData.lastName.trim() &&
      formData.email.trim() &&
      formData.password,
    [errors, formData]
  );

  // Handle input changes with validation - useCallback for performance
  const handleFirstNameChange = useCallback(
    (e) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, firstName: value }));
      if (touched.firstName) {
        setErrors((prev) => ({
          ...prev,
          firstName: validateFirstName(value),
        }));
      }
    },
    [touched.firstName]
  );

  const handleLastNameChange = useCallback(
    (e) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, lastName: value }));
      if (touched.lastName) {
        setErrors((prev) => ({
          ...prev,
          lastName: validateLastName(value),
        }));
      }
    },
    [touched.lastName]
  );

  const handleEmailChange = useCallback(
    (e) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, email: value }));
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
      setFormData((prev) => ({ ...prev, password: value }));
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
  const handleFirstNameBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, firstName: true }));
    setErrors((prev) => ({
      ...prev,
      firstName: validateFirstName(formData.firstName),
    }));
  }, [formData.firstName]);

  const handleLastNameBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, lastName: true }));
    setErrors((prev) => ({
      ...prev,
      lastName: validateLastName(formData.lastName),
    }));
  }, [formData.lastName]);

  const handleEmailBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({
      ...prev,
      email: validateEmail(formData.email),
    }));
  }, [formData.email]);

  const handlePasswordBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({
      ...prev,
      password: validatePassword(formData.password),
    }));
  }, [formData.password]);

  // Toggle password visibility - useCallback for performance
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  // Handle Send OTP
  const handleSendOtp = useCallback(async (e) => {
    e?.preventDefault();

    // Reset messages
    setOtpError('');
    setSuccessMessage('');

    // Validate email
    if (!formData.email) {
      setErrors((prev) => ({ ...prev, email: 'Email is required' }));
      setTouched((prev) => ({ ...prev, email: true }));
      return;
    }

    const emailError = validateEmail(formData.email);
    if (emailError) {
      setErrors((prev) => ({ ...prev, email: emailError }));
      setTouched((prev) => ({ ...prev, email: true }));
      return;
    }

    try {
      setSendOtpDisabled(true);
      const response = await api.sendSignupOtp({ email: formData.email });
      
      // Check if response indicates a conflict (409 error)
      if (response?._isConflict || response?.statusCode === 409) {
        // Error is already shown by the API service via toast
        setSendOtpDisabled(false);
        return;
      }
      
      // Extract resend cooldown from response (default to 60 seconds)
      const cooldown = response.resendCooldown || 60;
      setCountdown(cooldown);
      
      setSuccessMessage('OTP sent successfully! Check your email.');
      setOtpStep('otp');
      
      // Clear success message after 2 seconds
      setTimeout(() => {
        setSuccessMessage('');
      }, 2000);
    } catch (error) {
      // Error message is already shown by the API service via toast
      // Extract cooldown from error if available
      const errorMessage = error.response?.data?.message || error.message || '';
      const cooldownMatch = errorMessage.match(/wait (\d+)/i);
      if (cooldownMatch) {
        const remainingCooldown = parseInt(cooldownMatch[1]);
        setCountdown(remainingCooldown);
        setSendOtpDisabled(true);
      } else {
        setSendOtpDisabled(false);
      }
      // Don't set otpError - error is already shown in toast
    }
  }, [formData.email]);

  // Handle Verify OTP
  const handleVerifyOtp = useCallback(async (e) => {
    e?.preventDefault();

    // Reset messages
    setOtpError('');
    setSuccessMessage('');

    // Validate OTP
    if (!otp) {
      setOtpError('OTP is required');
      return;
    }

    if (otp.length !== 6) {
      setOtpError('OTP must be 6 digits');
      return;
    }

    setVerifyOtpLoading(true);

    try {
      await api.verifySignupOtp({
        email: formData.email,
        code: otp,
        otpType: 'signup'
      });

      setOtpVerified(true);
      setOtpStep('verified');
      setSuccessMessage('Email verified successfully!');
      
      // Clear success message after 2 seconds
      setTimeout(() => {
        setSuccessMessage('');
      }, 2000);
    } catch (error) {
      // Error message is already shown by the API service via toast
      const errorMessage = error.response?.data?.message || error.message || 'Invalid OTP. Please try again.';
      setOtpError(errorMessage);
    } finally {
      setVerifyOtpLoading(false);
    }
  }, [otp, formData.email]);

  // Handle step 1 form submission - move to step 2
  const handleStep1Submit = useCallback(
    async (e) => {
      e.preventDefault();

      // Check if OTP is verified - if not, don't proceed
      if (!otpVerified) {
        return;
      }

      // Mark all fields as touched
      setTouched({
        firstName: true,
        lastName: true,
        email: true,
        password: true,
      });

      // Validate all fields
      const firstNameError = validateFirstName(formData.firstName);
      const lastNameError = validateLastName(formData.lastName);
      const emailError = validateEmail(formData.email);
      const passwordError = validatePassword(formData.password);

      setErrors({
        firstName: firstNameError,
        lastName: lastNameError,
        email: emailError,
        password: passwordError,
      });

      // If there are validation errors, don't proceed
      if (firstNameError || lastNameError || emailError || passwordError) {
        return;
      }

      // Move to step 2 (Terms)
      setCurrentStep(2);
    },
    [formData, otpVerified]
  );

  // Handle terms agreement and complete registration
  const handleAgreeContinue = useCallback(async () => {
    if (!agreedToTerms) {
      return;
    }

    // Validate all required fields before proceeding
    const firstNameError = validateFirstName(formData.firstName);
    const lastNameError = validateLastName(formData.lastName);
    const emailError = validateEmail(formData.email);
    const passwordError = validatePassword(formData.password);

    if (firstNameError || lastNameError || emailError || passwordError) {
      setErrors({
        firstName: firstNameError,
        lastName: lastNameError,
        email: emailError,
        password: passwordError,
      });
      return;
    }

    setErrors({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    });

    setIsLoading(true);

    try {
      // Register the user
      const registrationData = {
        email: formData.email.trim(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        termsAccepted: agreedToTerms,
      };

      // Register user account
      const registrationResponse = await api.registerFan(registrationData);

      // Check if there's a conflict (409) - could be email
      if (registrationResponse?.conflict) {
        setFormData((prev) => ({ ...prev, email: '' }));
        setTouched((prev) => ({ ...prev, email: false }));
        setErrors((prev) => ({ ...prev, email: 'Email already exists. Please try a different email.' }));
        setIsLoading(false);
        return;
      }

      // Show success modal and redirect to sign-in
      setShowSuccessModal(true);
      setIsLoading(false);

      // Auto-redirect to sign-in after 2 seconds
      setTimeout(() => {
        router.push('/sign-in?type=fan');
      }, 2000);
    } catch (error) {
      console.error('Registration failed:', error);
      
      const errorMessage = error.response?.data?.message || error.message || '';
      if (errorMessage.includes('Email already exists') || errorMessage.includes('email')) {
        setErrors((prev) => ({
          ...prev,
          email: 'Email already exists. Please try a different email.',
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          email: 'Registration failed. Please try again.',
        }));
      }
      
      setIsLoading(false);
    }
  }, [agreedToTerms, formData, router]);

  // Handle continue after registration success
  const handleContinueAfterSuccess = useCallback(() => {
    setShowSuccessModal(false);
    router.push('/sign-in?type=fan');
  }, [router]);

  return (
    <div className="min-h-screen relative flex items-stretch lg:items-center justify-center p-4 lg:p-8 animate-fade-in overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#1a0a2e] via-[#3d0e3d] to-[#2d0f2e]">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_25%_35%,_#ff006e_0%,_#d6006f_20%,_transparent_55%)] opacity-50"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_60%_60%,_#c71585_0%,_#8b0060_30%,_transparent_60%)] opacity-35"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_80%_80%,_#660033_0%,_transparent_50%)] opacity-25"></div>
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `
              linear-gradient(rgba(200, 200, 200, 0.15) 1px, transparent 1px),
              linear-gradient(90deg, rgba(200, 200, 200, 0.15) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
          }}
        ></div>
      </div>

      <div className="w-full max-w-7xl grid lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-12 items-center relative z-10">
        {/* Left Section - Benefits & Features */}
        <div className="flex flex-col justify-center space-y-8 lg:space-y-10 text-white animate-slide-in-left py-8 lg:py-0">
          <div className="space-y-3">
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-pink-500 to-pink-600 flex items-center justify-center shadow-lg shadow-pink-500/30">
                <Heart className="w-7 h-7 lg:w-8 lg:h-8 text-white fill-white" />
              </div>
              <div>
                <h1 className="text-3xl lg:text-4xl font-bold tracking-tight">Become a Fan</h1>
                <p className="text-purple-300 text-xs lg:text-sm">Discover amazing creators</p>
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:space-y-6">
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-purple-500/30 flex items-center justify-center shrink-0 border border-purple-400/50">
                <Users className="w-5 h-5 lg:w-6 lg:h-6 text-purple-200" />
              </div>
              <div>
                <h3 className="text-base lg:text-lg font-medium text-white">Subscribe to unlimited creators</h3>
              </div>
            </div>
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-purple-500/30 flex items-center justify-center shrink-0 border border-purple-400/50">
                <Video className="w-5 h-5 lg:w-6 lg:h-6 text-purple-200" />
              </div>
              <div>
                <h3 className="text-base lg:text-lg font-medium text-white">Access exclusive live streams</h3>
              </div>
            </div>
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-purple-500/30 flex items-center justify-center shrink-0 border border-purple-400/50">
                <MessageCircle className="w-5 h-5 lg:w-6 lg:h-6 text-purple-200" />
              </div>
              <div>
                <h3 className="text-base lg:text-lg font-medium text-white">Direct messaging with creators</h3>
              </div>
            </div>
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-purple-500/30 flex items-center justify-center shrink-0 border border-purple-400/50">
                <Star className="w-5 h-5 lg:w-6 lg:h-6 text-purple-200" />
              </div>
              <div>
                <h3 className="text-base lg:text-lg font-medium text-white">Early access to premium content</h3>
              </div>
            </div>
          </div>

          {/* Why Join Section */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 lg:p-6 border border-white/10">
            <h3 className="text-xl lg:text-2xl font-bold text-white mb-4">Why Join Fans On Chain?</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Check className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
                <p className="text-purple-200 text-sm lg:text-base">
                  Free to join with instant access to thousands of creators
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Check className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
                <p className="text-purple-200 text-sm lg:text-base">
                  Secure Web3 payments for subscriptions and content
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Check className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
                <p className="text-purple-200 text-sm lg:text-base">Direct connection with your favorite creators</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Section - Multi-Step Form */}
        <div className="flex items-center justify-center animate-slide-in-right py-8 lg:py-0">
          <div className="w-full max-w-lg bg-white/10 backdrop-blur-2xl rounded-3xl p-6 lg:p-8 border border-white/20 shadow-2xl shadow-black/20">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <>
                <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-pink-500 to-pink-600 flex items-center justify-center shadow-lg shadow-pink-500/30">
                    <Heart className="w-7 h-7 lg:w-8 lg:h-8 text-white fill-white" />
                  </div>
                </div>

                <div className="text-center mb-5 lg:mb-6">
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">Create Fan Account</h2>
                  <p className="text-purple-200 text-xs lg:text-sm">Join thousands of fans supporting amazing creators</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-3 mb-5 lg:mb-6">
                  {steps.map((step, index) => (
                    <div key={step.number} className="flex items-center">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                            currentStep === step.number
                              ? 'bg-linear-to-r from-pink-500 to-pink-600 text-white shadow-lg shadow-pink-500/30'
                              : step.completed
                                ? 'bg-green-500 text-white'
                                : 'bg-white/10 text-purple-400'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : step.number}
                        </div>
                        <div
                          className={`text-[10px] mt-1 whitespace-nowrap ${
                            currentStep === step.number ? 'text-white font-medium' : 'text-purple-400'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                      {index < steps.length - 1 && (
                        <div className="w-12 h-0.5 bg-white/10 mx-2"></div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Error Message */}
                {otpError && (
                  <div className="mb-4 p-3 bg-red-500/20 border border-red-500/40 rounded-xl flex items-center gap-2 text-red-300 text-sm backdrop-blur-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{otpError}</span>
                  </div>
                )}

                {/* Success Message */}
                {successMessage && (
                  <div className="mb-4 p-3 bg-green-500/20 border border-green-500/40 rounded-xl flex items-center gap-2 text-green-300 text-sm backdrop-blur-sm">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                <form onSubmit={otpStep === 'email' ? handleSendOtp : otpStep === 'otp' ? handleVerifyOtp : handleStep1Submit} className="space-y-3 lg:space-y-3.5 notranslate">
                  {/* Email Field - Always visible */}
                  <div className="space-y-1.5">
                    <label className="text-xs lg:text-sm font-medium text-white">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleEmailChange}
                        onBlur={handleEmailBlur}
                        disabled={otpStep !== 'email'}
                        className={`w-full pl-10 pr-4 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed notranslate ${
                          touched.email && errors.email
                            ? 'border-red-500 focus:border-red-500'
                            : 'border-white/20 focus:border-pink-500'
                        }`}
                      />
                    </div>
                    {touched.email && errors.email && (
                      <div className="flex items-center gap-1.5 text-red-400 text-xs">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{errors.email}</span>
                      </div>
                    )}
                  </div>

                  {/* OTP Field - Show after email is sent */}
                  {otpStep === 'otp' && (
                    <div className="space-y-1.5">
                      <label className="text-xs lg:text-sm font-medium text-white">Enter OTP</label>
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                          setOtp(value);
                          setOtpError('');
                        }}
                        maxLength={6}
                        placeholder="Enter 6-digit OTP"
                        className="w-full h-10 text-center text-sm lg:text-base bg-white/10 border border-white/20 text-white placeholder:text-purple-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl tracking-wider notranslate"
                      />
                      {otpError && (
                        <div className="flex items-center gap-1.5 text-red-400 text-xs">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{otpError}</span>
                        </div>
                      )}
                      <p className="text-xs text-purple-300 text-center">OTP sent to {formData.email}</p>
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={countdown > 0 || sendOtpDisabled}
                        className="w-full text-sm text-purple-200 hover:text-pink-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
                      </button>
                    </div>
                  )}

                  {/* Remaining Fields - Show only after OTP is verified */}
                  {otpVerified && (
                    <>
                      {/* Name Fields */}
                      <div className="grid grid-cols-2 gap-2 lg:gap-3">
                        <div className="space-y-1.5">
                          <label className="text-xs lg:text-sm font-medium text-white">First Name</label>
                          <input
                            type="text"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleFirstNameChange}
                            onBlur={handleFirstNameBlur}
                            className={`w-full h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl px-4 notranslate ${
                              touched.firstName && errors.firstName
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-pink-500'
                            }`}
                          />
                          {touched.firstName && errors.firstName && (
                            <div className="flex items-center gap-1.5 text-red-400 text-xs">
                              <AlertCircle className="w-3 h-3 flex-shrink-0" />
                              <span>{errors.firstName}</span>
                            </div>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs lg:text-sm font-medium text-white">Last Name</label>
                          <input
                            type="text"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleLastNameChange}
                            onBlur={handleLastNameBlur}
                            className={`w-full h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl px-4 notranslate ${
                              touched.lastName && errors.lastName
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-pink-500'
                            }`}
                          />
                          {touched.lastName && errors.lastName && (
                            <div className="flex items-center gap-1.5 text-red-400 text-xs">
                              <AlertCircle className="w-3 h-3 flex-shrink-0" />
                              <span>{errors.lastName}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Password Field */}
                      <div className="space-y-1.5">
                        <label className="text-xs lg:text-sm font-medium text-white">Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={formData.password}
                            onChange={handlePasswordChange}
                            onBlur={handlePasswordBlur}
                            placeholder="Create a strong password"
                            className={`w-full pl-10 pr-10 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl notranslate ${
                              touched.password && errors.password
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-pink-500'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={togglePasswordVisibility}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-200 transition-colors"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {touched.password && errors.password && (
                          <div className="flex items-center gap-1.5 text-red-400 text-xs">
                            <AlertCircle className="w-3 h-3 flex-shrink-0" />
                            <span>{errors.password}</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={
                      (otpStep === 'email' && (!formData.email || touched.email && errors.email)) ||
                      (otpStep === 'otp' && (verifyOtpLoading || !otp || otp.length !== 6)) ||
                      (otpStep === 'verified' && (!isFormValid || (touched.firstName && errors.firstName) || (touched.lastName && errors.lastName) || (touched.email && errors.email) || (touched.password && errors.password)))
                    }
                    className="w-full h-11 bg-linear-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold text-sm lg:text-base shadow-lg shadow-pink-500/30 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {otpStep === 'email' ? (
                      <>
                        Send OTP
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    ) : otpStep === 'otp' ? (
                      verifyOtpLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        <>
                          Verify OTP
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )
                    ) : (
                      <>
                        Continue
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}

            {/* Step 2: Terms Agreement */}
            {currentStep === 2 && (
              <>
                <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-pink-500 to-pink-600 flex items-center justify-center shadow-lg shadow-pink-500/30">
                    <FileText className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
                  </div>
                </div>

                <div className="text-center mb-4 lg:mb-5">
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">Terms & Conditions</h2>
                  <p className="text-purple-200 text-xs lg:text-sm">Please read and agree to continue</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-3 mb-5 lg:mb-6">
                  {steps.map((step, index) => (
                    <div key={step.number} className="flex items-center">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                            currentStep === step.number
                              ? 'bg-linear-to-r from-pink-500 to-pink-600 text-white shadow-lg shadow-pink-500/30'
                              : step.completed
                                ? 'bg-green-500 text-white'
                                : 'bg-white/10 text-purple-400'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : step.number}
                        </div>
                        <div
                          className={`text-[10px] mt-1 whitespace-nowrap ${
                            currentStep === step.number ? 'text-white font-medium' : 'text-purple-400'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                      {index < steps.length - 1 && (
                        <div className="w-12 h-0.5 bg-white/10 mx-2"></div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
                    <h3 className="text-lg font-bold text-white mb-4">IMPORTANT INFORMATION – PLEASE READ</h3>
                    <div className="space-y-4 text-sm text-purple-200">
                      <div>
                        <h4 className="font-bold text-white mb-2">Age and Identity Verification (and Authentication)</h4>
                        <p className="font-semibold mb-2">Overview:</p>
                        <ul className="list-disc list-inside space-y-2 ml-2">
                          <li>
                            String and its subsidiaries (&quot;StringPayX&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;) respect your privacy and we
                            are transparent about the personal information we process about you.
                          </li>
                          <li>
                            All users of our website, located at www.StringPayX.com (the &quot;Website&quot;) must be at least 18
                            years of age. Before you can start a Creator account, or a Fan account (in certain
                            jurisdictions) on our Website, we need to verify your age and identity.
                          </li>
                          <li>
                            We may also require you to periodically authenticate your identity during the time that you
                            hold an account with us, to confirm that you are the account holder.
                          </li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold mb-2">Third-party processing of face recognition data</p>
                        <ul className="list-disc list-inside space-y-2 ml-2">
                          <li>
                            Face recognition technology is provided by a third-party provider, Ondato UAB (&quot;Ondato&quot;), as
                            a data processor on our behalf for this purpose. Ondato&apos;s processing of face recognition
                            data is an important technological measure which is intended to ensure: (i) security, user
                            safety and reduce fraud on our Website; and (ii) compliance with applicable laws.
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                    <input
                      id="terms"
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-white/30 bg-white/10 text-pink-500 focus:ring-pink-500 focus:ring-2"
                    />
                    <label htmlFor="terms" className="text-xs lg:text-sm text-purple-200 leading-relaxed cursor-pointer">
                      I have read and agree to the Age and Identity Verification terms and the{' '}
                      <Link 
                        href="/legal/eula" 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-pink-400 hover:text-pink-300 underline font-semibold"
                        onClick={(e) => e.stopPropagation()}
                      >
                        EULA Agreement
                      </Link>
                      {' '}(click here). I confirm that I am at least 18
                      years of age and the information I provide is accurate, genuine, and valid.
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 mt-5">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="flex-1 h-11 bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white font-semibold text-sm lg:text-base rounded-2xl transition-all flex items-center justify-center"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </button>
                  <button
                    onClick={handleAgreeContinue}
                    disabled={!agreedToTerms}
                    className="flex-1 h-11 bg-linear-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold text-sm lg:text-base shadow-lg shadow-pink-500/30 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    I Agree - Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </button>
                </div>
              </>
            )}


            {/* Sign In Link - Only show on Step 1 */}
            {currentStep === 1 && (
              <div className="mt-4 lg:mt-5 text-center">
                <p className="text-xs lg:text-sm text-purple-200">
                  Already have an account?{' '}
                  <Link href="/sign-in" className="text-pink-400 hover:text-pink-300 font-medium transition-colors">
                    Sign In
                  </Link>
                </p>
              </div>
            )}

            {/* Back to Home - Only show on Step 1 */}
            {currentStep === 1 && (
              <div className="mt-4 lg:mt-5">
                <Link href="/">
                  <button className="w-full h-9 flex items-center justify-center gap-2 text-purple-200 hover:text-white transition-all text-xs lg:text-sm rounded-full hover:bg-white/10 hover:backdrop-blur-sm hover:border hover:border-white/20">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                  </button>
                </Link>
              </div>
            )}
          </div>
        </div>

      {/* Registration Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md mx-4 bg-white/10 backdrop-blur-2xl rounded-3xl p-8 border border-white/20 shadow-2xl text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-green-500 to-green-600 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Account Created Successfully!</h2>
            <p className="text-purple-200 text-sm mb-2">
              Your fan account has been created successfully.
            </p>
            <p className="text-purple-200 text-sm mb-6">
              You can now sign in and start exploring amazing creators.
            </p>
            <button
              onClick={handleContinueAfterSuccess}
              className="w-full h-12 bg-linear-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold shadow-lg shadow-pink-500/30 rounded-2xl transition-all flex items-center justify-center"
            >
              Continue to Sign In
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
