'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Sparkles,
  DollarSign,
  Video,
  BarChart3,
  Users,
  Crown,
  Check,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AtSign,
  TrendingUp,
  Shield,
  FileText,
  Upload,
  Camera,
  WalletIcon,
  Copy,
  CheckCircle,
  AlertCircle,
  Loader2,
  Search,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useSolana } from '@/features/wallet/solana/providers/SolanaProvider';
import { WalletConnectButton } from '@/features/wallet/solana/components/WalletConnectButton';
import { SUPPORTED_COUNTRIES } from '@/lib/utils/countries';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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

const validateUsername = (usernameValue) => {
  if (!usernameValue || usernameValue.trim() === '') {
    return 'Username is required';
  }
  if (usernameValue.trim().length < 3) {
    return 'Username must be at least 3 characters';
  }
  if (usernameValue.trim().length > 30) {
    return 'Username must be at most 30 characters';
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(usernameValue.trim())) {
    return 'Username can only include letters, numbers, underscores, dots, or hyphens';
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
  if (passwordValue.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (passwordValue.length > 50) {
    return 'Password must be at most 50 characters';
  }
  return '';
};

const validateConfirmPassword = (confirmPasswordValue, passwordValue) => {
  if (!confirmPasswordValue || confirmPasswordValue === '') {
    return 'Please confirm your password';
  }
  if (confirmPasswordValue !== passwordValue) {
    return 'Passwords do not match';
  }
  return '';
};

const validateWalletAddress = (walletAddressValue) => {
  if (!walletAddressValue || walletAddressValue.trim() === '') {
    return 'Wallet address is required';
  }
  if (walletAddressValue.trim().length > 100) {
    return 'Wallet address must be at most 100 characters';
  }
  return '';
};

const validateNetworkType = (networkTypeValue) => {
  if (!networkTypeValue || networkTypeValue.trim() === '') {
    return 'Network type is required';
  }
  if (networkTypeValue.trim().length > 50) {
    return 'Network type must be at most 50 characters';
  }
  return '';
};

const validateDocumentType = (documentTypeValue) => {
  if (!documentTypeValue || documentTypeValue.trim() === '') {
    return 'Document type is required';
  }
  if (documentTypeValue.trim().length > 50) {
    return 'Document type must be at most 50 characters';
  }
  return '';
};


export default function SignUpCreator() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedAccount, isConnected: solanaConnected } = useSolana();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [kycPrivacyAgreed, setKycPrivacyAgreed] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [documentType, setDocumentType] = useState('');
  const [documentFile, setDocumentFile] = useState(null);
  const [selfieFile, setSelfieFile] = useState(null);
  const [uploadedDocumentName, setUploadedDocumentName] = useState('');
  const [uploadedSelfieName, setUploadedSelfieName] = useState('');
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
  
  // Derive wallet state from Solana hook
  const walletConnected = solanaConnected && !!selectedAccount;
  const walletAddress = selectedAccount?.address || '';
  const networkType = 'solana'; // Solana network type
  
  // Get referral code from URL query parameter
  const refFromUrl = searchParams ? searchParams.get('ref') || '' : '';
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    referredBy: '',
  });
  
  const [errors, setErrors] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    referredBy: '',
    documentType: '',
    documentFile: '',
    selfieFile: '',
    walletAddress: '',
    networkType: '',
    kycPrivacyAgreed: '',
    country: '',
  });
  
  const [touched, setTouched] = useState({
    firstName: false,
    lastName: false,
    username: false,
    email: false,
    password: false,
  });

  // Filter countries based on search - case-insensitive
  const filteredCountries = useMemo(() => {
    if (!countrySearch || !countrySearch.trim()) {
      return SUPPORTED_COUNTRIES;
    }
    const searchLower = countrySearch.toLowerCase().trim();
    return SUPPORTED_COUNTRIES.filter(
      (country) =>
        country.name.toLowerCase().includes(searchLower) ||
        country.code.toLowerCase().includes(searchLower)
    );
  }, [countrySearch]);

  // Update wallet address when Solana wallet connects
  useEffect(() => {
    if (selectedAccount && solanaConnected) {
      // Clear any previous wallet errors
      setErrors((prev) => ({
        ...prev,
        walletAddress: '',
        networkType: '',
      }));
    }
  }, [selectedAccount, solanaConnected]);

  // Auto-fill referral code from URL when component mounts or URL changes
  useEffect(() => {
    if (refFromUrl) {
      setFormData((prev) => ({
        ...prev,
        referredBy: refFromUrl,
      }));
    }
  }, [refFromUrl]);

  // Countdown timer effect for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setSendOtpDisabled(false);
    }
  }, [countdown]);

  // Memoize form validity for Step 1
  const isStep1Valid = useMemo(
    () =>
      !errors.firstName &&
      !errors.lastName &&
      !errors.username &&
      !errors.email &&
      !errors.password &&
      !errors.confirmPassword &&
      formData.firstName.trim() &&
      formData.lastName.trim() &&
      formData.username.trim() &&
      formData.email.trim() &&
      formData.password &&
      formData.confirmPassword,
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

  const handleUsernameChange = useCallback(
    (e) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, username: value }));
      if (touched.username) {
        setErrors((prev) => ({
          ...prev,
          username: validateUsername(value),
        }));
      }
    },
    [touched.username]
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

  // Handle blur events to mark fields as touched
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

  const handleUsernameBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, username: true }));
    setErrors((prev) => ({
      ...prev,
      username: validateUsername(formData.username),
    }));
  }, [formData.username]);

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
      // Re-validate confirm password when password changes
      confirmPassword: touched.confirmPassword 
        ? validateConfirmPassword(formData.confirmPassword, formData.password)
        : prev.confirmPassword,
    }));
  }, [formData.password, formData.confirmPassword, touched.confirmPassword]);

  const handleConfirmPasswordChange = useCallback(
    (e) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, confirmPassword: value }));
      if (touched.confirmPassword) {
        setErrors((prev) => ({
          ...prev,
          confirmPassword: validateConfirmPassword(value, formData.password),
        }));
      }
    },
    [touched.confirmPassword, formData.password]
  );

  const handleConfirmPasswordBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, confirmPassword: true }));
    setErrors((prev) => ({
      ...prev,
      confirmPassword: validateConfirmPassword(formData.confirmPassword, formData.password),
    }));
  }, [formData.confirmPassword, formData.password]);

  const handleReferredByChange = useCallback(
    (e) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, referredBy: value }));
      setErrors((prev) => ({
        ...prev,
        referredBy: '',
      }));
    },
    []
  );

  // Toggle password visibility
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  // Toggle confirm password visibility
  const toggleConfirmPasswordVisibility = useCallback(() => {
    setShowConfirmPassword((prev) => !prev);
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
        const errorMessage = response.message || 'Email is already registered. Please login instead.';
        setOtpError(errorMessage);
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
      setOtpError(errorMessage || 'Failed to send OTP. Please try again.');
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

  // Handle Step 1 form submission with validation (no API call - done at final step)
  const handleContinueToAgreement = useCallback(
    (e) => {
      e.preventDefault();

      // Check if OTP is verified - if not, don't proceed
      if (!otpVerified) {
        return;
      }

      // Mark all fields as touched
      setTouched({
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        password: true,
      });

      // Validate all fields
      const firstNameError = validateFirstName(formData.firstName);
      const lastNameError = validateLastName(formData.lastName);
      const usernameError = validateUsername(formData.username);
      const emailError = validateEmail(formData.email);
      const passwordError = validatePassword(formData.password);
      const confirmPasswordError = validateConfirmPassword(formData.confirmPassword, formData.password);

      setErrors({
        firstName: firstNameError,
        lastName: lastNameError,
        username: usernameError,
        email: emailError,
        password: passwordError,
        confirmPassword: confirmPasswordError,
        documentType: '',
        documentFile: '',
        selfieFile: '',
      });

      // If there are validation errors, don't proceed
      if (firstNameError || lastNameError || usernameError || emailError || passwordError || confirmPasswordError) {
        return;
      }

      // Validation passed - proceed to next step
      setCurrentStep(2);
    },
    [formData, errors, walletAddress, networkType, otpVerified, otpStep, otp, handleSendOtp, handleVerifyOtp]
  );

  const handleAgreeContinue = useCallback(() => {
    if (agreedToTerms) {
      setCurrentStep(3);
    }
  }, [agreedToTerms]);

  // Handle document upload
  const handleDocumentUpload = useCallback(async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setDocumentFile(file);
      setUploadedDocumentName(file.name);
      setErrors((prev) => ({ ...prev, documentFile: '' }));
    }
  }, []);

  // Handle selfie upload
  const handleSelfieUpload = useCallback(async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelfieFile(file);
      setUploadedSelfieName(file.name);
      setErrors((prev) => ({ ...prev, selfieFile: '' }));
    }
  }, []);

  // Handle document type change
  const handleDocumentTypeChange = useCallback((e) => {
    const value = e.target.value;
    setDocumentType(value);
    setErrors((prev) => ({
      ...prev,
      documentType: validateDocumentType(value),
    }));
  }, []);

  // Handle KYC verification submission
  const handleSubmitVerification = useCallback(async () => {
    // Validate privacy policy agreement
    if (!kycPrivacyAgreed) {
      setErrors((prev) => ({
        ...prev,
        kycPrivacyAgreed: 'You must agree to the privacy policy to continue',
      }));
      return;
    }

    // Validate country selection
    if (!selectedCountry || !selectedCountry.trim()) {
      setErrors((prev) => ({
        ...prev,
        country: 'Please select your country',
      }));
      return;
    }

    // Validate all required fields before proceeding
    if (!formData.email || !formData.email.trim()) {
      setErrors((prev) => ({
        ...prev,
        email: 'Email is required',
      }));
      return;
    }

    if (!formData.password || !formData.password.trim()) {
      setErrors((prev) => ({
        ...prev,
        password: 'Password is required',
      }));
      return;
    }

    if (!formData.username || !formData.username.trim()) {
      setErrors((prev) => ({
        ...prev,
        username: 'Username is required',
      }));
      return;
    }

    if (!walletAddress || !walletAddress.trim()) {
      setErrors((prev) => ({
        ...prev,
        walletAddress: 'Wallet address is required',
      }));
      return;
    }

    setErrors((prev) => ({
      ...prev,
      kycPrivacyAgreed: '',
      country: '',
      email: '',
      password: '',
      username: '',
      walletAddress: '',
    }));

    setIsLoading(true);

    try {
      // Step 1: Register the user first with all form data
      const registrationData = {
        email: formData.email.trim(),
        password: formData.password,
        firstName: formData.firstName?.trim() || undefined,
        lastName: formData.lastName?.trim() || undefined,
        username: formData.username.trim(),
        walletAddress: walletAddress.trim(),
        networkType: 'solana',
        // documentType is not part of RegisterDto - removed
        termsAccepted: agreedToTerms,
        referredBy: formData.referredBy?.trim() || undefined,
        country: selectedCountry.trim(),
      };

      // Register user account
      const registrationResponse = await api.registerCreator(
        registrationData,
        null, // No document file
        null  // No selfie file
      );

      // Check if there's a conflict (409) - could be email or username
      if (registrationResponse?.conflict) {
        const conflictType = registrationResponse?.type || 'email';
        
        if (conflictType === 'username') {
          setFormData((prev) => ({ ...prev, username: '' }));
          setTouched((prev) => ({ ...prev, username: false }));
          setErrors((prev) => ({ ...prev, username: 'Username is already taken. Please try a different username.' }));
        } else {
          setFormData((prev) => ({ ...prev, email: '' }));
          setTouched((prev) => ({ ...prev, email: false }));
          setErrors((prev) => ({ ...prev, email: 'Email already exists. Please try a different email.' }));
        }
        
        setIsLoading(false);
        return;
      }

      // Step 2: After successful registration, start KYC verification
      // Note: For localhost development, redirectUrl domain must be registered in Shufti dashboard
      // Backend will use FRONTEND_URL from env if redirectUrl is not provided
      let redirectUrl = undefined;
      
      if (typeof window !== 'undefined') {
        const isLocalhost = window.location.hostname === 'localhost' || 
                           window.location.hostname === '127.0.0.1';
        
        // Only set redirectUrl for non-localhost (production/staging)
        // For localhost, backend should use FRONTEND_URL from environment
        if (!isLocalhost) {
          redirectUrl = `${window.location.origin}/sign-up?role=creator&kyc=complete`;
        }
        // For localhost: Don't send redirectUrl, let backend handle it via FRONTEND_URL env
      }

      const kycResponse = await api.startKyc({
        email: formData.email.trim(),
        country: selectedCountry.trim(),
        redirectUrl, // undefined for localhost (uses backend FRONTEND_URL), set for production
      });

      // Store KYC reference in sessionStorage
      if (kycResponse.reference && typeof window !== 'undefined') {
        sessionStorage.setItem('kycReference', kycResponse.reference);
      }

      // Step 3: Redirect user to KYC verification URL
      if (kycResponse.verificationUrl || kycResponse.verification_url) {
        const verificationUrl = kycResponse.verificationUrl || kycResponse.verification_url;
        window.location.href = verificationUrl;
      } else {
        // If no verification URL, show success modal
        setShowSuccessModal(true);
        setIsLoading(false);
      }
    } catch (error) {
      // Error toast is already shown by api.registerCreator() or api.startKyc()
      console.error('Registration or KYC verification failed:', error);
      setIsLoading(false);
    }
  }, [kycPrivacyAgreed, selectedCountry, formData, walletAddress, documentType, agreedToTerms, touched]);

  // Handle wallet connection callback (called when wallet connects via WalletConnectButton)
  const handleWalletConnected = useCallback(() => {
    // Wallet is already connected via SolanaProvider
    // This callback is called after successful connection
        // Clear any previous errors
        setErrors((prev) => ({
          ...prev,
          walletAddress: '',
          networkType: '',
        }));
  }, []);

  // Handle complete setup - send final registration with all data
  const handleCompleteSetup = useCallback(async () => {
    // Validate all required fields (no document files required)
    const walletAddressError = validateWalletAddress(walletAddress);
    const networkTypeError = validateNetworkType(networkType || 'ethereum');

    setErrors((prev) => ({
      ...prev,
      walletAddress: walletAddressError,
      networkType: networkTypeError,
    }));

    if (walletAddressError || networkTypeError) {
      return;
    }

    setIsLoading(true);

    try {
      // Validate required fields before sending
      if (!formData.email || !formData.email.trim()) {
        setErrors((prev) => ({ ...prev, email: 'Email is required' }));
        setIsLoading(false);
        return;
      }

      if (!formData.password || !formData.password.trim()) {
        setErrors((prev) => ({ ...prev, password: 'Password is required' }));
        setIsLoading(false);
        return;
      }

      if (!formData.confirmPassword || !formData.confirmPassword.trim()) {
        setErrors((prev) => ({ ...prev, confirmPassword: 'Please confirm your password' }));
        setIsLoading(false);
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        setErrors((prev) => ({ ...prev, confirmPassword: 'Passwords do not match' }));
        setIsLoading(false);
        return;
      }

      if (!formData.username || !formData.username.trim()) {
        setErrors((prev) => ({ ...prev, username: 'Username is required' }));
        setIsLoading(false);
        return;
      }

      // Prepare data for API call (no files needed)
      const finalData = {
        email: formData.email.trim(),
        password: formData.password, // Don't trim password
        firstName: formData.firstName?.trim() || undefined,
        lastName: formData.lastName?.trim() || undefined,
        username: formData.username.trim(),
        walletAddress: walletAddress.trim(),
        networkType: 'solana',
        documentType: documentType?.trim() || 'none', // Default to 'none' if not provided
        termsAccepted: agreedToTerms, // Send true if user agreed to terms, false otherwise
        referredBy: formData.referredBy?.trim() || undefined, // Include referral code if provided
      };

      // Call API with complete data (no files)
      const response = await api.registerCreator(finalData, null, null);

      // Check if there's a conflict (409) - could be email or username
      if (response?.conflict) {
        const conflictType = response?.type || 'email';
        
        if (conflictType === 'username') {
          // Username already taken - clear username and show error
          setFormData((prev) => ({ ...prev, username: '' }));
          setTouched((prev) => ({ ...prev, username: false }));
          setErrors((prev) => ({ ...prev, username: 'Username is already taken. Please try a different username.' }));
        } else {
          // Email already registered - clear email and show error
          setFormData((prev) => ({ ...prev, email: '' }));
          setTouched((prev) => ({ ...prev, email: false }));
          setErrors((prev) => ({ ...prev, email: 'Email already exists. Please try a different email.' }));
        }
        
        // Go back to step 1 to fix the issue
        setCurrentStep(1);
        setIsLoading(false);
        return;
      }

      // Registration successful - redirect to sign-in
      router.push('/sign-in?type=creator');
    } catch (error) {
      // Error toast is shown automatically by api.registerCreator()
      // Only log non-409 errors
      if (error.response?.status !== 409) {
        console.error('Final registration failed:', error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [formData, walletAddress, networkType, agreedToTerms, documentType, router]);

  const handleContinueToWallet = useCallback(() => {
    setShowSuccessModal(false);
    // After KYC verification success, complete the setup
    handleCompleteSetup();
  }, [handleCompleteSetup]);

  const steps = [
    { number: 1, label: 'Sign Up', completed: currentStep > 1 },
    { number: 2, label: 'Agreement', completed: currentStep > 2 },
    { number: 3, label: 'Wallet', completed: currentStep > 3 },
    { number: 4, label: 'KYC', completed: false },
  ];

  return (
    <div className="min-h-screen relative flex items-stretch lg:items-center justify-center p-4 lg:p-8 animate-fade-in overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-linear-to-br from-[#1a0033] via-[#2d0052] to-[#1a0033]">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_30%_40%,#ff00ff_0%,#d600ff_25%,transparent_60%)] opacity-40"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_70%_60%,#8b00ff_0%,transparent_50%)] opacity-30"></div>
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

      {/* KYC Verification Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md mx-4 bg-white/10 backdrop-blur-2xl rounded-3xl p-8 border border-white/20 shadow-2xl text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-green-500 to-green-600 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">KYC Verification Successful!</h2>
            <p className="text-purple-200 text-sm mb-2">
              Great news! Your identity verification has been successfully completed.
            </p>
            <p className="text-purple-200 text-sm mb-6">
              You can now complete your account setup and start earning Web3 assets from your content.
            </p>
            <button
              onClick={handleContinueToWallet}
              className="w-full h-12 bg-linear-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold shadow-lg shadow-green-500/40 rounded-2xl transition-all"
            >
              Complete Setup
            </button>
          </div>
        </div>
      )}


      <div className="w-full max-w-7xl grid lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-12 items-center relative z-10">
        {/* Left Section - Benefits & Features */}
        <div className="flex flex-col justify-center space-y-6 lg:space-y-8 text-white animate-slide-in-left py-8 lg:py-0">
          {/* Header */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-[#D100FF] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-purple-500/40">
                <Sparkles className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl lg:text-4xl font-bold tracking-tight">Become a Creator</h1>
                <p className="text-purple-300 text-xs lg:text-sm">Start earning from your passion</p>
              </div>
            </div>
          </div>

          {/* Feature List */}
          <div className="space-y-4 lg:space-y-5">
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-linear-to-br from-purple-600 to-purple-700 flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/30">
                <DollarSign className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-white">Earn Web3 assets from subscriptions & tips</p>
              </div>
            </div>
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-linear-to-br from-purple-600 to-purple-700 flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/30">
                <Video className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-white">Live streaming with HD quality</p>
              </div>
            </div>
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-linear-to-br from-purple-600 to-purple-700 flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/30">
                <BarChart3 className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-white">Advanced analytics dashboard</p>
              </div>
            </div>
            <div className="flex items-start gap-3 lg:gap-4">
              <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-linear-to-br from-purple-600 to-purple-700 flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/30">
                <Users className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-white">Build and engage your community</p>
              </div>
            </div>
          </div>

          {/* Creator Benefits Card */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl lg:rounded-3xl p-5 lg:p-6 border border-white/10 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <Crown className="w-5 h-5 text-yellow-400" />
              <h3 className="text-lg lg:text-xl font-bold text-white">Creator Benefits</h3>
            </div>
            <div className="space-y-3">
              {/* <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <p className="text-xs lg:text-sm text-purple-200">Only 15% platform fee - keep 85% of your earnings</p>
              </div> */}
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <p className="text-xs lg:text-sm text-purple-200">Instant Web3 payouts to your wallet</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <p className="text-xs lg:text-sm text-purple-200">Complete control over your content and pricing</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <p className="text-xs lg:text-sm text-purple-200">Powerful tools for engagement and growth</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Section - Multi-Step Form */}
        <div className="flex items-center justify-center animate-slide-in-right py-8 lg:py-0">
          <div className="w-full max-w-lg bg-white/10 backdrop-blur-2xl rounded-3xl p-6 lg:p-8 border border-white/20 shadow-2xl shadow-black/20">
            {/* Step 1: Sign Up */}
            {currentStep === 1 && (
              <>
                <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-[#D100FF] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-purple-500/40">
                    <Sparkles className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
                  </div>
                </div>

                <div className="text-center mb-4 lg:mb-5">
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">Create Creator Account</h2>
                  <p className="text-purple-200 text-xs lg:text-sm">Start monetizing your content today</p>
                </div>

                {/* <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] rounded-full shadow-lg shadow-purple-500/30">
                    <TrendingUp className="w-3.5 h-3.5 text-white" />
                    <span className="text-xs font-semibold text-white">Only 15% Platform Fee</span>
                  </div>
                </div> */}

                {/* Step Indicator */}
                <div className="flex items-center justify-between mb-5 lg:mb-6">
                  {steps.map((step, index) => (
                    <div key={step.number} className="flex items-center flex-1">
                      <div className="flex flex-col items-center flex-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                            currentStep === step.number
                              ? 'bg-linear-to-r from-[#D100FF] to-[#8B5CF6] text-white shadow-lg shadow-purple-500/30'
                              : step.completed
                                ? 'bg-green-500 text-white'
                                : 'bg-white/10 text-purple-400'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : step.number}
                        </div>
                        <div
                          className={`text-[10px] mt-1 ${
                            currentStep === step.number ? 'text-white font-medium' : 'text-purple-400'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                      {index < steps.length - 1 && <div className="flex-1 h-0.5 bg-white/10 mx-1 mb-4"></div>}
                    </div>
                  ))}
                </div>

                {/* Success Message */}
                {successMessage && (
                  <div className="mb-4 p-3 bg-green-500/20 border border-green-500/40 rounded-xl flex items-center gap-2 text-green-300 text-sm backdrop-blur-sm">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                <form onSubmit={otpStep === 'email' ? handleSendOtp : otpStep === 'otp' ? handleVerifyOtp : handleContinueToAgreement} className="space-y-3 lg:space-y-3.5 notranslate">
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
                        className={`w-full pl-10 pr-4 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed notranslate ${
                          touched.email && errors.email
                            ? 'border-red-500 focus:border-red-500'
                            : 'border-white/20 focus:border-purple-500'
                        }`}
                      />
                    </div>
                    {touched.email && errors.email && (
                      <div className="flex items-center gap-1.5 text-red-400 text-xs">
                        <AlertCircle className="w-3 h-3 shrink-0" />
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
                        className="w-full h-10 text-center text-sm lg:text-base bg-white/10 border border-white/20 text-white placeholder:text-purple-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl tracking-wider notranslate"
                      />
                      {otpError && (
                        <div className="flex items-center gap-1.5 text-red-400 text-xs">
                          <AlertCircle className="w-3 h-3 shrink-0" />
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
                      <div className="grid grid-cols-2 gap-2 lg:gap-3">
                        <div className="space-y-1.5">
                          <label className="text-xs lg:text-sm font-medium text-white">First Name</label>
                          <input
                            type="text"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleFirstNameChange}
                            onBlur={handleFirstNameBlur}
                            className={`w-full h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl px-4 notranslate ${
                              touched.firstName && errors.firstName
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-purple-500'
                            }`}
                          />
                          {touched.firstName && errors.firstName && (
                            <div className="flex items-center gap-1.5 text-red-400 text-xs">
                              <AlertCircle className="w-3 h-3 shrink-0" />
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
                            className={`w-full h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl px-4 notranslate ${
                              touched.lastName && errors.lastName
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-purple-500'
                            }`}
                          />
                          {touched.lastName && errors.lastName && (
                            <div className="flex items-center gap-1.5 text-red-400 text-xs">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              <span>{errors.lastName}</span>
                            </div>
                          )}
                        </div>
                      </div>

                  <div className="space-y-1.5">
                    <label className="text-xs lg:text-sm font-medium text-white">Creator Username</label>
                    <div className="relative">
                      <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleUsernameChange}
                        onBlur={handleUsernameBlur}
                        className={`w-full pl-10 pr-4 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl notranslate ${
                          touched.username && errors.username
                            ? 'border-red-500 focus:border-red-500'
                            : 'border-white/20 focus:border-purple-500'
                        }`}
                      />
                    </div>
                    {touched.username && errors.username && (
                      <div className="flex items-center gap-1.5 text-red-400 text-xs">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span>{errors.username}</span>
                      </div>
                    )}
                  </div>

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
                            className={`w-full pl-10 pr-10 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl notranslate ${
                              touched.password && errors.password
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-purple-500'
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
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.password}</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs lg:text-sm font-medium text-white">Confirm Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleConfirmPasswordChange}
                            onBlur={handleConfirmPasswordBlur}
                            placeholder="Confirm your password"
                            className={`w-full pl-10 pr-10 h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl notranslate ${
                              touched.confirmPassword && errors.confirmPassword
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-white/20 focus:border-purple-500'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={toggleConfirmPasswordVisibility}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-200 transition-colors"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {touched.confirmPassword && errors.confirmPassword && (
                          <div className="flex items-center gap-1.5 text-red-400 text-xs">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.confirmPassword}</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs lg:text-sm font-medium text-white">Referral Code</label>
                        <input
                          type="text"
                          name="referredBy"
                          value={formData.referredBy}
                          onChange={handleReferredByChange}
                          placeholder="Enter referral code (optional)"
                          className={`w-full h-10 text-sm lg:text-base bg-white/10 border text-white placeholder:text-purple-300 focus:ring-2 focus:ring-purple-500/20 focus:outline-none backdrop-blur-sm rounded-2xl px-4 notranslate ${
                            errors.referredBy
                              ? 'border-red-500 focus:border-red-500'
                              : 'border-white/20 focus:border-purple-500'
                          }`}
                        />
                        {errors.referredBy && (
                          <div className="flex items-center gap-1.5 text-red-400 text-xs">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.referredBy}</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Submit Button - Changes based on OTP step */}
                  {otpStep === 'email' && (
                    <button
                      type="submit"
                      disabled={sendOtpDisabled || !formData.email || (touched.email && errors.email)}
                      className="w-full h-11 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] text-white font-semibold text-sm lg:text-base shadow-lg shadow-purple-500/40 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Send OTP'}
                      {countdown === 0 && <ArrowRight className="w-4 h-4 ml-2" />}
                    </button>
                  )}

                  {otpStep === 'otp' && (
                    <button
                      type="submit"
                      disabled={verifyOtpLoading || otp.length !== 6}
                      className="w-full h-11 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] text-white font-semibold text-sm lg:text-base shadow-lg shadow-purple-500/40 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      {verifyOtpLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        <>
                          Verify OTP
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )}
                    </button>
                  )}

                  {otpVerified && (
                    <button
                      type="submit"
                      disabled={!isStep1Valid || (touched.firstName && errors.firstName) || (touched.lastName && errors.lastName) || (touched.username && errors.username) || (touched.password && errors.password) || (touched.confirmPassword && errors.confirmPassword)}
                      className="w-full h-11 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] text-white font-semibold text-sm lg:text-base shadow-lg shadow-purple-500/40 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      Continue
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </button>
                  )}
                </form>

                {/* Show Sign In link and Back to Home only after OTP is verified */}
                {otpVerified && (
                  <>
                    <div className="mt-4 lg:mt-5 text-center">
                      <p className="text-xs lg:text-sm text-purple-200">
                        Already have an account?{' '}
                        <Link href="/sign-in" className="text-white font-semibold hover:text-purple-300 transition-colors">
                          Sign In
                        </Link>
                      </p>
                    </div>

                    <Link href="/">
                      <button className="mt-4 lg:mt-5 w-full h-9 flex items-center justify-center gap-2 text-purple-200 hover:text-white transition-all text-xs lg:text-sm rounded-full hover:bg-white/10 hover:backdrop-blur-sm hover:border hover:border-white/20">
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                      </button>
                    </Link>
                  </>
                )}
              </>
            )}

            {/* Step 2: Agreement */}
            {currentStep === 2 && (
              <>
                <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-[#D100FF] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-purple-500/40">
                    <Shield className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
                  </div>
                </div>

                <div className="text-center mb-4 lg:mb-5">
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">Age & Identity Verification</h2>
                  <p className="text-purple-200 text-xs lg:text-sm">Please read and agree to continue</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-between mb-5 lg:mb-6">
                  {steps.map((step, index) => (
                    <div key={step.number} className="flex items-center flex-1">
                      <div className="flex flex-col items-center flex-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                            currentStep === step.number
                              ? 'bg-linear-to-r from-[#D100FF] to-[#8B5CF6] text-white shadow-lg shadow-purple-500/30'
                              : step.completed
                                ? 'bg-green-500 text-white'
                                : 'bg-white/10 text-purple-400'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : step.number}
                        </div>
                        <div
                          className={`text-[10px] mt-1 ${
                            currentStep === step.number ? 'text-white font-medium' : 'text-purple-400'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                      {index < steps.length - 1 && <div className="flex-1 h-0.5 bg-white/10 mx-1 mb-4"></div>}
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
                      className="mt-1 h-4 w-4 rounded border-white/30 bg-white/10 text-purple-500 focus:ring-purple-500 focus:ring-2"
                    />
                    <label htmlFor="terms" className="text-xs lg:text-sm text-purple-200 leading-relaxed cursor-pointer">
                      I have read and agree to the Age and Identity Verification terms. I confirm that I am at least 18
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
                    className="flex-1 h-11 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] text-white font-semibold text-sm lg:text-base shadow-lg shadow-purple-500/40 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    I Agree - Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </button>
                </div>
              </>
            )}

            {/* Step 3: Wallet Connection */}
            {currentStep === 3 && (
              <>
                <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-[#D100FF] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-purple-500/40">
                    <WalletIcon className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
                  </div>
                </div>

                <div className="text-center mb-4 lg:mb-5">
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">Connect Web3 Wallet</h2>
                  <p className="text-purple-200 text-xs lg:text-sm">Connect your wallet to receive payments</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-between mb-5 lg:mb-6">
                  {steps.map((step, index) => (
                    <div key={step.number} className="flex items-center flex-1">
                      <div className="flex flex-col items-center flex-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                            currentStep === step.number
                              ? 'bg-linear-to-r from-[#D100FF] to-[#8B5CF6] text-white shadow-lg shadow-purple-500/30'
                              : step.completed
                                ? 'bg-green-500 text-white'
                                : 'bg-white/10 text-purple-400'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : step.number}
                        </div>
                        <div
                          className={`text-[10px] mt-1 ${
                            currentStep === step.number ? 'text-white font-medium' : 'text-purple-400'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                      {index < steps.length - 1 && <div className="flex-1 h-0.5 bg-white/10 mx-1 mb-4"></div>}
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  {/* Wallet Connection Section */}
                  {!walletConnected ? (
                    <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                      <div className="flex justify-center mb-4">
                        <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                          <WalletIcon className="w-8 h-8 text-white" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-white text-center mb-2">Connect Your Wallet</h3>
                      <p className="text-sm text-purple-200 text-center mb-6">
                        Connect your Solana wallet to receive subscription payments, tips, and PPV earnings instantly.
                      </p>
                      <div className="flex flex-col gap-3">
                        <div className="flex justify-center">
                          <WalletConnectButton onWalletConnected={handleWalletConnected} />
                        </div>
                        <button
                          onClick={() => setCurrentStep(2)}
                          className="w-full h-12 bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white font-semibold text-sm lg:text-base rounded-2xl transition-all flex items-center justify-center"
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Back
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                        <div className="flex justify-center mb-4">
                          <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                            <WalletIcon className="w-8 h-8 text-white" />
                          </div>
                        </div>
                        <h3 className="text-xl font-bold text-white text-center mb-2">Connect Your Wallet</h3>
                        <p className="text-sm text-purple-200 text-center mb-6">
                          Connect your Web3 wallet to receive subscription payments, tips, and PPV earnings instantly.
                        </p>

                        {/* Wallet Connected Status */}
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 p-3 bg-green-500/10 backdrop-blur-sm rounded-xl border border-green-500/30">
                            <Check className="w-5 h-5 text-green-500" />
                            <span className="text-sm font-semibold text-white">Wallet Connected</span>
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 p-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                              <span className="text-sm text-purple-200 flex-1 truncate">{walletAddress}</span>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(walletAddress);
                                }}
                                className="text-purple-300 hover:text-white transition-colors"
                                title="Copy address"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            </div>
                            {errors.walletAddress && (
                              <div className="flex items-center gap-1.5 text-red-400 text-xs">
                                <AlertCircle className="w-3 h-3 shrink-0" />
                                <span>{errors.walletAddress}</span>
                              </div>
                            )}
                          </div>
                            <div className="space-y-1.5">
                              <div className="p-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                                <p className="text-xs text-purple-300 mb-1">Network</p>
                              <p className="text-sm text-white font-medium capitalize">Solana</p>
                              </div>
                              {errors.networkType && (
                                <div className="flex items-center gap-1.5 text-red-400 text-xs">
                                  <AlertCircle className="w-3 h-3 shrink-0" />
                                  <span>{errors.networkType}</span>
                                </div>
                              )}
                            </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 text-center">
                              <DollarSign className="w-6 h-6 text-purple-400 mx-auto mb-2" />
                              <p className="text-xs text-purple-300">Instant Payouts</p>
                            </div>
                            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 text-center">
                              <Shield className="w-6 h-6 text-green-400 mx-auto mb-2" />
                              <p className="text-xs text-purple-300">Secure & Encrypted</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => setCurrentStep(2)}
                          className="flex-1 h-12 bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white font-semibold text-sm lg:text-base rounded-2xl transition-all flex items-center justify-center"
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Back
                        </button>
                        <button
                          onClick={() => setCurrentStep(4)}
                          disabled={!walletConnected}
                          className="flex-1 h-12 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] text-white font-semibold shadow-lg shadow-purple-500/40 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                          Continue
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}

            {/* Step 4: KYC Verification */}
            {currentStep === 4 && (
              <>
                <div className="flex justify-center mb-4 lg:mb-5">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-linear-to-br from-[#D100FF] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-purple-500/40">
                    <FileText className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
                  </div>
                </div>

                <div className="text-center mb-4 lg:mb-5">
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-1.5">KYC Verification</h2>
                  <p className="text-purple-200 text-xs lg:text-sm">Verify your identity to ensure platform safety</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-between mb-5 lg:mb-6">
                  {steps.map((step, index) => (
                    <div key={step.number} className="flex items-center flex-1">
                      <div className="flex flex-col items-center flex-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                            currentStep === step.number
                              ? 'bg-linear-to-r from-[#D100FF] to-[#8B5CF6] text-white shadow-lg shadow-purple-500/30'
                              : step.completed
                                ? 'bg-green-500 text-white'
                                : 'bg-white/10 text-purple-400'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : step.number}
                        </div>
                        <div
                          className={`text-[10px] mt-1 ${
                            currentStep === step.number ? 'text-white font-medium' : 'text-purple-400'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                      {index < steps.length - 1 && <div className="flex-1 h-0.5 bg-white/10 mx-1 mb-4"></div>}
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  {/* Wallet Connected Badge */}
                  <div className="flex items-center gap-2 p-3 bg-green-500/10 backdrop-blur-sm rounded-xl border border-green-500/30">
                    <Check className="w-5 h-5 text-green-500" />
                    <div>
                      <p className="text-sm font-bold text-white">Wallet Connected!</p>
                      <p className="text-xs text-green-300">Now let&apos;s verify your identity to complete setup.</p>
                    </div>
                  </div>

                  {/* Info Box */}
                  <div className="flex items-start gap-3 p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                    <Shield className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                    <div className="text-xs lg:text-sm text-purple-200">
                      <p className="font-semibold text-white mb-1">KYC Verification</p>
                      <p>
                        To ensure platform safety and comply with regulations, we need to verify your identity. Your
                        data is processed securely and in compliance with our privacy policy.
                      </p>
                    </div>
                  </div>

                  {/* Country Selection */}
                  <div className="space-y-2">
                    <label htmlFor="country" className="text-sm font-semibold text-white">
                      Select Your Country <span className="text-red-400">*</span>
                    </label>
                    <Select
                      value={selectedCountry}
                      onValueChange={(value) => {
                        setSelectedCountry(value);
                        setCountrySearch('');
                        setIsCountryDropdownOpen(false);
                        setErrors((prev) => ({
                          ...prev,
                          country: '',
                        }));
                      }}
                      onOpenChange={(open) => {
                        setIsCountryDropdownOpen(open);
                        if (!open) {
                          setCountrySearch('');
                        }
                      }}
                    >
                      <SelectTrigger
                        id="country"
                        className="w-full h-11 bg-white/10 border-white/20 hover:bg-white/15 hover:border-white/30 rounded-2xl backdrop-blur-sm text-white [&>span]:text-white [&>span[data-placeholder]]:text-purple-300 [&_svg]:text-white/70"
                      >
                        <SelectValue placeholder="Select your country" />
                      </SelectTrigger>
                      <SelectContent 
                        className="max-h-[300px] bg-[#1a0a2e]/95 backdrop-blur-xl border-white/20 rounded-xl text-white p-0 overflow-hidden"
                        onOpenAutoFocus={(e) => {
                          // Prevent auto-focus on first item, let search input handle it
                          e.preventDefault();
                        }}
                      >
                        {/* Search Input - Sticky at top */}
                        <div className="sticky top-0 z-20 bg-[#1a0a2e]/95 backdrop-blur-xl border-b border-white/10 p-2">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-300 pointer-events-none" />
                            <input
                              type="text"
                              placeholder="Search country..."
                              value={countrySearch}
                              onChange={(e) => {
                                e.stopPropagation();
                                const value = e.target.value;
                                setCountrySearch(value);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                              }}
                              onFocus={(e) => {
                                e.stopPropagation();
                              }}
                              onKeyDown={(e) => {
                                // Handle Enter key
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const firstMatch = filteredCountries[0];
                                  if (firstMatch) {
                                    setSelectedCountry(firstMatch.code);
                                    setCountrySearch('');
                                    setIsCountryDropdownOpen(false);
                                  }
                                  return;
                                }
                                // Handle Escape key
                                if (e.key === 'Escape') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (countrySearch) {
                                    setCountrySearch('');
                                  } else {
                                    setIsCountryDropdownOpen(false);
                                  }
                                  return;
                                }
                                // For all other keys (including typing), don't stop propagation
                                // This allows normal typing to work
                                // Only stop propagation for special keys that might close the dropdown
                                if (e.key === 'Tab') {
                                  e.stopPropagation();
                                }
                              }}
                              autoFocus
                              className="notranslate w-full pl-9 pr-3 py-2 text-sm bg-white/10 border border-white/20 rounded-lg text-white placeholder:text-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                            />
                          </div>
                        </div>
                        {/* Filtered Countries List */}
                        <div className="max-h-[240px] overflow-y-auto">
                          {filteredCountries.length > 0 ? (
                            filteredCountries.map((country) => {
                              // Highlight matching text (optional enhancement)
                              const searchLower = countrySearch.toLowerCase();
                              const countryNameLower = country.name.toLowerCase();
                              const matchIndex = countryNameLower.indexOf(searchLower);
                              
                              return (
                                <SelectItem
                                  key={country.code}
                                  value={country.code}
                                  className="text-white hover:bg-white/10 focus:bg-white/10 cursor-pointer data-[highlighted]:bg-white/10 data-[highlighted]:text-white"
                                >
                                  {matchIndex >= 0 && countrySearch ? (
                                    <>
                                      {country.name.substring(0, matchIndex)}
                                      <span className="bg-purple-500/30 font-semibold">
                                        {country.name.substring(matchIndex, matchIndex + countrySearch.length)}
                                      </span>
                                      {country.name.substring(matchIndex + countrySearch.length)}
                                    </>
                                  ) : (
                                    country.name
                                  )}
                                </SelectItem>
                              );
                            })
                          ) : (
                            <div className="px-4 py-6 text-center text-purple-300 text-sm">
                              {countrySearch ? (
                                <>No countries found matching &quot;<span className="font-semibold">{countrySearch}</span>&quot;</>
                              ) : (
                                'No countries available'
                              )}
                            </div>
                          )}
                        </div>
                      </SelectContent>
                    </Select>
                    {errors.country && (
                      <div className="flex items-center gap-1.5 text-red-400 text-xs">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span>{errors.country}</span>
                      </div>
                    )}
                  </div>

                  {/* Privacy Policy Agreement */}
                  <div className="flex items-start gap-3 p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                    <input
                      id="kycPrivacy"
                      type="checkbox"
                      checked={kycPrivacyAgreed}
                      onChange={(e) => {
                        setKycPrivacyAgreed(e.target.checked);
                        setErrors((prev) => ({
                          ...prev,
                          kycPrivacyAgreed: '',
                        }));
                      }}
                      className="mt-1 h-4 w-4 rounded border-white/30 bg-white/10 text-purple-500 focus:ring-purple-500 focus:ring-2"
                    />
                    <label htmlFor="kycPrivacy" className="text-xs lg:text-sm text-purple-200 leading-relaxed cursor-pointer">
                      I have read and agree to the{' '}
                      <Link href="/privacy-policy" target="_blank" className="text-white font-semibold hover:text-purple-300 underline">
                        Privacy Policy
                      </Link>
                      . I confirm that I understand how my data will be processed for identity verification purposes.
                    </label>
                  </div>
                  {errors.kycPrivacyAgreed && (
                    <div className="flex items-center gap-1.5 text-red-400 text-xs ml-4">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{errors.kycPrivacyAgreed}</span>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={() => setCurrentStep(3)}
                      className="flex-1 h-11 bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white font-semibold text-sm lg:text-base rounded-2xl transition-all flex items-center justify-center"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Back
                    </button>
                    <button
                      onClick={handleSubmitVerification}
                      disabled={!kycPrivacyAgreed || !selectedCountry || isLoading}
                      className="flex-1 h-11 bg-linear-to-r from-[#D100FF] to-[#8B5CF6] hover:from-[#DA00FF] hover:to-[#7C3AED] text-white font-semibold text-sm lg:text-base shadow-lg shadow-purple-500/40 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Starting Verification...
                        </>
                      ) : (
                        <>
                          Submit for Verification
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
