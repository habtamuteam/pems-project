import jwt from 'jsonwebtoken';

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set. See .env.example');
  return process.env.JWT_SECRET;
}

export function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    secret(),
    { expiresIn: '1d' }
  );
}

/** Returns the logged-in user, or null if the token is missing or invalid. */
export function getUser(req) {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(header.slice(7), secret());
  } catch {
    return null;
  }
}
