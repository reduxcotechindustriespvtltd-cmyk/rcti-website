/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const functions = require('firebase-functions');
const {onRequest} = require("firebase-functions/https");
const logger = require("firebase-functions/logger");
const {defineSecret} = require('firebase-functions/params');
const nodemailer = require('nodemailer');
const cors = require('cors')({ origin: true });

// Define secrets
const SMTP_PASS = defineSecret('SMTP_PASS');
const SMTP_HOST = defineSecret('SMTP_HOST');
const SMTP_PORT = defineSecret('SMTP_PORT');
const SMTP_SECURE = defineSecret('SMTP_SECURE');
const SMTP_USER = defineSecret('SMTP_USER');
const ADMIN_EMAIL = defineSecret('ADMIN_EMAIL');
const SMTP_FROM_EMAIL = defineSecret('SMTP_FROM_EMAIL');

// Booking API endpoint
exports.bookMeeting = onRequest({ secrets: [SMTP_PASS, SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, ADMIN_EMAIL, SMTP_FROM_EMAIL] }, (req, res) => {
  cors(req, res, async () => {
    // Only allow POST requests
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
      const { name, email, phone, message, date, time } = req.body;

      // Validate required fields
      if (!name || !email || !phone || !date || !time) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const smtpConfig = {
        host: SMTP_HOST.value() || 'smtp.gmail.com',
        port: parseInt(SMTP_PORT.value()) || 587,
        secure: SMTP_SECURE.value() === 'true',
        auth: {
          user: SMTP_USER.value(),
          pass: SMTP_PASS.value(),
        },
      };

      // Log environment variables (without sensitive data)
      logger.info('Environment check:', {
        SMTP_HOST: smtpConfig.host,
        SMTP_PORT: smtpConfig.port,
        SMTP_USER: smtpConfig.auth.user ? 'set' : 'not set',
        SMTP_PASS: SMTP_PASS.value() ? 'set' : 'not set',
        ADMIN_EMAIL: ADMIN_EMAIL.value(),
        SMTP_FROM_EMAIL: SMTP_FROM_EMAIL.value(),
      });

      // Create transporter with SMTP configuration
      const transporter = nodemailer.createTransport(smtpConfig);

      // Email to admin
      const adminEmailHtml = `
        <h2>New Meeting Booking</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${time}</p>
        <p><strong>Message:</strong> ${message || 'No message provided'}</p>
        <hr>
        <p>This booking was made through the RCTI website calendar.</p>
      `;

      const adminMailOptions = {
        from: SMTP_FROM_EMAIL.value(),
        to: ADMIN_EMAIL.value(),
        subject: `New Meeting Booking - ${name}`,
        html: adminEmailHtml,
      };

      // Email to user (confirmation)
      const userEmailHtml = `
        <h2>Meeting Confirmation</h2>
        <p>Dear ${name},</p>
        <p>Your meeting has been scheduled successfully!</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${time}</p>
        <p>We look forward to speaking with you. If you need to reschedule, please reply to this email.</p>
        <hr>
        <p>Best regards,<br>REDUX CO TECH INDUSTRIES PVT. LTD.</p>
      `;

      const userMailOptions = {
        from: SMTP_FROM_EMAIL.value(),
        to: email,
        subject: 'Meeting Confirmation - REDUX CO TECH INDUSTRIES PVT. LTD.',
        html: userEmailHtml,
      };

      // Send both emails
      await transporter.sendMail(adminMailOptions);
      await transporter.sendMail(userMailOptions);

      res.status(200).json({ success: true, message: 'Booking submitted successfully' });
    } catch (error) {
      logger.error('Error sending email:', error);
      res.status(500).json({ error: 'Failed to submit booking' });
    }
  });
});
