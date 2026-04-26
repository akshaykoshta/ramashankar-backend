// ─────────────────────────────────────────────
//  Ramashankar Koshta — Enquiry Backend
//  Node.js + Express + Nodemailer + Twilio
// ─────────────────────────────────────────────

const express    = require('express');
const cors       = require('cors');
const nodemailer = require('nodemailer');
const twilio     = require('twilio');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ── Email transporter (Gmail SMTP) ──
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,      // your Gmail: ramashankar@gmail.com
    pass: process.env.GMAIL_APP_PASS,  // Gmail App Password (not your normal password)
  },
});

// ── Twilio client (WhatsApp) ──
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ── Health check ──
app.get('/', (req, res) => res.send('Ramashankar Koshta — Backend running ✅'));

// ── Enquiry endpoint ──
app.post('/enquiry', async (req, res) => {
  const { name, email, weddingDate, venue, weddingType, message } = req.body;

  if (!name || !email) {
    return res.status(400).json({ success: false, error: 'Name and email are required.' });
  }

  const subject = `📸 New Wedding Enquiry from ${name}`;

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2ddd7;border-radius:4px">
      <h2 style="color:#1e1c1a;margin-bottom:4px">New Enquiry — Ramashankar Koshta Photography</h2>
      <hr style="border:none;border-top:1px solid #e2ddd7;margin:16px 0">
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <tr><td style="padding:8px 0;color:#6b6560;width:140px">Name</td><td style="padding:8px 0;color:#1e1c1a;font-weight:600">${name}</td></tr>
        <tr><td style="padding:8px 0;color:#6b6560">Email</td><td style="padding:8px 0"><a href="mailto:${email}" style="color:#b8956a">${email}</a></td></tr>
        <tr><td style="padding:8px 0;color:#6b6560">Wedding Date</td><td style="padding:8px 0;color:#1e1c1a">${weddingDate || 'Not specified'}</td></tr>
        <tr><td style="padding:8px 0;color:#6b6560">Venue / City</td><td style="padding:8px 0;color:#1e1c1a">${venue || 'Not specified'}</td></tr>
        <tr><td style="padding:8px 0;color:#6b6560">Wedding Type</td><td style="padding:8px 0;color:#1e1c1a">${weddingType || 'Not specified'}</td></tr>
        <tr><td style="padding:8px 0;color:#6b6560;vertical-align:top">Message</td><td style="padding:8px 0;color:#1e1c1a">${message || '—'}</td></tr>
      </table>
      <hr style="border:none;border-top:1px solid #e2ddd7;margin:16px 0">
      <p style="font-size:12px;color:#aaa">Sent from your portfolio website contact form.</p>
    </div>
  `;

  const whatsappMsg =
    `📸 *New Wedding Enquiry!*\n\n` +
    `*Name:* ${name}\n` +
    `*Email:* ${email}\n` +
    `*Wedding Date:* ${weddingDate || 'Not specified'}\n` +
    `*Venue:* ${venue || 'Not specified'}\n` +
    `*Type:* ${weddingType || 'Not specified'}\n` +
    `*Message:* ${message || '—'}`;

  try {
    // 1️⃣ Send Email
    await transporter.sendMail({
      from: `"Wedding Enquiry" <${process.env.GMAIL_USER}>`,
      to:   process.env.NOTIFY_EMAIL,   // email where you want notifications
      replyTo: email,
      subject,
      html: htmlBody,
    });

    // 2️⃣ Auto-reply to customer
    await transporter.sendMail({
      from: `"Ramashankar Koshta Photography" <${process.env.GMAIL_USER}>`,
      to:   email,
      subject: `Thank you for reaching out, ${name}!`,
      html: `
        <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:24px">
          <h2 style="font-weight:400;color:#1e1c1a">Thank you, ${name}!</h2>
          <p style="color:#6b6560;line-height:1.9">I've received your enquiry and will get back to you within 24 hours. I look forward to hearing more about your wedding day.</p>
          <p style="color:#6b6560;line-height:1.9">In the meantime, feel free to explore more of my work at the website.</p>
          <p style="color:#1e1c1a;margin-top:2rem">With warmth,<br><strong>Ramashankar Koshta</strong><br><span style="color:#b8956a;font-size:14px">Wedding Photographer, Pune</span></p>
        </div>
      `,
    });

    // 3️⃣ Send WhatsApp via Twilio
    await twilioClient.messages.create({
      from: 'whatsapp:' + process.env.TWILIO_WHATSAPP_FROM,  // e.g. whatsapp:+14155238886
      to:   'whatsapp:' + process.env.YOUR_WHATSAPP_NUMBER,  // e.g. whatsapp:+919876543210
      body: whatsappMsg,
    });

    res.json({ success: true, message: 'Enquiry sent successfully!' });

  } catch (err) {
    console.error('Error sending notification:', err);
    res.status(500).json({ success: false, error: 'Failed to send enquiry. Please try again.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));