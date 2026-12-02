import PDFDocument from 'pdfkit';

export function generateCertificatePDF(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).fillColor('#003366').text('Industrial Park Corporation', { align: 'center' });
    doc.moveDown();
    doc.fontSize(16).fillColor('black').text('Final Exit Certificate', { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(12);
    doc.text(`Certificate ID: PEMS-${String(data.id).padStart(5, '0')}`);
    doc.text(`Employee Name: ${data.name}`);
    doc.text(`Department: ${data.department}`);
    doc.text(`Email: ${data.email}`);
    doc.text(`Items: ${data.items}`);
    doc.text(`Reason: ${data.reason}`);
    doc.moveDown();
    doc.text(`Supervisor Approval: ${data.supervisorStatus}`);
    doc.text(`Property Manager Approval: ${data.propertyManagerStatus}`);
    doc.text(`Security Verification: ${data.securityStatus}`);
    doc.moveDown();
    doc.text('Final Status: Cleared for Exit');
    doc.text(`Issued At: ${new Date().toLocaleString('en-US', { timeZone: 'Africa/Addis_Ababa' })}`);
    doc.end();
  });
}
