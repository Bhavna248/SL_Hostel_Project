const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const formatWhatsappNumber = (phone) => {
  // Expecting Indian numbers like 9876543210 or +91...
  if (!phone) return null;
  let p = phone.toString().trim();
  if (p.startsWith('+')) return `whatsapp:${p}`;
  if (p.startsWith('0')) p = p.slice(1);
  if (!p.startsWith('91')) p = '91' + p;
  return `whatsapp:+${p}`;
};

const sendWhatsappMessage = async ({ to, body }) => {
  const from = process.env.WHATSAPP_FROM;
  const toFormatted = formatWhatsappNumber(to);
  if (!from || !toFormatted) {
    console.warn('WhatsApp skipped: from/to not configured');
    return { success: false };
  }

  try {
    const msg = await client.messages.create({
      from,
      to: toFormatted,
      body,
    });
    console.log('WhatsApp sent:', msg.sid);
    return { success: true, sid: msg.sid };
  } catch (error) {
    console.error('WhatsApp error:', error.message);
    return { success: false, error: error.message };
  }
};

const sendLeaveApprovalWhatsapp = async ({ parentMobile, parentName, studentName, fromDate, toDate }) => {
  const body =
    `Dear ${parentName || 'Parent'},\n` +
    `Leave for ${studentName} has been APPROVED.\n` +
    `From: ${new Date(fromDate).toDateString()}\n` +
    `To:   ${new Date(toDate).toDateString()}\n` +
    `- Hostel Management`;
  return sendWhatsappMessage({ to: parentMobile, body });
};

const sendLeaveRejectionWhatsapp = async ({ parentMobile, parentName, studentName, remark }) => {
  const body =
    `Dear ${parentName || 'Parent'},\n` +
    `Leave for ${studentName} has been REJECTED.\n` +
    `Reason: ${remark || 'Not specified'}\n` +
    `- Hostel Management`;
  return sendWhatsappMessage({ to: parentMobile, body });
};

module.exports = {
  sendLeaveApprovalWhatsapp,
  sendLeaveRejectionWhatsapp,
};