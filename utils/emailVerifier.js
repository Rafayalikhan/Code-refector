// utils/emailVerifier.js
import axios from 'axios';

export const verifyEmailWithAbstractAPI = async (email) => {
  try {
    console.log('🔍 Verifying email with AbstractAPI:', email);
    
    const response = await axios.get('https://emailreputation.abstractapi.com/v1/', {
      params: {
        api_key: 'd59ddd1afd414baaa479dbb828704961',
        email: email
      },
      timeout: 10000 // 10 seconds timeout
    });

    const data = response.data;

    console.log(' AbstractAPI Response:', {
      email: email,
      isValidFormat: data.is_valid_format?.value,
      isDeliverable: data.deliverability,
      isDisposable: data.is_disposable_email?.value,
      isRoleEmail: data.is_role_email?.value,
      qualityScore: data.quality_score
    });

    // Check email format
    if (!data.is_valid_format?.value) {
      return { 
        isValid: false, 
        message: 'Invalid email format. Please check your email address.' 
      };
    }

    // Check if it's a disposable email
    if (data.is_disposable_email?.value) {
      return { 
        isValid: false, 
        message: 'Temporary or disposable email addresses are not allowed. Please use a permanent email.' 
      };
    }

    // Check deliverability
    if (data.deliverability === 'UNDELIVERABLE') {
      return { 
        isValid: false, 
        message: 'This email address cannot receive emails. Please use a valid email address.' 
      };
    }

    // Check if it's a role-based email (admin@, info@, etc.)
    if (data.is_role_email?.value) {
      return { 
        isValid: false, 
        message: 'Role-based emails (info@, admin@, contact@) are not allowed. Please use a personal email address.' 
      };
    }

    // Quality score check (optional)
    if (data.quality_score && data.quality_score < 0.7) {
      console.log(' Low quality email score:', data.quality_score);
    }

    return { 
      isValid: true, 
      message: 'Email verified successfully',
      data: data
    };

  } catch (error) {
    console.error(' AbstractAPI Error:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data
    });

    // If API fails, fallback to basic validation
    if (error.response?.status === 401) {
      return { 
        isValid: false, 
        message: 'Email verification service unavailable. Please try again later.' 
      };
    }

    // For other errors, proceed with basic validation
    return { 
      isValid: true, 
      message: 'Email verification skipped due to service unavailability' 
    };
  }
};