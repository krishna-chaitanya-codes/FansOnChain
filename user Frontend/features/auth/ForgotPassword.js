'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
  Shield,
  Loader2,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { api } from '@/lib/api/services';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userType = searchParams.get('type') || 'fan';

  const [step, setStep] = useState(1); // 1: Email, 2: OTP + Reset Password (combined)
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Button states
  const [sendOtpDisabled, setSendOtpDisabled] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Validation states
  const [emailError, setEmailError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Password validation
  const validatePassword = (password) => {
    if (password.length < 8) {
      return 'Password must be at least 8 characters';
    }
    if (!/(?=.*[a-z])/.test(password)) {
      return 'Password must contain a lowercase letter';
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      return 'Password must contain an uppercase letter';
    }
    if (!/(?=.*\d)/.test(password)) {
      return 'Password must contain a number';
    }
    return '';
  };

  // Countdown timer effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setSendOtpDisabled(false);
    }
  }, [countdown]);

  // Email validation
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Handle Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();

    // Reset messages
    setEmailError('');
    setSuccessMessage('');

    // Validate email
    if (!email) {
      setEmailError('Email is required');
      return;
    }

    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    // Simulate API call
    try {
      setSendOtpDisabled(true);
      const response = await api.sendForgotPasswordOtp({ email, type: userType });
      
      // Extract resend cooldown from response (default to 60 seconds as per API docs)
      const cooldown = response.resendCooldown || 60;
      setCountdown(cooldown);
      
      setSuccessMessage('If the email exists, an OTP has been sent. Please check your email.');
      
      // Move to OTP + Password Reset step after showing success message
      setTimeout(() => {
        setStep(2);
        setSuccessMessage('');
      }, 1500);
    } catch (error) {
      // Error message is already shown by the API service via toast
      // Handle network errors
      if (error.networkError || !error.response) {
        // Show more helpful error message
        const apiUrl = error.message?.includes('http://') 
          ? error.message.match(/http:\/\/[^\s]+/)?.[0] 
          : 'http://localhost:3002';
        setEmailError(`Unable to connect to server. Please verify:\n1. Backend is running\n2. API URL: ${apiUrl}\n3. Check browser console for details`);
        setSendOtpDisabled(false);
        return;
      }
      
      // Extract cooldown from error if available (e.g., "Please wait 45 seconds")
      const errorMessage = error.response?.data?.message || error.message || '';
      const cooldownMatch = errorMessage.match(/wait (\d+)/i);
      if (cooldownMatch) {
        const remainingCooldown = parseInt(cooldownMatch[1]);
        setCountdown(remainingCooldown);
        setSendOtpDisabled(true);
      } else {
        setSendOtpDisabled(false);
      }
      setEmailError(errorMessage || 'Failed to send OTP. Please try again.');
    }
  };

  // Handle Reset Password (combines OTP verification and password reset)
  const handleResetPassword = async (e) => {
    e.preventDefault();

    // Reset messages
    setOtpError('');
    setPasswordError('');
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

    // Validate passwords
    const passwordValidationError = validatePassword(newPassword);
    if (passwordValidationError) {
      setPasswordError(passwordValidationError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    setResetLoading(true);

    try {
      // Reset password - this endpoint verifies OTP and resets password in one call
      await api.resetPassword({
        email,
        otpCode: otp,
        newPassword,
        confirmPassword
      });

      setSuccessMessage('Password reset successfully! Redirecting...');

      // Redirect to sign-in page
      setTimeout(() => {
        router.push(`/sign-in?type=${userType}`);
      }, 2000);
    } catch (error) {
      // Error message is already shown by the API service via toast
      const errorMessage = error.response?.data?.message || error.message || 'Failed to reset password. Please try again.';
      
      // Check if error is related to OTP or password
      if (errorMessage.toLowerCase().includes('otp') || errorMessage.toLowerCase().includes('code')) {
        setOtpError(errorMessage);
      } else {
        setPasswordError(errorMessage);
      }
    } finally {
      setResetLoading(false);
    }
  };

  // Real-time password match validation
  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword;

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 lg:p-8 animate-fade-in overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-linear-to-br from-[#1a0033] via-[#2d0052] to-[#1a0033]">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_30%_40%,_#ff00ff_0%,_#d600ff_25%,_transparent_60%)] opacity-40"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_70%_60%,_#8b00ff_0%,_transparent_50%)] opacity-30"></div>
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

      {/* Main Content */}
      <div className="w-full max-w-md relative z-10 animate-slide-in-right">
        <div className="bg-white/10 backdrop-blur-2xl rounded-3xl p-6 lg:p-8 border border-white/20 shadow-2xl shadow-black/20">
          {/* Header with Icon */}
          <div className="flex justify-center mb-5">
            <div
              className={`w-16 h-16 rounded-2xl bg-linear-to-br ${
                userType === 'fan'
                  ? 'from-pink-500 to-pink-600 shadow-pink-500/30'
                  : 'from-[#D100FF] to-[#8B5CF6] shadow-purple-500/40'
              } flex items-center justify-center shadow-lg`}
            >
              <Shield className="w-8 h-8 text-white" />
            </div>
          </div>

          <div className="text-center mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold text-white mb-2">Reset Password</h2>
            <p className="text-purple-200 text-sm">
              {step === 1 && 'Enter your email to receive an OTP'}
              {step === 2 && 'Enter OTP and create your new password'}
            </p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                step >= 1
                  ? `bg-linear-to-r ${
                      userType === 'fan'
                        ? 'from-pink-500 to-pink-600'
                        : 'from-[#D100FF] to-[#8B5CF6]'
                    } text-white`
                  : 'bg-white/10 text-purple-300'
              }`}
            >
              {step > 1 ? <Check className="w-4 h-4" /> : '1'}
            </div>
            <div
              className={`h-1 w-12 rounded-full ${
                step >= 2
                  ? `bg-linear-to-r ${
                      userType === 'fan'
                        ? 'from-pink-500 to-pink-600'
                        : 'from-[#D100FF] to-[#8B5CF6]'
                    }`
                  : 'bg-white/10'
              }`}
            ></div>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                step >= 2
                  ? `bg-linear-to-r ${
                      userType === 'fan'
                        ? 'from-pink-500 to-pink-600'
                        : 'from-[#D100FF] to-[#8B5CF6]'
                    } text-white`
                  : 'bg-white/10 text-purple-300'
              }`}
            >
              2
            </div>
          </div>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-4 p-3 bg-green-500/20 border border-green-500/40 rounded-xl flex items-center gap-2 text-green-300 text-sm backdrop-blur-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Step 1: Email Input */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-white">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError('');
                    }}
                    disabled={sendOtpDisabled && countdown > 0}
                    className="w-full pl-10 pr-4 h-11 text-sm bg-white/10 border border-white/20 text-white placeholder:text-purple-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                {emailError && (
                  <div className="flex items-center gap-2 text-red-400 text-xs">
                    <AlertCircle className="w-3 h-3" />
                    <span>{emailError}</span>
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={sendOtpDisabled && countdown > 0}
                className={`w-full h-11 bg-linear-to-r ${
                  userType === 'fan'
                    ? 'from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 shadow-pink-500/30'
                    : 'from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] shadow-purple-500/40'
                } text-white font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl transition-all flex items-center justify-center`}
              >
                {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Send OTP'}
                {countdown === 0 && <ArrowRight className="w-4 h-4 ml-2" />}
              </button>
            </form>
          )}

          {/* Step 2: OTP + Reset Password (Combined) */}
          {step === 2 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {/* OTP Input */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white">Enter OTP</label>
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
                  className="w-full h-11 text-center text-sm bg-white/10 border border-white/20 text-white placeholder:text-purple-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl tracking-wider"
                />
                {otpError && (
                  <div className="flex items-center gap-2 text-red-400 text-xs">
                    <AlertCircle className="w-3 h-3" />
                    <span>{otpError}</span>
                  </div>
                )}
                <p className="text-xs text-purple-300 text-center">OTP sent to {email}</p>
                <button
                  type="button"
                  onClick={async () => {
                    if (countdown === 0) {
                      const event = { preventDefault: () => {} };
                      await handleSendOtp(event);
                    }
                  }}
                  disabled={countdown > 0 || sendOtpDisabled}
                  className="w-full text-sm text-purple-200 hover:text-pink-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
                </button>
              </div>

              {/* Password Inputs */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPasswordError('');
                    }}
                    className="w-full pl-10 pr-10 h-11 text-sm bg-white/10 border border-white/20 text-white placeholder:text-purple-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-200"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-white">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPasswordError('');
                    }}
                    className={`w-full pl-10 pr-10 h-11 text-sm bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-pink-500/20 focus:outline-none backdrop-blur-sm rounded-2xl ${
                      confirmPassword && (passwordsMatch ? 'border-green-500' : 'border-red-500')
                    } ${!confirmPassword ? 'border-white/20' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-200"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword && passwordsMatch && (
                  <div className="flex items-center gap-2 text-green-400 text-xs">
                    <CheckCircle className="w-3 h-3" />
                    <span>Passwords match</span>
                  </div>
                )}
                {passwordError && (
                  <div className="flex items-center gap-2 text-red-400 text-xs">
                    <AlertCircle className="w-3 h-3" />
                    <span>{passwordError}</span>
                  </div>
                )}
              </div>

              {/* Password Requirements */}
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 space-y-1.5">
                <p className="text-xs font-medium text-white mb-2">Password Requirements:</p>
                <div className="space-y-1">
                  <div
                    className={`flex items-center gap-2 text-xs ${
                      newPassword.length >= 8 ? 'text-green-400' : 'text-purple-300'
                    }`}
                  >
                    {newPassword.length >= 8 ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <div className="w-3 h-3 rounded-full border border-purple-300" />
                    )}
                    <span>At least 8 characters</span>
                  </div>
                  <div
                    className={`flex items-center gap-2 text-xs ${
                      /[a-z]/.test(newPassword) ? 'text-green-400' : 'text-purple-300'
                    }`}
                  >
                    {/[a-z]/.test(newPassword) ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <div className="w-3 h-3 rounded-full border border-purple-300" />
                    )}
                    <span>One lowercase letter</span>
                  </div>
                  <div
                    className={`flex items-center gap-2 text-xs ${
                      /[A-Z]/.test(newPassword) ? 'text-green-400' : 'text-purple-300'
                    }`}
                  >
                    {/[A-Z]/.test(newPassword) ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <div className="w-3 h-3 rounded-full border border-purple-300" />
                    )}
                    <span>One uppercase letter</span>
                  </div>
                  <div
                    className={`flex items-center gap-2 text-xs ${
                      /\d/.test(newPassword) ? 'text-green-400' : 'text-purple-300'
                    }`}
                  >
                    {/\d/.test(newPassword) ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <div className="w-3 h-3 rounded-full border border-purple-300" />
                    )}
                    <span>One number</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={resetLoading || !passwordsMatch || !newPassword || !confirmPassword}
                className={`w-full h-11 bg-linear-to-r ${
                  userType === 'fan'
                    ? 'from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 shadow-pink-500/30'
                    : 'from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] shadow-purple-500/40'
                } text-white font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl transition-all flex items-center justify-center`}
              >
                {resetLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Resetting Password...
                  </>
                ) : (
                  <>
                    Reset Password
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Back to Sign In */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <Link href={`/sign-in?type=${userType}`}>
              <button className="w-full h-10 flex items-center justify-center gap-2 text-purple-200 hover:text-white transition-all text-sm rounded-full hover:bg-white/10 hover:backdrop-blur-sm hover:border hover:border-white/20">
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

