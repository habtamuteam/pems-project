import db from '@/lib/db';
import { getUser } from '@/lib/auth';
import { generateCertificatePDF } from '@/lib/certificate';
import { sendCertificateEmail } from '@/lib/email';

const reply = (body, status = 200) => Response.json(body, { status });

// Which stage each role may act on, which column it updates, and what comes next.
const WORKFLOW = {
  Supervisor: { stage: 'Supervisor', column: 'supervisorStatus', next: 'PropertyManager' },
  'Property Manager': { stage: 'PropertyManager', column: 'propertyManagerStatus', next: 'Security' },
  Security: { stage: 'Security', column: 'securityStatus', next: 'Completed' },
};

// GET: employees see their own requests; approvers see requests waiting for them.
export async function GET(req) {
  const user = getUser(req);
  if (!user) return reply({ message: 'Unauthorized' }, 401);

  try {
    const id = new URL(req.url).searchParams.get('id');
    const step = WORKFLOW[user.role];

    if (id) {
      const [[row]] = await db.query('SELECT * FROM requests WHERE id = ?', [id]);
      const allowed = row && (row.email === user.email || user.role === 'Security');
      return allowed ? reply(row) : reply({ message: 'Request not found' }, 404);
    }

    const [rows] = step
      ? await db.query('SELECT * FROM requests WHERE current_stage = ? AND status = ?', [step.stage, 'Pending'])
      : await db.query('SELECT * FROM requests WHERE email = ?', [user.email]);
    return reply(rows);
  } catch (error) {
    console.error('GET /api/requests error:', error);
    return reply({ message: 'Server error' }, 500);
  }
}

// POST: an employee submits a new request.
export async function POST(req) {
  const user = getUser(req);
  if (!user) return reply({ message: 'Unauthorized' }, 401);
  if (user.role !== 'Employee') return reply({ message: 'Only employees can submit requests' }, 403);

  try {
    const body = await req.json().catch(() => ({}));
    const [name, department, items, reason] = ['name', 'department', 'items', 'reason'].map((key) =>
      String(body[key] || '').trim()
    );
    if (!name || !department || !items || !reason) return reply({ message: 'Missing required fields' }, 400);

    const values = [name, department, user.email, items, reason];
    const [duplicates] = await db.query(
      `SELECT id FROM requests
       WHERE name = ? AND department = ? AND email = ? AND items = ? AND reason = ? AND status = 'Pending'`,
      values
    );
    if (duplicates.length) return reply({ message: 'Duplicate request exists' }, 409);

    const [result] = await db.query(
      'INSERT INTO requests (name, department, email, items, reason) VALUES (?, ?, ?, ?, ?)',
      values
    );
    const [[created]] = await db.query('SELECT * FROM requests WHERE id = ?', [result.insertId]);
    return reply(created, 201);
  } catch (error) {
    console.error('POST /api/requests error:', error);
    return reply({ message: 'Server error' }, 500);
  }
}

// PUT: an approver approves or rejects. The role comes from the token, never from the request body.
export async function PUT(req) {
  const user = getUser(req);
  if (!user) return reply({ message: 'Unauthorized' }, 401);
  const step = WORKFLOW[user.role];
  if (!step) return reply({ message: 'You are not allowed to approve requests' }, 403);

  try {
    const { id, decision, comment } = await req.json().catch(() => ({}));
    if (!id || !['Approved', 'Rejected'].includes(decision)) {
      return reply({ message: 'A valid id and decision are required' }, 400);
    }

    const approved = decision === 'Approved';
    const nextStage = approved ? step.next : 'Rejected';
    let status = 'Pending';
    if (!approved) status = `Rejected by ${user.role}`;
    else if (nextStage === 'Completed') status = 'Exited';

    // The WHERE clause stops skipped stages and double approvals.
    const [result] = await db.query(
      `UPDATE requests SET ${step.column} = ?, current_stage = ?, status = ?
       WHERE id = ? AND current_stage = ? AND status = 'Pending'`,
      [decision, nextStage, status, id, step.stage]
    );
    if (!result.affectedRows) return reply({ message: 'This request is not waiting for your approval' }, 409);

    await db.query(
      'INSERT INTO approvals (request_id, role, status, comment, approved_at) VALUES (?, ?, ?, ?, NOW())',
      [id, user.role, decision, String(comment || '')]
    );
    const [[updated]] = await db.query('SELECT * FROM requests WHERE id = ?', [id]);

    if (nextStage === 'Completed') {
      try {
        await sendCertificateEmail(updated, await generateCertificatePDF(updated));
      } catch (error) {
        console.error('Certificate email failed:', error);
      }
    }
    return reply(updated);
  } catch (error) {
    console.error('PUT /api/requests error:', error);
    return reply({ message: 'Server error' }, 500);
  }
}
