// utils/emailValidator.js
export const isValidEmail = (email) => {
  // Basic email regex pattern
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  // List of disposable/temporary email domains
  const disposableDomains = [
    'tempmail.com', 'guerrillamail.com', 'mailinator.com', 
    '10minutemail.com', 'throwawaymail.com', 'fakeinbox.com',
    'yopmail.com', 'trashmail.com', 'temp-mail.org','text.com'
    // Add more disposable domains as needed
  ];
  
  if (!emailRegex.test(email)) {
    return { isValid: false, reason: 'Invalid email format' };
  }
  
  const domain = email.split('@')[1].toLowerCase();
  
  // Check if domain is disposable
  if (disposableDomains.includes(domain)) {
    return { isValid: false, reason: 'Temporary email addresses are not allowed' };
  }
  
  // Check for common legitimate domains
  const legitimateDomains = [
    'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 
    'icloud.com', 'aol.com', 'protonmail.com', 'zoho.com',
    // Company domains
    'company.com', 'business.com', 'org.com', 'edu.com'
  ];
  
  if (!legitimateDomains.includes(domain)) {
    // Allow other domains but log for monitoring
    console.log('Uncommon email domain used:', domain);
  }
  
  return { isValid: true };
};