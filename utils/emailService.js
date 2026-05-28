
// utils/emailService.js - Updated with Professional Template
import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Professional Email Template
const createProfessionalEmailTemplate = (userName, issueCreator, issueText) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Issue Reported</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #334155;
      background: #f8fafc;
      margin: 0;
      padding: 20px;
    }
    
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    }
    
    .header {
      background: linear(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 30px;
      text-align: center;
      color: white;
    }
    
    .logo {
      font-size: 24px;
      font-weight: 700;
      margin-bottom: 10px;
    }
    
    .header h1 {
      font-size: 28px;
      font-weight: 600;
      margin: 0;
      opacity: 0.95;
    }
    
    .header p {
      font-size: 16px;
      opacity: 0.8;
      margin-top: 8px;
    }
    
    .content {
      padding: 40px 30px;
    }
    
    .greeting {
      font-size: 18px;
      color: #1e293b;
      margin-bottom: 24px;
    }
    
    .message {
      background: #f1f5f9;
      padding: 24px;
      border-radius: 12px;
      border-left: 4px solid #3b82f6;
      margin: 24px 0;
    }
    
    .message p {
      font-size: 16px;
      color: #475569;
      margin-bottom: 16px;
    }
    
    .issue-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
    
    .issue-header {
      display: flex;
      align-items: center;
      margin-bottom: 16px;
    }
    
    .issue-icon {
      width: 48px;
      height: 48px;
      background: #dbeafe;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 16px;
    }
    
    .issue-icon svg {
      width: 24px;
      height: 24px;
      color: #3b82f6;
    }
    
    .issue-title {
      font-size: 20px;
      font-weight: 600;
      color: #1e293b;
    }
    
    .issue-details {
      display: grid;
      gap: 12px;
    }
    
    .detail-item {
      display: flex;
      align-items: flex-start;
    }
    
    .detail-label {
      font-weight: 500;
      color: #64748b;
      min-width: 120px;
    }
    
    .detail-value {
      color: #1e293b;
      flex: 1;
    }
    
    .issue-description {
      background: #f8fafc;
      padding: 16px;
      border-radius: 8px;
      border-left: 3px solid #e2e8f0;
      margin-top: 12px;
    }
    
    .cta-section {
      text-align: center;
      margin: 32px 0;
    }
    
    .cta-button {
      display: inline-block;
      background: linear(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      padding: 14px 32px;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 500;
      font-size: 16px;
      transition: all 0.3s ease;
      box-shadow: 0 4px 6px rgba(59, 130, 246, 0.25);
    }
    
    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 12px rgba(59, 130, 246, 0.3);
    }
    
    .help-section {
      background: #f0f9ff;
      padding: 20px;
      border-radius: 12px;
      border: 1px solid #bae6fd;
      margin: 24px 0;
    }
    
    .help-title {
      font-size: 16px;
      font-weight: 600;
      color: #0369a1;
      margin-bottom: 8px;
    }
    
    .help-text {
      font-size: 14px;
      color: #0c4a6e;
    }
    
    .footer {
      background: #f8fafc;
      padding: 30px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
    }
    
    .footer-text {
      font-size: 14px;
      color: #64748b;
      margin-bottom: 8px;
    }
    
    .unsubscribe {
      font-size: 12px;
      color: #94a3b8;
      margin-top: 16px;
    }
    
    @media (max-width: 600px) {
      .content {
        padding: 24px 20px;
      }
      
      .header {
        padding: 30px 20px;
      }
      
      .issue-header {
        flex-direction: column;
        text-align: center;
      }
      
      .issue-icon {
        margin-right: 0;
        margin-bottom: 12px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <!-- Header -->
    <div class="header">
      <div class="logo">BIMrely</div>
      <h1>New Issue Reported</h1>
      <p>Collaborate and help solve platform challenges</p>
    </div>
    
    <!-- Content -->
    <div class="content">
      <div class="greeting">
        Hi <strong>${userName}</strong>,
      </div>
      
      <div class="message">
        <p>A team member has reported an issue where they need assistance. Your expertise could help resolve this challenge.</p>
        <p>This is an opportunity to collaborate and strengthen our platform together.</p>
      </div>
      
      <!-- Issue Card -->
      <div class="issue-card">
        <div class="issue-header">
          <div class="issue-icon">
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
            </svg>
          </div>
          <div class="issue-title">Issue Details</div>
        </div>
        
        <div class="issue-details">
          <div class="detail-item">
            <span class="detail-label">Reported by:</span>
            <span class="detail-value">${issueCreator.firstName} ${issueCreator.lastName}</span>
          </div>
          
          <div class="detail-item">
            <span class="detail-label">Reported at:</span>
            <span class="detail-value">${new Date().toLocaleString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</span>
          </div>
          
          <div class="detail-item">
            <span class="detail-label">Description:</span>
          </div>
        </div>
        
        <div class="issue-description">
          "${issueText}"
        </div>
      </div>
      
      <!-- Help Section -->
      <div class="help-section">
        <div class="help-title">💡 How you can help</div>
        <div class="help-text">
          If you have experience with similar challenges or know a solution, your input would be greatly appreciated. Share your insights to help ${issueCreator.firstName} resolve this issue.
        </div>
      </div>
      
      <!-- CTA Section -->
      <div class="cta-section">
        <a href="https://bimrely.com/issues" class="cta-button">
          View Issue & Provide Help
        </a>
      </div>
      
      <p style="text-align: center; color: #64748b; font-size: 14px; margin-top: 16px;">
        Together, we can build a better platform experience for everyone.
      </p>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      <div class="footer-text">
        <strong>BIMrely Team</strong><br>
        Building better collaboration tools
      </div>
      <div class="footer-text">
        This notification was sent to keep you informed about platform activities.
      </div>
      <div class="unsubscribe">
        <a href="https://bimrely.com/notifications" style="color: #94a3b8; text-decoration: none;">Manage notifications</a>
        • 
        <a href="https://bimrely.com/unsubscribe" style="color: #94a3b8; text-decoration: none;">Unsubscribe</a>
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

// Main email function
export const sendIssueNotificationEmail = async (issueCreator, issueText, users) => {
  let transporter;
  
  try {
    console.log(' Starting professional email service...');
    console.log(' Issue Creator:', issueCreator);
    console.log(' Issue Text:', issueText.substring(0, 50) + '...');
    console.log(' Users to notify:', users.length);

    // Create and test transporter
    transporter = createTransporter();
    await transporter.verify();
    console.log(' SMTP connection verified');

    let successfulEmails = [];
    let failedEmails = [];

    // Send to first 10 users for testing
    const usersToNotify = users.slice(0, 10);
    
    for (const user of usersToNotify) {
      try {
        const mailOptions = {
          from: '"BIMrely Team" <bim@bimrely.com>',
          to: user.email,
          subject: ` ${issueCreator.firstName} needs help with an issue - Can you assist?`,
          html: createProfessionalEmailTemplate(user.firstName, issueCreator, issueText),
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(` Professional email sent to: ${user.email}`);
        successfulEmails.push({ email: user.email, messageId: info.messageId });
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (emailError) {
        console.error(` Failed to send email to ${user.email}:`, emailError.message);
        failedEmails.push({ email: user.email, error: emailError.message });
      }
    }

    console.log(` Professional Email Summary: ${successfulEmails.length} sent, ${failedEmails.length} failed`);
    
    return {
      total: usersToNotify.length,
      successful: successfulEmails.length,
      failed: failedEmails.length,
      successfulEmails: successfulEmails.map(s => s.email),
      failedEmails: failedEmails.map(f => f.email)
    };

  } catch (error) {
    console.error(' Error in professional email service:', error.message);
    return {
      success: false,
      message: 'Email service error',
      error: error.message
    };
  }
};

// Test professional template
export const testProfessionalEmail = async () => {
  console.log(' Testing professional email template...');
  
  const testUsers = [
    { 
      email: 'rafay.burraq@gmail.com',
      firstName: 'Rafay', 
      lastName: 'Burraq' 
    }
  ];
  
  try {
    const result = await sendIssueNotificationEmail(
      { firstName: 'Dan', lastName: 'Delpan' },
      'I\'m facing challenges with the 3D model rendering in the latest project. The textures are not loading properly and there seems to be a performance issue when navigating through complex sections. Has anyone encountered similar problems or found effective solutions?',
      testUsers
    );
    
    console.log(' Professional email test result:', result);
    return result;
  } catch (error) {
    console.error(' Professional email test failed:', error);
    return { success: false, error: error.message };
  }
};

