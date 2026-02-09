'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, saveToken, getUserRole } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdLogin, MdPersonAdd, MdPerson, MdAdminPanelSettings, MdManageAccounts, MdVerifiedUser, MdSearch } from 'react-icons/md';

const LOGIN_ROUTE_MAP = {
  Superadmin: '/dashboard',
  Admin: '/dashboard',
};

const DEFAULT_LOGIN_TYPE = 'Superadmin';

// Countries list supported by KYC service
const COUNTRIES = [
  { name: 'Afghanistan', code: 'AF' },
  { name: 'Aland Islands', code: 'AX' },
  { name: 'Albania', code: 'AL' },
  { name: 'Algeria', code: 'DZ' },
  { name: 'American Samoa', code: 'AS' },
  { name: 'Andorra', code: 'AD' },
  { name: 'Angola', code: 'AO' },
  { name: 'Anguilla', code: 'AI' },
  { name: 'Antarctica', code: 'AQ' },
  { name: 'Antigua and Barbuda', code: 'AG' },
  { name: 'Argentina', code: 'AR' },
  { name: 'Armenia', code: 'AM' },
  { name: 'Aruba', code: 'AW' },
  { name: 'Australia', code: 'AU' },
  { name: 'Austria', code: 'AT' },
  { name: 'Azerbaijan', code: 'AZ' },
  { name: 'Bahamas', code: 'BS' },
  { name: 'Bahrain', code: 'BH' },
  { name: 'Bangladesh', code: 'BD' },
  { name: 'Barbados', code: 'BB' },
  { name: 'Belarus', code: 'BY' },
  { name: 'Belgium', code: 'BE' },
  { name: 'Belize', code: 'BZ' },
  { name: 'Benin', code: 'BJ' },
  { name: 'Bermuda', code: 'BM' },
  { name: 'Bhutan', code: 'BT' },
  { name: 'Bolivia', code: 'BO' },
  { name: 'Bosnia and Herzegovina', code: 'BA' },
  { name: 'Botswana', code: 'BW' },
  { name: 'Bouvet Island', code: 'BV' },
  { name: 'Brazil', code: 'BR' },
  { name: 'British Indian Ocean Territory', code: 'IO' },
  { name: 'Brunei', code: 'BN' },
  { name: 'Bulgaria', code: 'BG' },
  { name: 'Burkina Faso', code: 'BF' },
  { name: 'Burma (Myanmar)', code: 'MM' },
  { name: 'Burundi', code: 'BI' },
  { name: 'Cambodia', code: 'KH' },
  { name: 'Cameroon', code: 'CM' },
  { name: 'Canada', code: 'CA' },
  { name: 'Cape Verde', code: 'CV' },
  { name: 'Cayman Islands', code: 'KY' },
  { name: 'Central African Republic', code: 'CF' },
  { name: 'Chad', code: 'TD' },
  { name: 'Chile', code: 'CL' },
  { name: 'China', code: 'CN' },
  { name: 'Christmas Island', code: 'CX' },
  { name: 'Cocos (Keeling) Islands', code: 'CC' },
  { name: 'Colombia', code: 'CO' },
  { name: 'Comoros', code: 'KM' },
  { name: 'Congo, Dem. Republic', code: 'CD' },
  { name: 'Congo, Republic', code: 'CG' },
  { name: 'Cook Islands', code: 'CK' },
  { name: 'Costa Rica', code: 'CR' },
  { name: 'Croatia', code: 'HR' },
  { name: 'Cuba', code: 'CU' },
  { name: 'Cyprus', code: 'CY' },
  { name: 'Czech Republic', code: 'CZ' },
  { name: 'Denmark', code: 'DK' },
  { name: 'Djibouti', code: 'DJ' },
  { name: 'Dominica', code: 'DM' },
  { name: 'Dominican Republic', code: 'DO' },
  { name: 'East Timor', code: 'TL' },
  { name: 'Ecuador', code: 'EC' },
  { name: 'Egypt', code: 'EG' },
  { name: 'El Salvador', code: 'SV' },
  { name: 'Equatorial Guinea', code: 'GQ' },
  { name: 'Eritrea', code: 'ER' },
  { name: 'Estonia', code: 'EE' },
  { name: 'Ethiopia', code: 'ET' },
  { name: 'Falkland Islands', code: 'FK' },
  { name: 'Faroe Islands', code: 'FO' },
  { name: 'Fiji', code: 'FJ' },
  { name: 'Finland', code: 'FI' },
  { name: 'France', code: 'FR' },
  { name: 'French Guiana', code: 'GF' },
  { name: 'French Polynesia', code: 'PF' },
  { name: 'French Southern Territories', code: 'TF' },
  { name: 'Gabon', code: 'GA' },
  { name: 'Gambia', code: 'GM' },
  { name: 'Georgia', code: 'GE' },
  { name: 'Germany', code: 'DE' },
  { name: 'Ghana', code: 'GH' },
  { name: 'Gibraltar', code: 'GI' },
  { name: 'Greece', code: 'GR' },
  { name: 'Greenland', code: 'GL' },
  { name: 'Grenada', code: 'GD' },
  { name: 'Guadeloupe', code: 'GP' },
  { name: 'Guam', code: 'GU' },
  { name: 'Guatemala', code: 'GT' },
  { name: 'Guernsey', code: 'GG' },
  { name: 'Guinea', code: 'GN' },
  { name: 'Guinea-Bissau', code: 'GW' },
  { name: 'Guyana', code: 'GY' },
  { name: 'Haiti', code: 'HT' },
  { name: 'Heard Island and McDonald Islands', code: 'HM' },
  { name: 'Honduras', code: 'HN' },
  { name: 'HongKong', code: 'HK' },
  { name: 'Hungary', code: 'HU' },
  { name: 'Iceland', code: 'IS' },
  { name: 'India', code: 'IN' },
  { name: 'Indonesia', code: 'ID' },
  { name: 'Iran', code: 'IR' },
  { name: 'Iraq', code: 'IQ' },
  { name: 'Ireland', code: 'IE' },
  { name: 'Israel', code: 'IL' },
  { name: 'Italy', code: 'IT' },
  { name: 'Ivory Coast', code: 'CI' },
  { name: 'Jamaica', code: 'JM' },
  { name: 'Japan', code: 'JP' },
  { name: 'Jersey', code: 'JE' },
  { name: 'Jordan', code: 'JO' },
  { name: 'Kazakhstan', code: 'KZ' },
  { name: 'Kenya', code: 'KE' },
  { name: 'Kiribati', code: 'KI' },
  { name: 'Korea, Dem. Republic of', code: 'KP' },
  { name: 'Kuwait', code: 'KW' },
  { name: 'Kyrgyzstan', code: 'KG' },
  { name: 'Laos', code: 'LA' },
  { name: 'Latvia', code: 'LV' },
  { name: 'Lebanon', code: 'LB' },
  { name: 'Lesotho', code: 'LS' },
  { name: 'Liberia', code: 'LR' },
  { name: 'Libya', code: 'LY' },
  { name: 'Liechtenstein', code: 'LI' },
  { name: 'Lithuania', code: 'LT' },
  { name: 'Luxembourg', code: 'LU' },
  { name: 'Macau', code: 'MO' },
  { name: 'Macedonia', code: 'MK' },
  { name: 'Madagascar', code: 'MG' },
  { name: 'Malawi', code: 'MW' },
  { name: 'Malaysia', code: 'MY' },
  { name: 'Maldives', code: 'MV' },
  { name: 'Mali', code: 'ML' },
  { name: 'Malta', code: 'MT' },
  { name: 'Man Island', code: 'IM' },
  { name: 'Marshall Islands', code: 'MH' },
  { name: 'Martinique', code: 'MQ' },
  { name: 'Mauritania', code: 'MR' },
  { name: 'Mauritius', code: 'MU' },
  { name: 'Mayotte', code: 'YT' },
  { name: 'Mexico', code: 'MX' },
  { name: 'Micronesia', code: 'FM' },
  { name: 'Moldova', code: 'MD' },
  { name: 'Monaco', code: 'MC' },
  { name: 'Mongolia', code: 'MN' },
  { name: 'Montenegro', code: 'ME' },
  { name: 'Montserrat', code: 'MS' },
  { name: 'Morocco', code: 'MA' },
  { name: 'Mozambique', code: 'MZ' },
  { name: 'Namibia', code: 'NA' },
  { name: 'Nauru', code: 'NR' },
  { name: 'Nepal', code: 'NP' },
  { name: 'Netherlands', code: 'NL' },
  { name: 'Netherlands Antilles', code: 'AN' },
  { name: 'New Caledonia', code: 'NC' },
  { name: 'New Zealand', code: 'NZ' },
  { name: 'Nicaragua', code: 'NI' },
  { name: 'Niger', code: 'NE' },
  { name: 'Nigeria', code: 'NG' },
  { name: 'Niue', code: 'NU' },
  { name: 'Norfolk Island', code: 'NF' },
  { name: 'Northern Mariana Islands', code: 'MP' },
  { name: 'Norway', code: 'NO' },
  { name: 'Oman', code: 'OM' },
  { name: 'Pakistan', code: 'PK' },
  { name: 'Palau', code: 'PW' },
  { name: 'Palestinian Territories', code: 'PS' },
  { name: 'Panama', code: 'PA' },
  { name: 'Papua New Guinea', code: 'PG' },
  { name: 'Paraguay', code: 'PY' },
  { name: 'Peru', code: 'PE' },
  { name: 'Philippines', code: 'PH' },
  { name: 'Pitcairn', code: 'PN' },
  { name: 'Poland', code: 'PL' },
  { name: 'Portugal', code: 'PT' },
  { name: 'Puerto Rico', code: 'PR' },
  { name: 'Qatar', code: 'QA' },
  { name: 'Reunion Island', code: 'RE' },
  { name: 'Romania', code: 'RO' },
  { name: 'Russian Federation', code: 'RU' },
  { name: 'Rwanda', code: 'RW' },
  { name: 'Republic of Kosovo', code: 'XK' },
  { name: 'Saint Barthelemy', code: 'BL' },
  { name: 'Saint Kitts and Nevis', code: 'KN' },
  { name: 'Saint Lucia', code: 'LC' },
  { name: 'Saint Martin', code: 'MF' },
  { name: 'Saint Pierre and Miquelon', code: 'PM' },
  { name: 'Saint Vincent and the Grenadines', code: 'VC' },
  { name: 'Samoa', code: 'WS' },
  { name: 'San Marino', code: 'SM' },
  { name: 'Saudi Arabia', code: 'SA' },
  { name: 'Senegal', code: 'SN' },
  { name: 'Serbia', code: 'RS' },
  { name: 'Seychelles', code: 'SC' },
  { name: 'Sierra Leone', code: 'SL' },
  { name: 'Singapore', code: 'SG' },
  { name: 'Slovakia', code: 'SK' },
  { name: 'Slovenia', code: 'SI' },
  { name: 'Solomon Islands', code: 'SB' },
  { name: 'Somalia', code: 'SO' },
  { name: 'South Africa', code: 'ZA' },
  { name: 'South Georgia and the South Sandwich Islands', code: 'GS' },
  { name: 'South Korea', code: 'KR' },
  { name: 'Spain', code: 'ES' },
  { name: 'Sri Lanka', code: 'LK' },
  { name: 'Sudan', code: 'SD' },
  { name: 'Suriname', code: 'SR' },
  { name: 'Svalbard and Jan Mayen', code: 'SJ' },
  { name: 'Swaziland', code: 'SZ' },
  { name: 'Sweden', code: 'SE' },
  { name: 'Switzerland', code: 'CH' },
  { name: 'Syria', code: 'SY' },
  { name: 'São Tomé and Príncipe', code: 'ST' },
  { name: 'Taiwan', code: 'TW' },
  { name: 'Tajikistan', code: 'TJ' },
  { name: 'Tanzania', code: 'TZ' },
  { name: 'Thailand', code: 'TH' },
  { name: 'Togo', code: 'TG' },
  { name: 'Tokelau', code: 'TK' },
  { name: 'Tonga', code: 'TO' },
  { name: 'Trinidad and Tobago', code: 'TT' },
  { name: 'Tunisia', code: 'TN' },
  { name: 'Turkey', code: 'TR' },
  { name: 'Turkmenistan', code: 'TM' },
  { name: 'Turks and Caicos Islands', code: 'TC' },
  { name: 'Tuvalu', code: 'TV' },
  { name: 'Uganda', code: 'UG' },
  { name: 'Ukraine', code: 'UA' },
  { name: 'United Arab Emirates', code: 'AE' },
  { name: 'United Kingdom', code: 'GB' },
  { name: 'United States', code: 'US' },
  { name: 'United States Minor Outlying Islands', code: 'UM' },
  { name: 'Uruguay', code: 'UY' },
  { name: 'Uzbekistan', code: 'UZ' },
  { name: 'Vanuatu', code: 'VU' },
  { name: 'Vatican City State', code: 'VA' },
  { name: 'Venezuela', code: 'VE' },
  { name: 'Vietnam', code: 'VN' },
  { name: 'Virgin Islands (British)', code: 'VG' },
  { name: 'Virgin Islands (U.S.)', code: 'VI' },
  { name: 'Wallis and Futuna', code: 'WF' },
  { name: 'Western Sahara', code: 'EH' },
  { name: 'Yemen', code: 'YE' },
  { name: 'Zambia', code: 'ZM' },
  { name: 'Zimbabwe', code: 'ZW' },
  { name: 'South Sudan', code: 'SS' },
];

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [countrySearchFilter, setCountrySearchFilter] = useState('');
  
  const [user, setUser] = useState({
    email: '',
    password: '',
  });

  const [signupData, setSignupData] = useState({
    email: '',
    password: '',
    role: 'agent',
    firstName: '',
    lastName: '',
  });

  // OTP verification state for agent signup
  const [signupStep, setSignupStep] = useState('email'); // 'email', 'otp', 'details', 'terms', 'wallet', 'kyc'
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);
  
  // Terms, Wallet, and KYC state for agent signup
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const [kycPrivacyAgreed, setKycPrivacyAgreed] = useState(false);
  const [kycReference, setKycReference] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [showWalletModal, setShowWalletModal] = useState(false);

  // Forgot password state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordStep, setForgotPasswordStep] = useState('email'); // 'email', 'reset'
  const [forgotPasswordData, setForgotPasswordData] = useState({
    email: '',
    otpCode: '',
    resetToken: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [forgotPasswordResendCooldown, setForgotPasswordResendCooldown] = useState(0);
  const [showForgotPasswordNewPassword, setShowForgotPasswordNewPassword] = useState(false);
  const [showForgotPasswordConfirmPassword, setShowForgotPasswordConfirmPassword] = useState(false);

  const roleOptions = [
    { value: 'agent', label: 'Agent', icon: MdPersonAdd, color: '#a855f7' },
    { value: 'admin', label: 'Admin', icon: MdAdminPanelSettings, color: '#ef4444' },
    { value: 'sub_admin', label: 'Sub-Admin', icon: MdManageAccounts, color: '#3b82f6' }
  ];

  const router = useRouter();
  const { showSuccess, showError, showWarning } = useAlert();
  const { theme } = useTheme();

  // Set mounted to true after component mounts to prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.country-dropdown-container')) {
        setShowCountryDropdown(false);
      }
      if (showWalletModal && !event.target.closest('.wallet-selection-modal-container')) {
        setShowWalletModal(false);
      }
    };

    if (showCountryDropdown || showWalletModal) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showCountryDropdown, showWalletModal]);

  // Redirect to dashboard if already logged in
  useEffect(() => {
    const token = sessionStorage.getItem('token');

    if (token) {
      // All roles redirect to dashboard
      router.push('/dashboard');
    }
  }, [router]);

  const handleLoginChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value,
    });
  };

  const handleSignupChange = (e) => {
    setSignupData({
      ...signupData,
      [e.target.name]: e.target.value,
    });
  };

  const validateLogin = () => {
    if (!user.email || !user.password) {
      showWarning('Validation Error', 'Please fill in all fields');
      return false;
    }

    if (!user.email.includes('@')) {
      showWarning('Invalid Email', 'Please enter a valid email address');
      return false;
    }

    if (user.password.length < 6) {
      showWarning('Invalid Password', 'Password must be at least 6 characters');
      return false;
    }

    return true;
  };

  const validateSignup = () => {
    // Agent signup with OTP flow, validation depends on step
    if (signupStep === 'email') {
      if (!signupData.email) {
        showWarning('Validation Error', 'Please enter your email address');
        return false;
      }
      if (!signupData.email.includes('@')) {
        showWarning('Invalid Email', 'Please enter a valid email address');
        return false;
      }
      return true;
    }
    if (signupStep === 'otp') {
      if (!otpCode || otpCode.length !== 6) {
        showWarning('Validation Error', 'Please enter a valid 6-digit OTP code');
        return false;
      }
      return true;
    }
    if (signupStep === 'details') {
      if (!signupData.password) {
        showWarning('Validation Error', 'Please fill in all required fields');
        return false;
      }
      if (signupData.password.length < 8 || signupData.password.length > 50) {
        showWarning('Invalid Password', 'Password must be between 8 and 50 characters');
        return false;
      }
      // Validate optional fields if provided
      if (signupData.firstName && signupData.firstName.length > 100) {
        showWarning('Invalid First Name', 'First name must be less than 100 characters');
        return false;
      }
      if (signupData.lastName && signupData.lastName.length > 100) {
        showWarning('Invalid Last Name', 'Last name must be less than 100 characters');
        return false;
      }
      return true;
    }

    return true;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!validateLogin()) return;

    setLoading(true);

    try {
      // Send in exact format required by backend API
      const response = await api.login({
        email: user.email,
        password: user.password,
      });
      
      if (!response.accessToken) {
        throw new Error('Invalid response from server');
      }

      // Response format: { accessToken, userRole, message }
      // Get userRole from response and store it in sessionStorage
      const userRole = response.userRole;
      if (!userRole) {
        throw new Error('User role not found in response');
      }
      saveToken(response.accessToken, userRole);
      
      // Store user email and name if available
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('userEmail', user.email);
        
        // Store user name from response if available (check multiple possible fields)
        const userName = response.firstName || 
                        response.name || 
                        response.username || 
                        response.userName ||
                        null;
        
        if (userName) {
          // If firstName is available, try to combine with lastName
          if (response.firstName && response.lastName) {
            sessionStorage.setItem('userName', `${response.firstName} ${response.lastName}`);
          } else {
            sessionStorage.setItem('userName', userName);
          }
        }
      }
      
      // Show success message
      showSuccess('Login Successful!', response.message || 'Welcome back to your trading dashboard.');
      
      // Redirect to dashboard (all roles go to dashboard)
      router.push('/dashboard');
    } catch (err) {
      console.error('Login error:', err);
      
      // Extract error message from different possible locations
      // Priority: response.data.message > apiError.message > response.data.error > generic
      const errorMessage = 
        err.response?.data?.message ||   // Direct message from axios response data
        err.apiError?.data?.message ||   // From apiError.data
        err.apiError?.message ||         // From apiError object (extracted by apiCall)
        err.response?.data?.error ||     // Error field from response
        err.message ||                   // Generic error message
        'Please check your credentials and try again.';
      
      // Extract error title if available
      const errorTitle = 
        err.response?.data?.error ||      // Error field from response (e.g., "Conflict")
        err.apiError?.data?.error ||     // From apiError.data
        err.apiError?.statusText ||      // HTTP status text
        'Login Failed';
      
      showError(errorTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle sending OTP for agent signup
  const handleSendOtp = async (e) => {
    e.preventDefault();

    if (!validateSignup()) return;

    setLoading(true);

    try {
      const response = await api.sendSignupOtp({ email: signupData.email });

      // Start cooldown timer
      if (response.resendCooldown) {
        setOtpResendCooldown(response.resendCooldown);
        const interval = setInterval(() => {
          setOtpResendCooldown((prev) => {
            if (prev <= 1) {
              clearInterval(interval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }

      showSuccess('OTP Sent!', response.message || 'Please check your email for the OTP code.');
      setSignupStep('otp');
    } catch (err) {
      console.error('Send OTP error:', err);
      
      const errorMessage = 
        err.response?.data?.message ||
        err.apiError?.data?.message ||
        err.apiError?.message ||
        err.response?.data?.error ||
        err.message ||
        'Unable to send OTP. Please try again.';
      
      const errorTitle = 
        err.response?.data?.error ||
        err.apiError?.data?.error ||
        err.apiError?.statusText ||
        'Failed to Send OTP';
      
      showError(errorTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle verifying OTP for agent signup
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (!validateSignup()) return;

    setLoading(true);

    try {
      const response = await api.verifySignupOtp({
        email: signupData.email,
        code: otpCode,
        otpType: 'signup'
      });

      if (response.verified) {
        setOtpVerified(true);
        showSuccess('Email Verified!', response.message || 'You can now complete your registration.');
        setSignupStep('details');
      } else {
        throw new Error('OTP verification failed');
      }
    } catch (err) {
      console.error('Verify OTP error:', err);
      
      const errorMessage = 
        err.response?.data?.message ||
        err.apiError?.data?.message ||
        err.apiError?.message ||
        err.response?.data?.error ||
        err.message ||
        'Invalid OTP code. Please try again.';
      
      const errorTitle = 
        err.response?.data?.error ||
        err.apiError?.data?.error ||
        err.apiError?.statusText ||
        'OTP Verification Failed';
      
      showError(errorTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle sending forgot password OTP
  const handleSendForgotPasswordOtp = async (e) => {
    e.preventDefault();

    // Validate email
    const email = forgotPasswordData.email.trim();
    if (!email) {
      showError('Email Required', 'Please enter your email address.');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showError('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.sendForgotPasswordOtp({ email: email.toLowerCase() });
      
      // apiData returns response.data directly, so response is already the data object
      if (response) {
        showSuccess('OTP Sent', response.message || 'OTP sent successfully. Please check your email.');
        setForgotPasswordStep('reset');
        
        // Set cooldown timer
        if (response.resendCooldown) {
          setForgotPasswordResendCooldown(response.resendCooldown);
          const interval = setInterval(() => {
            setForgotPasswordResendCooldown((prev) => {
              if (prev <= 1) {
                clearInterval(interval);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        }
      }
    } catch (err) {
      console.error('Error response data:', err.response?.data);
      let errorMessage = 'Unable to send OTP. Please try again.';
      if (Array.isArray(err.response?.data?.message)) {
        errorMessage = err.response.data.message.join(', ');
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.apiError?.message) {
        errorMessage = err.apiError.message;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      const errorTitle = 
        err.response?.data?.error ||
        err.apiError?.data?.error ||
        'Failed to Send OTP';

      showError(errorTitle, errorMessage);

    } finally {
      setLoading(false);
    }
  };

  // Handle resetting password
  const handleResetPassword = async (e) => {
    e.preventDefault();

    // Validate OTP
    if (!forgotPasswordData.otpCode || forgotPasswordData.otpCode.length !== 6) {
      showError('OTP Required', 'Please enter a valid 6-digit OTP code.');
      return;
    }

    // Validate password fields
    if (!forgotPasswordData.newPassword || !forgotPasswordData.confirmPassword) {
      showError('Password Required', 'Please enter and confirm your new password.');
      return;
    }

    if (forgotPasswordData.newPassword !== forgotPasswordData.confirmPassword) {
      showError('Password Mismatch', 'Passwords do not match. Please try again.');
      return;
    }

    if (forgotPasswordData.newPassword.length < 8) {
      showError('Password Too Short', 'Password must be at least 8 characters long.');
      return;
    }

    if (forgotPasswordData.newPassword.length > 128) {
      showError('Password Too Long', 'Password must not exceed 128 characters.');
      return;
    }

    // Validate password requirements: at least one lowercase, one uppercase, and one number
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
    if (!passwordRegex.test(forgotPasswordData.newPassword)) {
      showError('Invalid Password', 'Password must contain at least one lowercase letter, one uppercase letter, and one number.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.resetPassword({
        email: forgotPasswordData.email,
        otpCode: forgotPasswordData.otpCode,
        newPassword: forgotPasswordData.newPassword,
        confirmPassword: forgotPasswordData.confirmPassword
      });
      
      // apiData returns response.data directly, so response is already the data object
      if (response && response.success) {
        showSuccess('Password Reset Successful', response.message || 'Password reset successfully. You can now login with your new password.');
        
        // Pre-fill email and new password in login form and redirect to login tab
        setUser({
          email: forgotPasswordData.email,
          password: forgotPasswordData.newPassword,
        });
        
        // Close forgot password modal and reset state
        setShowForgotPassword(false);
        setForgotPasswordStep('email');
        setForgotPasswordData({
          email: '',
          otpCode: '',
          resetToken: '',
          newPassword: '',
          confirmPassword: '',
        });
        
        // Switch to login tab
        setActiveTab('login');
      }
    } catch (err) {
      console.error('Reset password error:', err);
      
      const errorMessage = 
        err.response?.data?.message ||
        (Array.isArray(err.response?.data?.message) ? err.response.data.message.join(', ') : '') ||
        err.apiError?.data?.message ||
        err.apiError?.message ||
        err.message ||
        'Failed to reset password. Please try again.';
      
      const errorTitle = 
        err.response?.data?.error ||
        err.apiError?.data?.error ||
        err.apiError?.statusText ||
        'Password Reset Failed';
      
      showError(errorTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle terms agreement for agent signup
  const handleAgreeToTerms = () => {
    if (agreedToTerms) {
        setSignupStep('wallet');
    } else {
      showWarning('Terms Required', 'Please agree to the terms and conditions to continue.');
    }
  };

  // Helper function to detect ALL available Solana wallets
  const getAvailableSolanaWallets = () => {
    if (typeof window === 'undefined') return [];
    
    const wallets = [];
    
    // Check for Phantom (most popular)
    if (window.solana && window.solana.isPhantom) {
      wallets.push({ 
        provider: window.solana, 
        name: 'Phantom',
        icon: '👻',
        url: 'https://phantom.app/'
      });
    }
    
    // Check for Solflare
    if (window.solflare) {
      wallets.push({ 
        provider: window.solflare, 
        name: 'Solflare',
        icon: '🔥',
        url: 'https://solflare.com/'
      });
    }
    
    // Check for Backpack
    if (window.backpack) {
      wallets.push({ 
        provider: window.backpack, 
        name: 'Backpack',
        icon: '🎒',
        url: 'https://www.backpack.app/'
      });
    }
    
    // Check for generic Solana wallet adapter (only if not Phantom)
    if (window.solana && !window.solana.isPhantom) {
      wallets.push({ 
        provider: window.solana, 
        name: 'Solana Wallet',
        icon: '💼',
        url: ''
      });
    }
    
    return wallets;
  };

  // Helper function to get first available wallet (for backward compatibility)
  const getSolanaWallet = () => {
    const wallets = getAvailableSolanaWallets();
    return wallets.length > 0 ? wallets[0] : null;
  };

  // Handle wallet connection button click - show modal
  const handleConnectWalletClick = () => {
    const availableWallets = getAvailableSolanaWallets();
    
    if (availableWallets.length === 0) {
      showWarning(
        'Solana Wallet Not Found',
        'Please install a Solana wallet extension (Phantom, Solflare, or Backpack) to continue.'
      );
      return;
    }
    
    // If only one wallet, connect directly
    if (availableWallets.length === 1) {
      handleConnectToWallet(availableWallets[0]);
      return;
    }
    
    // Show modal with wallet options
    setShowWalletModal(true);
  };

  // Handle connecting to a specific wallet
  const handleConnectToWallet = async (wallet) => {
    try {
      setLoading(true);
      setShowWalletModal(false);

      // Connect to Solana wallet
      // Standard Solana wallet adapter API
      const response = await wallet.provider.connect();
      
      // Get the public key from response or provider
      const publicKey = response?.publicKey || wallet.provider.publicKey;
      
      if (publicKey) {
        const address = publicKey.toString();
        setWalletAddress(address);
        setIsWalletConnected(true);
        
        // Store wallet address in sessionStorage for later use
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('walletAddress', address);
          sessionStorage.setItem('walletName', wallet.name);
        }
        
        showSuccess('Wallet Connected', `Successfully connected ${wallet.name} wallet: ${address.substring(0, 6)}...${address.substring(address.length - 4)}`);
        
        // Automatically proceed to KYC after successful wallet connection
        setTimeout(() => {
          setSignupStep('kyc');
        }, 1000);
      } else {
        throw new Error('No wallet account found');
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      
      if (error.code === 4001 || error.message?.includes('User rejected')) {
        showError('Connection Rejected', 'Please connect your wallet to continue with the signup process.');
      } else {
        showError('Connection Failed', error.message || 'Failed to connect wallet. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle KYC verification submission for agent signup
  const handleSubmitKyc = async () => {
    if (!isWalletConnected || !walletAddress) {
      showWarning('Wallet Required', 'Please connect your wallet before proceeding with KYC verification.');
      setSignupStep('wallet');
      return;
    }

    if (!selectedCountry) {
      showWarning('Country Required', 'Please select your country to proceed with KYC verification.');
      return;
    }

    if (!kycPrivacyAgreed) {
      showWarning('Privacy Policy Required', 'You must agree to the privacy policy to continue.');
      return;
    }

    if (!validateSignup()) return;

    setLoading(true);

    try {
      // Step 1: Register the user first with all form data
      const registrationData = {
        role: signupData.role,
        email: signupData.email,
        password: signupData.password,
        termsAccepted: agreedToTerms,
        country: selectedCountry,
        walletAddress: walletAddress, // Include wallet address in registration
      };

      // Add optional fields only if they have values
      if (signupData.firstName) {
        registrationData.firstName = signupData.firstName;
      }
      if (signupData.lastName) {
        registrationData.lastName = signupData.lastName;
      }

      // Register user account
      const registrationResponse = await api.signup(registrationData);

      // Check if there's a conflict (409) - could be email
      if (registrationResponse?.conflict) {
        setSignupData((prev) => ({ ...prev, email: '' }));
        setSignupStep('email');
        showError('Email Already Exists', 'Email already exists. Please try a different email.');
        setLoading(false);
        return;
      }

      // Step 2: Start KYC verification and get reference
      // Get KYC reference from sessionStorage if available, or start new KYC
      let reference = kycReference || (typeof window !== 'undefined' ? sessionStorage.getItem('kycReference') : null);
      let kycResponse = null;
      let verificationUrl = null;
      
      if (!reference) {
        // Start KYC and get reference
        let redirectUrl = undefined;
        
        if (typeof window !== 'undefined') {
          const isLocalhost = window.location.hostname === 'localhost' || 
                             window.location.hostname === '127.0.0.1';
          
          if (!isLocalhost) {
            redirectUrl = `${window.location.origin}?kyc=complete`;
          }
        }

        kycResponse = await api.startKyc({
          email: signupData.email.trim(),
          country: selectedCountry,
          redirectUrl,
        });

        if (!kycResponse || !kycResponse.reference) {
          throw new Error('Failed to get KYC reference. Please try again.');
        }

        reference = kycResponse.reference;
        setKycReference(reference);
        
        // Extract verification URL from response (check multiple possible field names)
        verificationUrl = kycResponse.verificationUrl || 
                         kycResponse.verification_url || 
                         kycResponse.verificationURL ||
                         kycResponse.url ||
                         kycResponse.redirectUrl ||
                         kycResponse.redirect_url ||
                         kycResponse.data?.verificationUrl ||
                         kycResponse.data?.verification_url;
        
        if (reference && typeof window !== 'undefined') {
          sessionStorage.setItem('kycReference', reference);
          if (verificationUrl) {
            sessionStorage.setItem('kycVerificationUrl', verificationUrl);
          }
        }
        
       
      } else {
        // If reference exists, try to get verification URL from sessionStorage
        if (typeof window !== 'undefined') {
          verificationUrl = sessionStorage.getItem('kycVerificationUrl');
        }
      }

      // Step 3: Store user data linked to KYC reference
      if (!reference) {
        throw new Error('KYC reference is required. Please try again.');
      }

      let storeKycResponse = null;
      if (kycResponse) {

        storeKycResponse = kycResponse; // Use the response we already have
      } else {
        // No kycResponse means reference came from sessionStorage, use storeKycData
        // which will handle the START_KYC call if needed
        storeKycResponse = await api.storeKycData({
          reference,
          firstName: signupData.firstName || undefined,
          lastName: signupData.lastName || undefined,
          email: signupData.email.trim(),
          password: signupData.password,
          role: signupData.role,
          termsAccepted: agreedToTerms,
          country: selectedCountry,
        });
      }

      // Step 4: Get verification URL (check storeKycResponse if not already found)
      if (!verificationUrl && storeKycResponse) {
        verificationUrl = storeKycResponse.verificationUrl || 
                         storeKycResponse.verification_url || 
                         storeKycResponse.verificationURL ||
                         storeKycResponse.url ||
                         storeKycResponse.redirectUrl ||
                         storeKycResponse.redirect_url ||
                         storeKycResponse.data?.verificationUrl ||
                         storeKycResponse.data?.verification_url;
      }
      
      // If we still don't have a verification URL, try to get it from stored data
      if (!verificationUrl && reference) {
        try {
          const storedDataResponse = await api.getStoredKycData(reference);
          verificationUrl = storedDataResponse?.verificationUrl || 
                           storedDataResponse?.verification_url ||
                           storedDataResponse?.verificationURL ||
                           storedDataResponse?.url ||
                           storedDataResponse?.data?.verificationUrl ||
                           storedDataResponse?.data?.verification_url;
        } catch (err) {
          console.warn('Could not fetch stored KYC data:', err);
        }
      }

      // Step 5: Redirect user to KYC verification URL
      if (verificationUrl) {

        if (typeof window !== 'undefined') {
          sessionStorage.setItem('kycVerificationUrl', verificationUrl);
        }
        // Use setTimeout to ensure redirect happens after any pending state updates
        setTimeout(() => {
          window.location.href = verificationUrl;
        }, 100);
        // Don't execute code after redirect
        return;
      }
      showSuccess('KYC Verification', 'Please complete your KYC verification to activate your account.');
      // Optionally redirect to login after a short delay
      setTimeout(() => {
        setActiveTab('login');
      }, 2000);
      return;

      // Reset form
      setSignupData({
        email: '',
        password: '',
        role: 'agent',
        firstName: '',
        lastName: '',
      });
      setSignupStep('email');
      setOtpCode('');
      setOtpVerified(false);
      setOtpResendCooldown(0);
      setAgreedToTerms(false);
      setWalletAddress('');
      setIsWalletConnected(false);
      setKycPrivacyAgreed(false);
      setKycReference(null);
      setSelectedCountry('');
      setCountrySearchFilter('');
    } catch (err) {
      console.error('KYC submission error:', err);
      
      const errorMessage = 
        err.response?.data?.message ||
        err.apiError?.data?.message ||
        err.apiError?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to start KYC verification. Please try again.';
      
      const errorTitle = 
        err.response?.data?.error ||
        err.apiError?.data?.error ||
        err.apiError?.statusText ||
        'KYC Verification Failed';
      
      showError(errorTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    // Handle different steps for agent signup
    if (signupStep === 'email') {
      await handleSendOtp(e);
      return;
    }
    if (signupStep === 'otp') {
      await handleVerifyOtp(e);
      return;
    }
    if (signupStep === 'details') {
      // Move to terms step
      setSignupStep('terms');
      return;
    }
    if (signupStep === 'terms') {
      handleAgreeToTerms();
      return;
    }
    if (signupStep === 'wallet') {
      await handleConnectWallet();
      return;
    }
    if (signupStep === 'kyc') {
      await handleSubmitKyc();
      return;
    }

    if (!validateSignup()) return;

    setLoading(true);

    try {
      // Build request body with required and optional fields
      const requestBody = {
        role: signupData.role,
        email: signupData.email,
        password: signupData.password,
      };

      // Add optional fields only if they have values
      if (signupData.firstName) {
        requestBody.firstName = signupData.firstName;
      }
      if (signupData.lastName) {
        requestBody.lastName = signupData.lastName;
      }

      // Send in exact format required by backend API
      const response = await api.signup(requestBody);

      // Response format: { id, email, role, status, createdAt }
      if (!response.id || !response.email) {
        throw new Error('Invalid response from server');
      }

      // Show success message
      showSuccess('Account Created!', `Your account (${response.email}) has been successfully created with status: ${response.status}.`);
      
      // Reset form
      setSignupData({
        email: '',
        password: '',
        role: 'agent',
        firstName: '',
        lastName: '',
      });
      setSignupStep('email');
      setOtpCode('');
      setOtpVerified(false);
      setOtpResendCooldown(0);
      setAgreedToTerms(false);
      setWalletAddress('');
      setIsWalletConnected(false);
      setKycPrivacyAgreed(false);
      
      // Optionally redirect to login after a short delay
      setTimeout(() => {
        setActiveTab('login');
      }, 2000);
    } catch (err) {
      console.error('Signup error:', err);
      
      // Extract error message from different possible locations
      // Priority: response.data.message > apiError.message > response.data.error > generic
      const errorMessage = 
        err.response?.data?.message ||   // Direct message from axios response data
        err.apiError?.data?.message ||   // From apiError.data
        err.apiError?.message ||         // From apiError object (extracted by apiCall)
        err.response?.data?.error ||     // Error field from response
        err.message ||                   // Generic error message
        'Unable to create account. Please try again.';
      
      // Extract error title if available
      const errorTitle = 
        err.response?.data?.error ||      // Error field from response (e.g., "Conflict")
        err.apiError?.data?.error ||     // From apiError.data
        err.apiError?.statusText ||      // HTTP status text
        'Signup Failed';
      
      showError(errorTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to convert hex to RGB
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '59, 130, 246';
  };

  const secondaryRgb = mounted ? hexToRgb(theme.secondary) : '59, 130, 246';

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        background: mounted 
          ? `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, rgba(${secondaryRgb}, 0.1) 50%, rgba(139, 92, 246, 0.1) 100%)`
          : 'linear-gradient(135deg, rgba(37, 99, 235, 0.1) 0%, rgba(59, 130, 246, 0.1) 50%, rgba(139, 92, 246, 0.1) 100%)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
    >
      {/* Animated background with horizontal and vertical lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none backdrop-blur-sm">
        {/* Horizontal lines */}
        {[...Array(8)].map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px animate-slide-horizontal"
            style={{
              top: `${(i + 1) * 12.5}%`,
              width: '100%',
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${8 + i}s`,
              ...(mounted ? {
                background: `linear-gradient(to right, transparent, rgba(${theme.primaryRgb}, 0.2), transparent)`,
              } : {
                background: `linear-gradient(to right, transparent, rgba(37, 99, 235, 0.2), transparent)`,
              }),
            }}
            suppressHydrationWarning
          />
        ))}

        {/* Vertical lines */}
        {[...Array(8)].map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px animate-slide-vertical"
            style={{
              left: `${(i + 1) * 12.5}%`,
              height: '100%',
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${8 + i}s`,
              ...(mounted ? {
                background: `linear-gradient(to bottom, transparent, rgba(${theme.primaryRgb}, 0.2), transparent)`,
              } : {
                background: `linear-gradient(to bottom, transparent, rgba(37, 99, 235, 0.2), transparent)`,
              }),
            }}
            suppressHydrationWarning
          />
        ))}
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md relative z-10 space-y-4">
        {/* Tabs */}
        <div className="bg-white rounded-4xl shadow-sm p-1 grid grid-cols-2 gap-1">
          <button
            onClick={() => {
              setActiveTab('login');
              // Reset signup form when switching to login tab
              setSignupStep('email');
              setOtpCode('');
              setOtpVerified(false);
              setOtpResendCooldown(0);
              setAgreedToTerms(false);
              setWalletAddress('');
              setIsWalletConnected(false);
              setKycPrivacyAgreed(false);
            }}
            className={`rounded-2xl py-3 px-6 text-base font-semibold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'login'
                ? 'text-white shadow-lg'
                : 'bg-transparent text-gray-700'
            }`}
            style={activeTab === 'login' && mounted ? {
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
            } : activeTab === 'login' ? {
              background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
              boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
            } : {}}
            suppressHydrationWarning
          >
            <MdLogin className="w-5 h-5" />
            Login
          </button>
          <button
            onClick={() => {
              setActiveTab('signup');
              // Reset signup form when switching to signup tab
              setSignupStep('email');
              setOtpCode('');
              setOtpVerified(false);
              setOtpResendCooldown(0);
              setAgreedToTerms(false);
              setWalletAddress('');
              setIsWalletConnected(false);
              setKycPrivacyAgreed(false);
            }}
            className={`rounded-2xl py-3 px-6 text-base font-semibold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'signup'
                ? 'text-white shadow-lg'
                : 'bg-transparent text-gray-700'
            }`}
            style={activeTab === 'signup' && mounted ? {
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
            } : activeTab === 'signup' ? {
              background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
              boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
            } : {}}
            suppressHydrationWarning
          >
            <MdPersonAdd className="w-5 h-5" />
            Sign Up
          </button>
        </div>

        {/* Login Tab Content */}
        {activeTab === 'login' && (
          <div className="bg-white rounded-4xl shadow-2xl p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-1">WELCOME BACK</h1>
              <p className="text-xl font-bold" style={{ color: mounted ? theme.primary : '#2563eb' }} suppressHydrationWarning>LOGIN PAGE</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                    <MdEmail className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={user.email}
                    onChange={handleLoginChange}
                    placeholder="test123@gmail.com"
                    className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                    disabled={loading}
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Password</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <MdLock className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    name="password"
                    value={user.password}
                    onChange={handleLoginChange}
                    placeholder="••••••••"
                    className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showLoginPassword ? (
                      <MdVisibilityOff className="w-5 h-5" />
                    ) : (
                      <MdVisibility className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="mt-2 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(true);
                      setForgotPasswordData(prev => ({ ...prev, email: user.email }));
                    }}
                    className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Forget password?
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full text-white font-bold py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                style={mounted ? {
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                } : {
                  background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                  boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                }}
                suppressHydrationWarning
                onMouseEnter={(e) => {
                  if (!loading && mounted) {
                    e.target.style.boxShadow = `0 6px 20px rgba(${theme.primaryRgb}, 0.4)`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (mounted) {
                    e.target.style.boxShadow = `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`;
                  }
                }}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'SIGN IN'
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-6 text-center text-sm">
              <span className="text-gray-700 font-semibold">DON&apos;T HAVE AN ACCOUNT? </span>
              <button
                onClick={() => setActiveTab('signup')}
                className="font-bold transition-colors"
                style={{ color: theme.primary }}
                onMouseEnter={(e) => {
                  e.target.style.color = theme.dark;
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = theme.primary;
                }}
              >
                CREATE AN ACCOUNT
              </button>
            </div>
          </div>
        )}

        {/* Signup Tab Content */}
        {activeTab === 'signup' && (
          <div className="bg-white rounded-4xl shadow-2xl p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-1">CREATE ACCOUNT</h1>
              <p className="text-xl font-bold" style={{ color: mounted ? theme.primary : '#2563eb' }} suppressHydrationWarning>SIGNUP PAGE</p>
            </div>

            <form onSubmit={handleSignup} className="space-y-5">
              {/* Agent Signup Flow - Step 1: Email */}
              {signupStep === 'email' && (
                <>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                        <MdEmail className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        value={signupData.email}
                        onChange={handleSignupChange}
                        placeholder="test123@gmail.com"
                        className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                        disabled={loading}
                        suppressHydrationWarning
                        onFocus={(e) => {
                          if (mounted) {
                            e.target.style.borderColor = theme.primary;
                            e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#e5e7eb';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Agent Signup Flow - Step 2: OTP */}
              {signupStep === 'otp' && (
                <>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                        <MdEmail className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type="email"
                        value={signupData.email}
                        disabled
                        className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full bg-gray-100 text-gray-600 cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">Enter OTP Code</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                        <MdVerifiedUser className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type="text"
                        value={otpCode}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                          setOtpCode(value);
                        }}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400 text-center text-2xl tracking-widest"
                        disabled={loading}
                        suppressHydrationWarning
                        onFocus={(e) => {
                          if (mounted) {
                            e.target.style.borderColor = theme.primary;
                            e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#e5e7eb';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                    </div>
                    <div className="mt-2 text-center">
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={loading || otpResendCooldown > 0}
                        className="text-sm text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {otpResendCooldown > 0
                          ? `Resend OTP in ${otpResendCooldown}s`
                          : 'Resend OTP'}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Agent Signup Flow - Step 3: Details (Password, First Name, Last Name) */}
              {signupStep === 'details' && (
                <>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                        <MdVerifiedUser className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type="email"
                        value={signupData.email}
                        disabled
                        className="w-full pl-16 pr-4 py-3 border border-green-300 rounded-full bg-green-50 text-gray-700 cursor-not-allowed"
                      />
                    </div>
                    <p className="text-xs text-green-600 mt-1 ml-1">✓ Email verified</p>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">Password</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                        <MdLock className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        name="password"
                        value={signupData.password}
                        onChange={handleSignupChange}
                        placeholder="••••••••"
                        className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                        suppressHydrationWarning
                        onFocus={(e) => {
                          if (mounted) {
                            e.target.style.borderColor = theme.primary;
                            e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#e5e7eb';
                          e.target.style.boxShadow = 'none';
                        }}
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        tabIndex={-1}
                      >
                        {showSignupPassword ? (
                          <MdVisibilityOff className="w-5 h-5" />
                        ) : (
                          <MdVisibility className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">
                      First Name <span className="text-gray-400 text-xs">(Optional)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                        <MdPerson className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type="text"
                        name="firstName"
                        value={signupData.firstName}
                        onChange={handleSignupChange}
                        placeholder="John"
                        maxLength={100}
                        className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                        disabled={loading}
                        suppressHydrationWarning
                        onFocus={(e) => {
                          if (mounted) {
                            e.target.style.borderColor = theme.primary;
                            e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#e5e7eb';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-500 mb-2 ml-1">
                      Last Name <span className="text-gray-400 text-xs">(Optional)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                        <MdPerson className="w-5 h-5 text-white" />
                      </div>
                      <input
                        type="text"
                        name="lastName"
                        value={signupData.lastName}
                        onChange={handleSignupChange}
                        placeholder="Smith"
                        maxLength={100}
                        className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                        disabled={loading}
                        suppressHydrationWarning
                        onFocus={(e) => {
                          if (mounted) {
                            e.target.style.borderColor = theme.primary;
                            e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#e5e7eb';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Agent Signup Flow - Step 4: Terms Agreement */}
              {signupStep === 'terms' && (
                <>
                  <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200 max-h-96 overflow-y-auto">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">IMPORTANT INFORMATION – PLEASE READ</h3>
                    <div className="space-y-4 text-sm text-gray-700">
                      <div>
                        <h4 className="font-bold text-gray-900 mb-2">Age and Identity Verification (and Authentication)</h4>
                        <p className="font-semibold mb-2">Overview:</p>
                        <ul className="list-disc list-inside space-y-2 ml-2">
                          <li>
                            String and its subsidiaries (&quot;StringPayX&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;) respect your privacy and we
                            are transparent about the personal information we process about you.
                          </li>
                          <li>
                            All users of our website, located at www.StringPayX.com (the &quot;Website&quot;) must be at least 18
                            years of age. Before you can start an Agent account on our Website, we need to verify your age and identity.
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
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                    <input
                      id="terms"
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-1 h-5 w-5 rounded border-gray-300 bg-white text-purple-500 focus:ring-purple-500 focus:ring-2"
                    />
                    <label htmlFor="terms" className="text-sm text-gray-700 leading-relaxed cursor-pointer">
                      I have read and agree to the Age and Identity Verification terms. I confirm that I am at least 18
                      years of age and the information I provide is accurate, genuine, and valid.
                    </label>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSignupStep('details')}
                      className="flex-1 h-12 bg-gray-100 border-2 border-gray-300 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-full transition-all flex items-center justify-center"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleAgreeToTerms}
                      disabled={!agreedToTerms || loading}
                      className="flex-1 h-12 text-white font-semibold text-sm rounded-full shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                      style={mounted ? {
                        background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                        boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                      } : {
                        background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                        boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                      }}
                      suppressHydrationWarning
                    >
                      I Agree - Continue
                    </button>
                  </div>
                </>
              )}

              {/* Agent Signup Flow - Step 5: Wallet Connection */}
              {signupStep === 'wallet' && (
                <>
                  <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-800">Connect Your Wallet</h3>
                        <p className="text-sm text-gray-600">Link your Web3 wallet to your account</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl border border-blue-200">
                        <svg className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className="text-sm text-gray-700">
                          <p className="font-semibold text-gray-900 mb-1">Why Connect a Wallet?</p>
                          <p>
                            Connecting your wallet allows you to receive payments, manage transactions, and interact with blockchain features on our platform.
                          </p>
                        </div>
                      </div>

                      {isWalletConnected && walletAddress ? (
                        <div className="p-4 bg-green-50 rounded-xl border-2 border-green-300">
                          <div className="flex items-center gap-3">
                            <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-green-800">Wallet Connected</p>
                              <p className="text-xs text-green-600 font-mono mt-1">
                                {walletAddress.substring(0, 6)}...{walletAddress.substring(walletAddress.length - 4)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-200">
                          <p className="text-sm text-gray-700">
                            <span className="font-semibold">Note:</span> Make sure you have a Solana wallet extension installed in your browser (Phantom, Solflare, or Backpack).
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSignupStep('terms')}
                      className="flex-1 h-12 bg-gray-100 border-2 border-gray-300 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-full transition-all flex items-center justify-center"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleConnectWalletClick}
                      disabled={isWalletConnected || loading}
                      className="flex-1 h-12 text-white font-semibold text-sm rounded-full shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                      style={mounted ? {
                        background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                        boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                      } : {
                        background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                        boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                      }}
                      suppressHydrationWarning
                    >
                      {loading ? (
                        <>
                          <svg
                            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          Connecting...
                        </>
                      ) : isWalletConnected ? (
                        'Connected ✓'
                      ) : (
                        'Connect Wallet'
                      )}
                    </button>
                  </div>
                </>
              )}

              {/* Agent Signup Flow - Step 6: KYC Verification */}
              {signupStep === 'kyc' && (
                <>
                  <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                        <MdVerifiedUser className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-800">KYC Verification</h3>
                        <p className="text-sm text-gray-600">Verify your identity to ensure platform safety</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl border border-blue-200">
                        <MdVerifiedUser className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                        <div className="text-sm text-gray-700">
                          <p className="font-semibold text-gray-900 mb-1">KYC Verification</p>
                          <p>
                            To ensure platform safety and comply with regulations, we need to verify your identity. Your
                            data is processed securely and in compliance with our privacy policy.
                          </p>
                        </div>
                      </div>
                      
                      {/* Country Selection */}
                      <div>
                        <label className="block text-sm text-gray-500 mb-2 ml-1">Select Your Country <span className="text-red-500">*</span></label>
                        <div className="relative country-dropdown-container">
                          <button
                            type="button"
                            onClick={() => {
                              setShowCountryDropdown(!showCountryDropdown);
                              if (!showCountryDropdown) {
                                setCountrySearchFilter('');
                              }
                            }}
                            disabled={loading}
                            className="w-full pl-4 pr-12 py-3 border-2 border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all duration-200 bg-white text-gray-900 cursor-pointer hover:border-gray-300 font-medium text-left flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
                            style={mounted && showCountryDropdown ? {
                              borderColor: theme.primary,
                              boxShadow: `0 0 0 3px rgba(${theme.primaryRgb}, 0.15)`,
                            } : {}}
                            suppressHydrationWarning
                            onMouseEnter={(e) => {
                              if (!loading && !showCountryDropdown && mounted) {
                                e.target.style.borderColor = '#d1d5db';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!showCountryDropdown && mounted) {
                                e.target.style.borderColor = '#e5e7eb';
                              }
                            }}
                          >
                            <span className={selectedCountry ? 'text-gray-900' : 'text-gray-400'}>
                              {selectedCountry 
                                ? COUNTRIES.find(c => c.code === selectedCountry)?.name || 'Select a country'
                                : 'Select a country'}
                            </span>
                            <svg 
                              className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${showCountryDropdown ? 'rotate-180' : ''}`}
                              fill="none" 
                              stroke="currentColor" 
                              viewBox="0 0 24 24"
                              style={{
                                filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.1))'
                              }}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          
                          {/* Country Dropdown Options */}
                          {showCountryDropdown && (
                            <div 
                              className="absolute z-30 w-full mt-2 bg-white rounded-2xl shadow-xl border-2 border-gray-100 overflow-hidden transition-all duration-200"
                              style={mounted ? {
                                boxShadow: `0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(${theme.primaryRgb}, 0.1)`,
                                animation: 'slideDown 0.2s ease-out',
                              } : {
                                animation: 'slideDown 0.2s ease-out',
                              }}
                              suppressHydrationWarning
                            >
                              {/* Search Input */}
                              <div className="sticky top-0 bg-white border-b-2 border-gray-100 p-3 z-10">
                                <div className="relative">
                                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <MdSearch className="w-5 h-5" />
                                  </div>
                                  <input
                                    type="text"
                                    value={countrySearchFilter}
                                    onChange={(e) => setCountrySearchFilter(e.target.value)}
                                    placeholder="Search country..."
                                    className="w-full pl-10 pr-4 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400 text-sm"
                                    onClick={(e) => e.stopPropagation()}
                                    onFocus={(e) => {
                                      if (mounted) {
                                        e.target.style.borderColor = theme.primary;
                                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                                      }
                                    }}
                                    onBlur={(e) => {
                                      e.target.style.borderColor = '#e5e7eb';
                                      e.target.style.boxShadow = 'none';
                                    }}
                                    suppressHydrationWarning
                                  />
                                </div>
                              </div>
                              
                              {/* Filtered Countries List */}
                              <div className="max-h-64 overflow-y-auto">
                                {COUNTRIES.filter((country) => 
                                  country.name.toLowerCase().includes(countrySearchFilter.toLowerCase())
                                ).length === 0 ? (
                                  <div className="px-4 py-8 text-center text-gray-500 text-sm">
                                    No countries found matching &quot;{countrySearchFilter}&quot;
                                  </div>
                                ) : (
                                  COUNTRIES.filter((country) => 
                                    country.name.toLowerCase().includes(countrySearchFilter.toLowerCase())
                                  ).map((country) => (
                                <button
                                  key={country.code}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCountry(country.code);
                                    setShowCountryDropdown(false);
                                    setCountrySearchFilter('');
                                  }}
                                  className={`w-full px-4 py-3 text-left transition-all duration-150 font-medium flex items-center gap-3 ${
                                    selectedCountry === country.code
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'text-gray-700 hover:bg-gray-50'
                                  }`}
                                  style={mounted && selectedCountry === country.code ? {
                                    backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
                                    color: theme.primary,
                                  } : {}}
                                  suppressHydrationWarning
                                  onMouseEnter={(e) => {
                                    if (selectedCountry !== country.code && mounted) {
                                      e.target.style.backgroundColor = '#f9fafb';
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (selectedCountry !== country.code && mounted) {
                                      e.target.style.backgroundColor = selectedCountry === country.code ? `rgba(${theme.primaryRgb}, 0.1)` : 'transparent';
                                    }
                                  }}
                                >
                                  <span className="flex items-center gap-2 flex-1">
                                    {country.name}
                                    {selectedCountry === country.code && (
                                      <svg className="w-4 h-4 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                      </svg>
                                    )}
                                  </span>
                                </button>
                                  ))
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                        {!selectedCountry && (
                          <p className="text-xs text-red-500 mt-1 ml-1">Please select your country to proceed with KYC verification</p>
                        )}
                      </div>

                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                        <input
                          id="kycPrivacy"
                          type="checkbox"
                          checked={kycPrivacyAgreed}
                          onChange={(e) => setKycPrivacyAgreed(e.target.checked)}
                          className="mt-1 h-5 w-5 rounded border-gray-300 bg-white text-purple-500 focus:ring-purple-500 focus:ring-2"
                        />
                        <label htmlFor="kycPrivacy" className="text-sm text-gray-700 leading-relaxed cursor-pointer">
                          I have read and agree to the{' '}
                          <a href="/privacy-policy" target="_blank" className="text-blue-600 font-semibold hover:text-blue-800 underline">
                            Privacy Policy
                          </a>
                          . I confirm that I understand how my data will be processed for identity verification purposes.
                        </label>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSignupStep('wallet')}
                      className="flex-1 h-12 bg-gray-100 border-2 border-gray-300 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-full transition-all flex items-center justify-center"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitKyc}
                      disabled={!selectedCountry || !kycPrivacyAgreed || loading}
                      className="flex-1 h-12 text-white font-semibold text-sm rounded-full shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                      style={mounted ? {
                        background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                        boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                      } : {
                        background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                        boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                      }}
                      suppressHydrationWarning
                    >
                      {loading ? (
                        <>
                          <svg
                            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          Starting Verification...
                        </>
                      ) : (
                        'Submit for Verification'
                      )}
                    </button>
                  </div>
                </>
              )}

              {/* Back Button for OTP and Details steps */}
              {signupStep !== 'email' && signupStep !== 'terms' && signupStep !== 'wallet' && signupStep !== 'kyc' && (
                <button
                  type="button"
                  onClick={() => {
                    if (signupStep === 'otp') {
                      setSignupStep('email');
                      setOtpCode('');
                    } else if (signupStep === 'details') {
                      setSignupStep('otp');
                    }
                  }}
                  disabled={loading}
                  className="w-full text-gray-600 font-semibold py-2 rounded-full border-2 border-gray-300 hover:border-gray-400 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Back
                </button>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full text-white font-bold py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                style={mounted ? {
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                } : {
                  background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                  boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                }}
                suppressHydrationWarning
                onMouseEnter={(e) => {
                  if (!loading && mounted) {
                    e.target.style.boxShadow = `0 6px 20px rgba(${theme.primaryRgb}, 0.4)`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (mounted) {
                    e.target.style.boxShadow = `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`;
                  }
                }}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {signupStep === 'email' && 'Sending OTP...'}
                    {signupStep === 'otp' && 'Verifying OTP...'}
                    {signupStep === 'details' && 'Creating account...'}
                  </span>
                ) : (
                  <>
                    {signupStep === 'email' && 'SEND OTP'}
                    {signupStep === 'otp' && 'VERIFY OTP'}
                    {signupStep === 'details' && 'CONTINUE'}
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-6 text-center text-sm">
              <span className="text-gray-700 font-semibold">ALREADY HAVE AN ACCOUNT? </span>
              <button
                onClick={() => setActiveTab('login')}
                className="font-bold transition-colors"
                style={{ color: theme.primary }}
                onMouseEnter={(e) => {
                  e.target.style.color = theme.dark;
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = theme.primary;
                }}
              >
                SIGN IN
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div 
          className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-md"
          style={{
            background: `rgba(0, 0, 0, 0.3)`,
          }}
        >
          <div 
            className="rounded-4xl shadow-2xl p-8 w-full max-w-md relative border border-white/20"
            style={{
              background: `rgba(255, 255, 255, 0.9)`,
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
            }}
          >
            <button
              onClick={() => {
                setShowForgotPassword(false);
                setForgotPasswordStep('email');
                setForgotPasswordData({
                  email: '',
                  otpCode: '',
                  resetToken: '',
                  newPassword: '',
                  confirmPassword: '',
                });
                setForgotPasswordResendCooldown(0);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-1">FORGOT PASSWORD</h2>
              <p className="text-sm text-gray-600">Reset your password using OTP verification</p>
            </div>

            {/* Step 1: Email */}
            {forgotPasswordStep === 'email' && (
              <form onSubmit={handleSendForgotPasswordOtp} className="space-y-5">
                <div>
                  <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                      <MdEmail className="w-5 h-5 text-white" />
                    </div>
                    <input
                      type="email"
                      value={forgotPasswordData.email}
                      onChange={(e) => setForgotPasswordData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="test123@gmail.com"
                      className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                      disabled={loading}
                      required
                      onFocus={(e) => {
                        if (mounted) {
                          e.target.style.borderColor = theme.primary;
                          e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                        }
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full font-bold text-white transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={mounted ? {
                    background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  } : {
                    background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                  }}
                >
                  {loading ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </form>
            )}

            {/* Step 2: Reset Password (OTP + New Password) */}
            {forgotPasswordStep === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-5">
                {/* OTP Field */}
                <div>
                  <label className="block text-sm text-gray-500 mb-2 ml-1">Enter OTP Code</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                      <MdVerifiedUser className="w-5 h-5 text-white" />
                    </div>
                    <input
                      type="text"
                      value={forgotPasswordData.otpCode}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setForgotPasswordData(prev => ({ ...prev, otpCode: value }));
                      }}
                      placeholder="123456"
                      maxLength={6}
                      className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400 text-center text-2xl tracking-widest"
                      disabled={loading}
                      required
                      onFocus={(e) => {
                        if (mounted) {
                          e.target.style.borderColor = theme.primary;
                          e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                        }
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Check your email for the 6-digit OTP code</p>
                  
                  {forgotPasswordResendCooldown > 0 ? (
                    <p className="text-center text-sm text-gray-500 mt-2">
                      Resend OTP in {forgotPasswordResendCooldown}s
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendForgotPasswordOtp}
                      className="w-full text-sm text-gray-600 hover:text-gray-800 transition-colors mt-2"
                      disabled={loading}
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                {/* New Password Field */}
                <div>
                  <label className="block text-sm text-gray-500 mb-2 ml-1">New Password</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                      <MdLock className="w-5 h-5 text-white" />
                    </div>
                    <input
                      type={showForgotPasswordNewPassword ? 'text' : 'password'}
                      value={forgotPasswordData.newPassword}
                      onChange={(e) => setForgotPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                      disabled={loading}
                      required
                      minLength={8}
                      onFocus={(e) => {
                        if (mounted) {
                          e.target.style.borderColor = theme.primary;
                          e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                        }
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPasswordNewPassword(!showForgotPasswordNewPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showForgotPasswordNewPassword ? (
                        <MdVisibilityOff className="w-5 h-5" />
                      ) : (
                        <MdVisibility className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Minimum 8 characters, must include uppercase, lowercase, and number</p>
                </div>

                <div>
                  <label className="block text-sm text-gray-500 mb-2 ml-1">Confirm Password</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                      <MdLock className="w-5 h-5 text-white" />
                    </div>
                    <input
                      type={showForgotPasswordConfirmPassword ? 'text' : 'password'}
                      value={forgotPasswordData.confirmPassword}
                      onChange={(e) => setForgotPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                      disabled={loading}
                      required
                      minLength={8}
                      onFocus={(e) => {
                        if (mounted) {
                          e.target.style.borderColor = theme.primary;
                          e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                        }
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPasswordConfirmPassword(!showForgotPasswordConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showForgotPasswordConfirmPassword ? (
                        <MdVisibilityOff className="w-5 h-5" />
                      ) : (
                        <MdVisibility className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setForgotPasswordStep('email')}
                    className="flex-1 py-3 rounded-full font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                    disabled={loading}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !forgotPasswordData.otpCode || forgotPasswordData.otpCode.length !== 6 || !forgotPasswordData.newPassword || !forgotPasswordData.confirmPassword || forgotPasswordData.newPassword !== forgotPasswordData.confirmPassword}
                    className="flex-1 py-3 rounded-full font-bold text-white transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    style={mounted ? {
                      background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                    } : {
                      background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                    }}
                  >
                    {loading ? 'Resetting...' : 'Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Wallet Selection Modal */}
      {showWalletModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-md" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
          <div 
            className="wallet-selection-modal-container rounded-2xl shadow-2xl p-6 w-full max-w-md relative border bg-white"
          >
            <button
              onClick={() => setShowWalletModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center">
                <svg 
                  className="w-6 h-6 text-white" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Select a Wallet</h2>
            </div>

            <p className="text-sm text-gray-600 mb-6">
              Choose a Solana wallet to connect to your account
            </p>

            <div className="space-y-3">
              {getAvailableSolanaWallets().map((wallet, index) => (
                <button
                  key={index}
                  onClick={() => handleConnectToWallet(wallet)}
                  disabled={loading}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all flex items-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-2xl">
                    {wallet.icon}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-gray-900">{wallet.name}</p>
                    <p className="text-xs text-gray-500">Click to connect</p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <p className="text-xs text-blue-800">
                <span className="font-semibold">Don't have a wallet?</span> Install{' '}
                <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">
                  Phantom
                </a>
                ,{' '}
                <a href="https://solflare.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">
                  Solflare
                </a>
                , or{' '}
                <a href="https://www.backpack.app/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">
                  Backpack
                </a>
                {' '}to get started.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
