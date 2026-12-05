import db from '@/lib/db';
import { getUser } from '@/lib/auth';
import { generateCertificatePDF } from '@/lib/certificate';

const reply = (message, status) => Response.json({ message }, { status });

export async function GET(req, { params }) {
  const user = getUser(req);
  if (!user) return reply('Unauthorized', 401);

  try {
    const { id } = await params;
    const [[request]] = await db.query('SELECT * FROM requests WHERE id = ?', [id]);
    const allowed = request && (request.email === user.email || user.role === 'Security');
    if (!allowed) return reply('Certificate not found', 404);
    if (request.current_stage !== 'Completed') return reply('Request not yet completed', 400);

    return new Response(await generateCertificatePDF(request), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename=Exit-Certificate-${request.id}.pdf`,
      },
    });
  } catch (error) {
    console.error('Certificate error:', error);
    return reply('Server error', 500);
  }
}
