import bcrypt from 'bcryptjs';
import db from '@/lib/db';

const reply = (body, status) => Response.json(body, { status });

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email || !password) return reply({ message: 'All fields are required' }, 400);
    if (password.length < 8) return reply({ message: 'Password must be at least 8 characters' }, 400);

    const hash = await bcrypt.hash(password, 12);
    // New accounts are always Employees. An administrator changes roles in the database.
    await db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
      name, email, hash, 'Employee',
    ]);
    return reply({ message: 'Registration successful' }, 201);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return reply({ message: 'Email is already registered' }, 409);
    console.error('Register error:', error);
    return reply({ message: 'Server error' }, 500);
  }
}
