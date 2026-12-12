require('dotenv').config();

function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendVolunteerReviewEmail({ to, studentName, eventTitle, decision, hours }) {
  const approved = decision === 'APPROVED';
  const statusText = approved ? 'approved' : 'rejected';
  const subject = `Your volunteer hours were ${statusText}`;
  const message = approved
    ? `${hours} volunteer hour(s) for "${eventTitle}" have been approved.`
    : `Your volunteer hours for "${eventTitle}" were not approved. Please contact the NGO for more information.`;
  const greeting = studentName ? `Hello ${studentName},` : 'Hello,';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [to],
      subject,
      html: `<p>${escapeHtml(greeting)}</p><p>${escapeHtml(message)}</p>`
    })
  });

  if (!response.ok) {
    throw new Error(`Email delivery failed (HTTP ${response.status}).`);
  }
}

module.exports = { isEmailConfigured, sendVolunteerReviewEmail };
