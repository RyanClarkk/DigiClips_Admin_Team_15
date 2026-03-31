const nodemailer = require('nodemailer');

// TODO(email): For real SMTP sending, set EMAIL_USER and EMAIL_PASS via environment variables.
// Current team demo can run in simulated fallback mode from /api/subscriber/alert/test
// when SMTP auth is not configured.

// Configure email settings
const emailConfig = {
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587', 10),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER || 'digiclipsemail@gmail.com',
    pass: process.env.EMAIL_PASS || 'qbhn byyy mqrv wuyi'
  }
};

// Create email transporter
const transporter = nodemailer.createTransport(emailConfig);

// Base URL for frontend
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';

/**
 * Send an email to a recipient
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML content
 * @returns {Promise} - Email sending result
 */
async function sendEmail(to, subject, html) {
  const mailOptions = {
    from: `"DigiClips" <${emailConfig.auth.user}>`,
    to,
    subject,
    html
  };

  try {
    console.log(`Sending email to: ${to}`);
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to} with ID: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`Error sending email to ${to}:`, error);
    throw error;
  }
}

/**
 * Send an email to users when their demo request is approved
 * @param {string} email - User's email
 * @returns {Promise} - Email sending result
 */
async function sendDemoApprovalEmail(email) {
  const subject = 'DigiClips Demo Request Approved';
  const html = `
    <p>Hello,</p>
    <p>Your request for a DigiClips demo with ads has been approved!</p>
    <p>You can now access the demo by visiting <a href="${frontendUrl}/login">DigiClips</a> and clicking on "Apply for Demo with Ads" button.</p>
    <p>You will have access to 5 free searches with ads.</p>
    <p>Thank you for your interest in DigiClips!</p>
    <p>Best regards,<br>The DigiClips Team</p>
  `;
  
  return sendEmail(email, subject, html);
}

module.exports = {
  sendEmail,
  sendDemoApprovalEmail,
  getRuntimeStatus: () => ({
    host: emailConfig.host,
    port: emailConfig.port,
    secure: emailConfig.secure,
    authConfigured: !!(emailConfig.auth?.user && emailConfig.auth?.pass),
    usingEnvCredentials: !!(process.env.EMAIL_USER && process.env.EMAIL_PASS)
  })
};
