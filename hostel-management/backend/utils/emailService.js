const nodemailer = require('nodemailer');

const isEmailConfigured = () => {
  const user = process.env.EMAIL_USER && process.env.EMAIL_USER.trim();
  const pass = process.env.EMAIL_PASS && process.env.EMAIL_PASS.trim();
  const isPlaceholder =
    !user ||
    !pass ||
    user === 'your_email@gmail.com' ||
    pass === 'your_app_password' ||
    pass === 'your_password';
  return { ok: !isPlaceholder, user, pass };
};

const createTransporter = () => {
  const { ok, user, pass } = isEmailConfigured();
  if (!ok) {
    throw new Error(
      'Email not configured. Set EMAIL_USER and EMAIL_PASS in .env. For Gmail use App Password (not normal password).'
    );
  }
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_PORT === '465',
    auth: { user, pass },
  });
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    if (!to?.trim()) {
      console.warn('Email skipped: no recipient (to) provided.');
      return { success: false, error: 'No recipient email' };
    }
    const transporter = createTransporter();

    const primaryRecipient = to.trim();
    const debugRecipient = process.env.EMAIL_DEBUG_TO && process.env.EMAIL_DEBUG_TO.trim();
    const recipients = [primaryRecipient];
    if (debugRecipient && !recipients.includes(debugRecipient)) {
      recipients.push(debugRecipient);
    }

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER || 'Hostel Management <noreply@hostel.com>',
      to: recipients.join(','),
      subject: subject || '(No subject)',
      html: html || '<p>No content</p>',
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email error:', error.message);
    if (error.code) console.error('Error code:', error.code);
    return { success: false, error: error.message };
  }
};

const sendLeaveApprovalEmail = async ({ parentEmail, parentName, studentName, fromDate, toDate, remark }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9;">
      <div style="background: #4f46e5; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
        <h1 style="margin:0">🏫 Hostel Management System</h1>
      </div>
      <div style="background: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #22c55e;">✅ Leave Request Approved</h2>
        <p>Dear <strong>${parentName || 'Parent/Guardian'}</strong>,</p>
        <p>This is to inform you that the leave request for your ward <strong>${studentName}</strong> has been <strong style="color: #22c55e;">APPROVED</strong>.</p>
        <table style="width:100%; border-collapse: collapse; margin: 15px 0;">
          <tr style="background: #f3f4f6;"><td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Student Name</strong></td><td style="padding: 10px; border: 1px solid #e5e7eb;">${studentName}</td></tr>
          <tr><td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>From Date</strong></td><td style="padding: 10px; border: 1px solid #e5e7eb;">${new Date(fromDate).toDateString()}</td></tr>
          <tr style="background: #f3f4f6;"><td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>To Date</strong></td><td style="padding: 10px; border: 1px solid #e5e7eb;">${new Date(toDate).toDateString()}</td></tr>
        </table>
        <p style="color: #6b7280; font-size: 12px;">Please ensure your ward returns to the hostel by the approved date. For any queries, contact the warden's office.</p>
        <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
        <p style="text-align: center; color: #9ca3af; font-size: 12px;">Hostel Management System &bull; Automated Notification</p>
      </div>
    </div>`;
  return sendEmail({ to: parentEmail, subject: `Leave Approved - ${studentName}`, html });
};

const sendLeaveRejectionEmail = async ({ parentEmail, parentName, studentName, fromDate, toDate, remark }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9;">
      <div style="background: #4f46e5; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
        <h1 style="margin:0">🏫 Hostel Management System</h1>
      </div>
      <div style="background: white; padding: 25px; border-radius: 0 0 8px 8px;">
        <h2 style="color: #ef4444;">❌ Leave Request Rejected</h2>
        <p>Dear <strong>${parentName || 'Parent/Guardian'}</strong>,</p>
        <p>The leave request for <strong>${studentName}</strong> has been <strong style="color: #ef4444;">REJECTED</strong>.</p>
        <p><strong>Reason:</strong> ${remark || 'Not specified'}</p>
        <p style="color: #6b7280; font-size: 12px;">For queries, contact the warden's office.</p>
      </div>
    </div>`;
  return sendEmail({ to: parentEmail, subject: `Leave Rejected - ${studentName}`, html });
};

const sendComplaintResolvedEmail = async ({ studentEmail, studentName, complaintType, resolutionNote }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9;">
      <div style="background: #4f46e5; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
        <h1 style="margin:0">🏫 Hostel Management System</h1>
      </div>
      <div style="background: white; padding: 25px; border-radius: 0 0 8px 8px;">
        <h2 style="color: #22c55e;">✅ Complaint Resolved</h2>
        <p>Dear <strong>${studentName}</strong>,</p>
        <p>Your <strong>${complaintType}</strong> complaint has been resolved.</p>
        <p><strong>Resolution Note:</strong> ${resolutionNote || 'Issue has been fixed.'}</p>
      </div>
    </div>`;
  return sendEmail({ to: studentEmail, subject: `Complaint Resolved - ${complaintType}`, html });
};

module.exports = { sendEmail, sendLeaveApprovalEmail, sendLeaveRejectionEmail, sendComplaintResolvedEmail };
