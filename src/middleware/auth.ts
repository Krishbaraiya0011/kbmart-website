import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminSessions, adminUsers } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { hashToken, safeEqualString } from '../lib/security.ts';

export interface AuthenticatedAdmin {
  id: number;
  email: string;
  name: string;
  role: string;
  authType: 'session' | 'firebase';
}

export interface AdminRequest extends Request {
  adminUser?: AuthenticatedAdmin;
}

export async function requireAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to the Admin Dashboard.' });
    return;
  }

  const rawToken = header.slice('Bearer '.length).trim();
  if (!rawToken) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  // 1. Check server-side opaque session token (Email + Password login)
  try {
    const tokenHash = hashToken(rawToken);
    const rows = await db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        name: adminUsers.name,
        role: adminUsers.role,
      })
      .from(adminSessions)
      .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
      .where(
        and(
          eq(adminSessions.tokenHash, tokenHash),
          gt(adminSessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (rows[0]) {
      req.adminUser = {
        ...rows[0],
        authType: 'session',
      };
      next();
      return;
    }
  } catch (error) {
    console.error('Admin session verification error:', error);
    res.status(500).json({ error: 'Authentication check failed. Please try again.' });
    return;
  }

  // 2. Fallback: Verify Firebase ID token for authorized admin emails only
  try {
    const decoded = await adminAuth.verifyIdToken(rawToken);
    const email = (decoded.email ?? '').toLowerCase().trim();
    if (!email) {
      res.status(403).json({ error: 'Access denied. Account email missing.' });
      return;
    }

    const envAdminEmail = (process.env['ADMIN_EMAIL'] ?? '').toLowerCase().trim();
    if (envAdminEmail && safeEqualString(email, envAdminEmail)) {
      const existing = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, email))
        .limit(1);

      const adminRow =
        existing[0] ??
        (
          await db
            .insert(adminUsers)
            .values({
              uid: decoded.uid,
              email,
              name: decoded.name || 'Store Admin',
              role: 'admin',
            })
            .onConflictDoUpdate({
              target: adminUsers.email,
              set: { uid: decoded.uid },
            })
            .returning()
        )[0];

      req.adminUser = {
        id: adminRow.id,
        email: adminRow.email,
        name: adminRow.name,
        role: adminRow.role,
        authType: 'firebase',
      };
      next();
      return;
    }

    const matched = await db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        name: adminUsers.name,
        role: adminUsers.role,
      })
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    if (matched[0]) {
      req.adminUser = {
        ...matched[0],
        authType: 'firebase',
      };
      next();
      return;
    }

    res.status(403).json({ error: 'Access denied. You are not authorized to access the KB MART Admin Dashboard.' });
    return;
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}
