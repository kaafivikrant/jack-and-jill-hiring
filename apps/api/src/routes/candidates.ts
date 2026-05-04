import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jack-and-jill/db';

const updateProfileSchema = z.object({
  headline: z.string().max(255).optional(),
  summary: z.string().max(2000).optional(),
  remotePreference: z.enum(['remote', 'hybrid', 'onsite', 'flexible']).optional(),
  salaryMin: z.number().positive().optional(),
  salaryMax: z.number().positive().optional(),
  salaryCurrency: z.string().length(3).optional(),
  salaryPeriod: z.enum(['hourly', 'yearly']).optional(),
  equityPreference: z.enum(['required', 'preferred', 'indifferent']).optional(),
});

export async function candidateRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.get('/me', async (request, reply) => {
    const candidate = await prisma.candidate.findUnique({
      where: { userId: request.user.id },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
      },
    });

    if (!candidate) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Candidate profile not found' },
      });
    }

    return candidate;
  });

  app.put('/me', async (request, reply) => {
    const data = updateProfileSchema.parse(request.body);

    const candidate = await prisma.candidate.update({
      where: { userId: request.user.id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

    return candidate;
  });

  app.get('/me/matches', async (request, reply) => {
    const candidate = await prisma.candidate.findUnique({
      where: { userId: request.user.id },
    });

    if (!candidate) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Candidate profile not found' },
      });
    }

    const { status, limit = '20', offset = '0' } = request.query as Record<string, string>;

    const where: any = { candidateId: candidate.id };
    if (status) where.status = status;

    const matches = await prisma.match.findMany({
      where,
      include: {
        job: {
          include: {
            employer: { select: { companyName: true, logoUrl: true } },
          },
        },
      },
      orderBy: { overallScore: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.match.count({ where });

    return {
      matches,
      total,
      hasMore: parseInt(offset) + matches.length < total,
    };
  });
}
