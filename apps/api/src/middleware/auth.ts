import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { prisma } from '@jack-and-jill/db';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthenticatedUser;
  }
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.status(401).send({
        error: { code: 'UNAUTHORIZED', message: 'Missing or invalid token' },
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthenticatedUser;

    // Verify user still exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      return reply.status(401).send({
        error: { code: 'UNAUTHORIZED', message: 'User not found' },
      });
    }

    request.user = user;
  } catch (err) {
    return reply.status(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' },
    });
  }
}

export function requireRole(allowedRoles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!allowedRoles.includes(request.user.role)) {
      return reply.status(403).send({
        error: { code: 'FORBIDDEN', message: 'Insufficient permissions' },
      });
    }
  };
}

export function requirePermission(permission: string) {
  const ROLE_PERMISSIONS: Record<string, string[]> = {
    candidate: ['profile:read', 'profile:write', 'jobs:read', 'matches:read', 'conversations:read', 'conversations:write'],
    employer: ['company:read', 'company:write', 'jobs:read', 'jobs:write', 'matches:read', 'matches:write', 'team:read'],
    admin: ['*'],
    super_admin: ['*'],
  };

  return async (request: FastifyRequest, reply: FastifyReply) => {
    const userPerms = ROLE_PERMISSIONS[request.user.role] || [];
    if (!userPerms.includes('*') && !userPerms.includes(permission)) {
      return reply.status(403).send({
        error: { code: 'FORBIDDEN', message: `Missing permission: ${permission}` },
      });
    }
  };
}
