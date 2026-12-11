import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

/**
 * Autenticação endurecida (antes de abrir ao público):
 * - Senha do assinante: bcrypt com sal (12 rounds), nunca SHA-256 sem sal.
 * - Código do admin: NUNCA guardado em texto. Guardar só o hash bcrypt
 *   em ADMIN_CODE_HASH (gerado com scripts/gerar-hash-admin.ts).
 *   Em migração, o código antigo em texto deve ser descartado e um novo
 *   código criado via POST /actions setupAdmin / changeAdminCode.
 * - Sessão do assinante: JWT assinado com JWT_SECRET (mín. 32 caracteres),
 *   expiração 7 dias, enviado como cookie httpOnly pelo servidor.
 *   O token aleatório também pode ser guardado com hash em sessions.token_hash.
 */

const SALT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function checkPassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

export async function hashAdminCode(code: string): Promise<string> {
  return bcrypt.hash(code, SALT_ROUNDS);
}

export async function checkAdminCode(code: string, hash: string): Promise<boolean> {
  if (!code || !hash) return false;
  return bcrypt.compare(code, hash);
}

export function signSubscriberToken(subscriberId: number, email: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET deve ter ao menos 32 caracteres.');
  }
  return jwt.sign({ sub: subscriberId, email, role: 'subscriber' }, secret, { expiresIn: '7d' });
}

export function verifySubscriberToken(token: string): { sub: number; email: string } | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const decoded = jwt.verify(token, secret) as unknown as { sub: number; email: string };
    return decoded;
  } catch {
    return null;
  }
}

export function randomToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
