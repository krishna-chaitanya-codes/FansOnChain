/**
 * Geolocation utility to fetch user's country code
 * Uses browser geolocation API and IP-based geolocation as fallback
 */

/**
 * Get user's country code using IP-based geolocation
 * @returns {Promise<string>} Country code (e.g., 'US', 'IN', 'GB')
 */
export async function getCountryFromIP() {
  try {
    // Try multiple free IP geolocation services
    const services = [
      'https://ipapi.co/json/',
      'https://ip-api.com/json/',
      'https://api.country.is/',
    ];

    for (const service of services) {
      try {
        const response = await fetch(service, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        });

        if (!response.ok) continue;

        const data = await response.json();

        // Handle different response formats
        let countryCode = null;
        if (data.country_code) {
          countryCode = data.country_code;
        } else if (data.countryCode) {
          countryCode = data.countryCode;
        } else if (data.country) {
          countryCode = data.country;
        }

        if (countryCode && typeof countryCode === 'string' && countryCode.length === 2) {
          return countryCode.toUpperCase();
        }
      } catch (error) {
        console.warn(`Geolocation service ${service} failed:`, error);
        continue;
      }
    }

    // Fallback to default country if all services fail
    console.warn('All geolocation services failed, using default country');
    return 'US'; // Default fallback
  } catch (error) {
    console.error('Error fetching country from IP:', error);
    return 'US'; // Default fallback
  }
}

/**
 * Get user's country code using browser geolocation API
 * @returns {Promise<string>} Country code (e.g., 'US', 'IN', 'GB')
 */
export async function getCountryFromGeolocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.warn('Geolocation API not available');
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          
          // Use reverse geocoding to get country
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );

          if (!response.ok) {
            resolve(null);
            return;
          }

          const data = await response.json();
          if (data.countryCode) {
            resolve(data.countryCode.toUpperCase());
          } else {
            resolve(null);
          }
        } catch (error) {
          console.error('Error in reverse geocoding:', error);
          resolve(null);
        }
      },
      (error) => {
        console.warn('Geolocation error:', error);
        resolve(null);
      },
      {
        timeout: 5000,
        enableHighAccuracy: false,
      }
    );
  });
}

/**
 * Get user's country code with fallback strategy
 * 1. Try IP-based geolocation (fastest, most reliable)
 * 2. Fallback to browser geolocation if IP fails
 * 3. Fallback to default country if all fail
 * @param {string} defaultCountry - Default country code if all methods fail (default: 'US')
 * @returns {Promise<string>} Country code (e.g., 'US', 'IN', 'GB')
 */
export async function getUserCountry(defaultCountry = 'US') {
  try {
    // First try IP-based geolocation (fastest and doesn't require permission)
    const countryFromIP = await getCountryFromIP();
    if (countryFromIP && countryFromIP !== defaultCountry) {
      return countryFromIP;
    }

    // If IP geolocation fails or returns default, try browser geolocation
    const countryFromGeo = await getCountryFromGeolocation();
    if (countryFromGeo) {
      return countryFromGeo;
    }

    // Fallback to default
    return defaultCountry;
  } catch (error) {
    console.error('Error getting user country:', error);
    return defaultCountry;
  }
}

