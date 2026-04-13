const nodemailer = require('nodemailer');

export default async function handler(req, res) {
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

    // Log environment variables (without sensitive data)
    console.log('Environment check:', {
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_USER: process.env.SMTP_USER ? 'set' : 'not set',
      SMTP_PASS: process.env.SMTP_PASS ? 'set' : 'not set',
      ADMIN_EMAIL: process.env.ADMIN_EMAIL,
      SMTP_FROM_EMAIL: process.env.SMTP_FROM_EMAIL,
    });

    // Create transporter with SMTP configuration
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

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
      from: process.env.SMTP_FROM_EMAIL,
      to: process.env.ADMIN_EMAIL,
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
      from: process.env.SMTP_FROM_EMAIL,
      to: email,
      subject: 'Meeting Confirmation - REDUX CO TECH INDUSTRIES PVT. LTD.',
      html: userEmailHtml,
    };

    // Send both emails
    await transporter.sendMail(adminMailOptions);
    await transporter.sendMail(userMailOptions);

    res.status(200).json({ success: true, message: 'Booking submitted successfully' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to submit booking' });
  }
}
