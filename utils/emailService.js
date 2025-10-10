
// utils/emailService.js - Updated with Professional Template
import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: 'rafay.burraq@gmail.com',
      pass: 'vqinqhvyrujhppxk'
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
    console.log('📧 Starting professional email service...');
    console.log('👤 Issue Creator:', issueCreator);
    console.log('📝 Issue Text:', issueText.substring(0, 50) + '...');
    console.log('👥 Users to notify:', users.length);

    // Create and test transporter
    transporter = createTransporter();
    await transporter.verify();
    console.log('✅ SMTP connection verified');

    let successfulEmails = [];
    let failedEmails = [];

    // Send to first 10 users for testing
    const usersToNotify = users.slice(0, 10);
    
    for (const user of usersToNotify) {
      try {
        const mailOptions = {
          from: '"BIMrely Team" <rafay.burraq@gmail.com>',
          to: user.email,
          subject: `🤝 ${issueCreator.firstName} needs help with an issue - Can you assist?`,
          html: createProfessionalEmailTemplate(user.firstName, issueCreator, issueText),
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Professional email sent to: ${user.email}`);
        successfulEmails.push({ email: user.email, messageId: info.messageId });
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (emailError) {
        console.error(`❌ Failed to send email to ${user.email}:`, emailError.message);
        failedEmails.push({ email: user.email, error: emailError.message });
      }
    }

    console.log(`📧 Professional Email Summary: ${successfulEmails.length} sent, ${failedEmails.length} failed`);
    
    return {
      total: usersToNotify.length,
      successful: successfulEmails.length,
      failed: failedEmails.length,
      successfulEmails: successfulEmails.map(s => s.email),
      failedEmails: failedEmails.map(f => f.email)
    };

  } catch (error) {
    console.error('❌ Error in professional email service:', error.message);
    return {
      success: false,
      message: 'Email service error',
      error: error.message
    };
  }
};

// Test professional template
export const testProfessionalEmail = async () => {
  console.log('🧪 Testing professional email template...');
  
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
    
    console.log('🧪 Professional email test result:', result);
    return result;
  } catch (error) {
    console.error('🧪 Professional email test failed:', error);
    return { success: false, error: error.message };
  }
};

// // utils/emailService.js
// import nodemailer from 'nodemailer';

// // Create transporter with proper configuration
// const createTransporter = () => {
//   return nodemailer.createTransport({
//     host: 'smtp.gmail.com',
//     port: 587,
//     secure: false,
//     auth: {
//       user: 'rafay.burraq@gmail.com',
//       pass: 'vqinqhvyrujhppxk'
//     },
//     tls: {
//       rejectUnauthorized: false
//     }
//   });
// };

// // Validate transporter
// const testTransporter = async (transporter) => {
//   try {
//     await transporter.verify();
//     console.log('✅ SMTP connection verified successfully');
//     return true;
//   } catch (error) {
//     console.error('❌ SMTP connection failed:', error);
//     return false;
//   }
// };

// // Email template for issue notification
// export const sendIssueNotificationEmail = async (issueCreator, issueText, users) => {
//   let transporter;
  
//   try {
//     console.log('📧 Starting email service...');
//     console.log('👤 Issue Creator:', issueCreator);
//     console.log('📝 Issue Text:', issueText.substring(0, 50) + '...');
//     console.log('👥 Users to notify:', users.length);

//     // Create and test transporter
//     transporter = createTransporter();
//     const isConnected = await testTransporter(transporter);
    
//     if (!isConnected) {
//       throw new Error('SMTP connection failed');
//     }

//     // Send emails in small batches
//     const batchSize = 5;
//     let successfulEmails = [];
//     let failedEmails = [];

//     for (let i = 0; i < users.length; i += batchSize) {
//       const batch = users.slice(i, i + batchSize);
//       console.log(`📧 Processing batch ${Math.floor(i/batchSize) + 1}: ${batch.length} emails`);

//       const batchPromises = batch.map(async (user) => {
//         const mailOptions = {
//           from: '"BIMrely" <rafay.burraq@gmail.com>',
//           to: user.email,
//           subject: `🚨 New Issue Reported - Action Required`,
//           html: `
//             <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f4f4f4;">
//               <div style="background: #dc3545; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; color: white;">
//                 <h1>🚨 New Issue Reported</h1>
//                 <p>Stay informed about platform issues</p>
//               </div>
              
//               <div style="background: white; padding: 20px;">
//                 <h2>Hello ${user.firstName},</h2>
                
//                 <p>A new issue has been reported on BIMrely that requires attention.</p>
                
//                 <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0;">
//                   <h3>📋 Issue Details:</h3>
//                   <p><strong>Reported By:</strong> ${issueCreator.firstName} ${issueCreator.lastName}</p>
//                   <p><strong>Issue Description:</strong></p>
//                   <p>"${issueText}"</p>
//                   <p><strong>Reported At:</strong> ${new Date().toLocaleString()}</p>
//                 </div>
                
//                 <p>Please review this issue and take appropriate action if needed.</p>
                
//                 <a href="https://bimrely.com/issues" style="display: inline-block; padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0;">View All Issues</a>
                
//                 <p style="margin-top: 20px;">
//                   <small>
//                     This is an automated notification. Please do not reply to this email.
//                   </small>
//                 </p>
//               </div>
              
//               <div style="text-align: center; margin-top: 20px; padding: 20px; color: #666; font-size: 12px; border-top: 1px solid #ddd;">
//                 <p>&copy; ${new Date().getFullYear()} BIMrely. All rights reserved.</p>
//               </div>
//             </div>
//           `,
//         };

//         try {
//           const info = await transporter.sendMail(mailOptions);
//           console.log(`✅ Email sent to: ${user.email}`);
//           return { success: true, email: user.email, messageId: info.messageId };
//         } catch (emailError) {
//           console.error(`❌ Failed to send email to ${user.email}:`, emailError.message);
//           return { success: false, email: user.email, error: emailError.message };
//         }
//       });

//       const batchResults = await Promise.all(batchPromises);
      
//       successfulEmails.push(...batchResults.filter(result => result.success));
//       failedEmails.push(...batchResults.filter(result => !result.success));

//       // Small delay between batches
//       if (i + batchSize < users.length) {
//         await new Promise(resolve => setTimeout(resolve, 1000));
//       }
//     }

//     console.log(`📧 Email Summary: ${successfulEmails.length} sent, ${failedEmails.length} failed`);
    
//     return {
//       total: users.length,
//       successful: successfulEmails.length,
//       failed: failedEmails.length,
//       failedEmails: failedEmails.map(f => f.email)
//     };

//   } catch (error) {
//     console.error('❌ Error in email service:', error.message);
//     return {
//       success: false,
//       message: 'Email service error',
//       error: error.message
//     };
//   }
// };

// // Test function
// export const testEmailService = async () => {
//   console.log('🧪 Testing email service...');
  
//   const testUsers = [
//     { 
//       email: 'rafay.burraq@gmail.com', // Test with your own email
//       firstName: 'Test', 
//       lastName: 'User' 
//     }
//   ];
  
//   try {
//     const result = await sendIssueNotificationEmail(
//       { firstName: 'Test', lastName: 'Creator' },
//       'This is a test issue to verify email notifications are working correctly.',
//       testUsers
//     );
    
//     console.log('🧪 Test result:', result);
//     return result;
//   } catch (error) {
//     console.error('🧪 Test failed:', error);
//     return { success: false, error: error.message };
//   }
// };