import bcrypt from 'bcryptjs';
import db from '@/lib/db';
import { signToken } from '@/lib/auth';

const reply = (body, status) => Response.json(body, { status });

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return reply({ message: 'Email and password required' }, 400);

    const [[user]] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    const valid = user && (await bcrypt.compare(password, user.password));
    if (!valid) return reply({ message: 'Invalid credentials' }, 401);

    return reply({
      message: 'Login successful',
      token: signToken(user),
      user: { id: user.id, email: user.email, role: user.role },
    }, 200);
  } catch (error) {
    console.error('Login error:', error);
    return reply({ message: 'Server error' }, 500);
  }
}
