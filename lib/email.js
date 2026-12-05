import nodemailer from 'nodemailer';

export async function sendCertificateEmail(request, pdf) {
  const { EMAIL_USER, EMAIL_PASS } = process.env;
  if (!EMAIL_USER || !EMAIL_PASS) {
    console.warn('Email is not configured; certificate was not emailed.');
    return;
  }
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });
  await transporter.sendMail({
    from: EMAIL_USER,
    to: request.email,
    subject: 'Your Final Exit Certificate',
    text: `Dear ${request.name},\n\nYour property exit request has been fully approved. Your certificate is attached.\n\nIndustrial Park Corporation`,
    attachments: [{ filename: `Exit_Certificate_${request.id}.pdf`, content: pdf }],
  });
}
