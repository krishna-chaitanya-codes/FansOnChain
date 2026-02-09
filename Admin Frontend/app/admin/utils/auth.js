/**
 * Admin Authentication Utilities
 */

// Decode JWT token
export const decodeToken = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
};

// Get admin token from sessionStorage
export const gettoken = () => {
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem('token');
  }
  return null;
};

// Alias for backward compatibility
export const getAdminToken = gettoken;

// Save admin token to sessionStorage
export const savetoken = (token) => {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('token', token);
  }
};

// Alias for backward compatibility
export const saveAdminToken = savetoken;

// Remove admin token from sessionStorage
export const removetoken = () => {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('userRole');
  }
};

// Alias for backward compatibility
export const removeAdminToken = removetoken;

// Get user role from sessionStorage (NOT from token)
export const getUserRole = () => {
  if (typeof window !== 'undefined') {
    // First try sessionStorage.userRole (direct)
    const role = sessionStorage.getItem('userRole');
    if (role) return role;
    
    // Fallback: decode from token if userRole not set
    const token = gettoken();
    if (token) {
      const payload = decodeToken(token);
      return payload?.role || null;
    }
  }
  return null;
};

// Get user info from sessionStorage and token
export const getUserInfo = () => {
  if (typeof window !== 'undefined') {
    const token = gettoken();
    if (!token) return null;
    
    const decoded = decodeToken(token);
    // Override role with sessionStorage value
    if (decoded) {
      decoded.role = sessionStorage.getItem('userRole') || decoded.role;
    }
    return decoded;
  }
  return null;
};

// Check if user is admin
export const isAdmin = () => {
  const role = getUserRole();
  // Check against sessionStorage role
  return role?.toLowerCase() === 'admin';
};

// Check if user is sub-admin
export const isSubAdmin = () => {
  const role = getUserRole();
  // Check sessionStorage for sub_admin or subadmin
  return role?.toLowerCase() === 'sub_admin' || role?.toLowerCase() === 'subadmin';
};

// Check if user is authenticated
export const isAuthenticated = () => {
  const token = gettoken();
  if (!token) return false;
  
  try {
    const payload = decodeToken(token);
    if (!payload) return false;
    
    // Check if token is expired
    const currentTime = Date.now() / 1000;
    return payload.exp > currentTime;
  } catch (error) {
    return false;
  }
};

// Check if user has permission for a specific action
export const hasPermission = (action) => {
  const role = getUserRole();
  
  // Backend uses lowercase roles: 'admin', 'sub_admin'
  const permissions = {
    admin: [
      'view_all',
      'manage_subadmins',
      'refund_transactions',
      'update_settings',
      'view_settings',
      'manage_transactions',
      'view_users',
      'view_creators',
      'manage_content'
    ],
    sub_admin: [
      'view_dashboard',
      'view_financial',
      'manage_transactions', // Can manage but not refund
      'view_users',
      'view_creators',
      'manage_content',
      'view_settings' // Read only
    ]
  };
  
  const userPermissions = permissions[role?.toLowerCase()] || [];
  return userPermissions.includes(action);
};

