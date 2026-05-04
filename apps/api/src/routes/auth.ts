import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { prisma } from '@jack-and-jill/db';
import { hashPassword, verifyPassword } from '../utils/hash';
import { validateEmail } from '../utils/security';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['candidate', 'employer']),
  name: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);

    // Security: prevent test mode emails
    if (process.env.NODE_ENV === 'production') {
      validateEmail(body.email);
    }

    const existing = await prisma.user.findUnique({
      where: { email: body.email },
    });

    if (existing) {
      return reply.status(409).send({
        error: { code: 'CONFLICT', message: 'Email already registered' },
      });
    }

    const hashedPassword = await hashPassword(body.password);
    const emailHash = Buffer.from(body.email).toString('base64');

    const user = await prisma.user.create({
      data: {
        email: body.email,
        emailHash,
        password: hashedPassword,
        role: body.role,
      },
    });

    // Create profile based on role
    if (body.role === 'candidate') {
      await prisma.candidate.create({
        data: {
          userId: user.id,
          headline: body.name,
        },
      });
    } else {
      await prisma.employer.create({
        data: {
          userId: user.id,
          companyName: body.name,
        },
      });
    }

    const tokens = generateTokens(user.id, user.email, user.role);

    return reply.status(201).send({
      user: { id: user.id, email: user.email, role: user.role },
      tokens,
    });
  });

  app.post('/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { email: body.email },
    });

    if (!user || !user.password) {
      return reply.status(401).send({
        error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' },
      });
    }

    const valid = await verifyPassword(body.password, user.password);
    if (!valid) {
      return reply.status(401).send({
        error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' },
      });
    }

    const tokens = generateTokens(user.id, user.email, user.role);

    return {
      user: { id: user.id, email: user.email, role: user.role },
      tokens,
    };
  });

  app.post('/refresh', async (request, reply) => {
    const { refreshToken } = request.body as { refreshToken: string };

    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET!) as {
        userId: string;
        email: string;
        role: string;
        type: string;
      };

      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      const tokens = generateTokens(decoded.userId, decoded.email, decoded.role);
      return { tokens };
    } catch {
      return reply.status(401).send({
        error: { code: 'UNAUTHORIZED', message: 'Invalid refresh token' },
      });
    }
  });

  app.get('/me', { onRequest: [app.authenticate] }, async (request) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
      select: { id: true, email: true, role: true, createdAt: true },
    });

    return { user };
  });
}

function generateTokens(userId: string, email: string, role: string) {
  const accessToken = jwt.sign(
    { userId, email, role },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );

  const refreshToken = jwt.sign(
    { userId, email, role, type: 'refresh' },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' }
  );

  return { access: accessToken, refresh: refreshToken };
}
