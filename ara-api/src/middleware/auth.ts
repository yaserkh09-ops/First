import { Response, NextFunction } from 'express';
import { supabaseAdmin } from '../db/supabase';
import { AuthRequest, UserRole } from '../types';

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.slice(7);

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return res.status(401).json({ error: 'User profile not found' });
  }

  if (!profile.active) {
    return res.status(403).json({ error: 'Account is deactivated' });
  }

  req.user = profile;
  req.supabaseToken = token;
  next();
}

export function requireRoles(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// Convenience guards
export const requireAdmin = requireRoles('ara_admin');
export const requireAdminOrPharmaAdmin = requireRoles('ara_admin', 'pharma_admin');
export const requireAdminOrCustomerAdmin = requireRoles('ara_admin', 'customer_admin');
export const requireAdminPharmaOrRep = requireRoles('ara_admin', 'pharma_admin', 'rep');
export const requireAnyRole = requireRoles('ara_admin', 'pharma_admin', 'rep', 'customer_admin');
