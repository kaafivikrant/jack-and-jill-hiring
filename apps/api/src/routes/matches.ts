import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jack-and-jill/db';

const updateStatusSchema = z.object({
  status: z.enum(['suggested', 'contacted', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn']),
  reasonCode: z.string().optional(),
  reason: z.string().optional(),
  note: z.string().optional(),
});

export async function matchRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.get('/', async (request) => {
    const { jobId, candidateId, status, minScore, limit = '20', offset = '0' } =
      request.query as Record<string, string>;

    const where: any = {};
    if (jobId) where.jobId = jobId;
    if (candidateId) where.candidateId = candidateId;
    if (status) where.status = status;
    if (minScore) where.overallScore = { gte: parseInt(minScore) };

    const matches = await prisma.match.findMany({
      where,
      include: {
        candidate: {
          select: {
            id: true,
            headline: true,
            profileCompleteness: true,
          },
        },
        job: {
          select: {
            id: true,
            title: true,
            employer: { select: { companyName: true } },
          },
        },
      },
      orderBy: { overallScore: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.match.count({ where });

    return { matches, total, hasMore: parseInt(offset) + matches.length < total };
  });

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        candidate: true,
        job: {
          include: {
            employer: { select: { companyName: true } },
          },
        },
      },
    });

    if (!match) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Match not found' },
      });
    }

    return match;
  });

  app.put('/:id/status', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = updateStatusSchema.parse(request.body);

    const match = await prisma.match.findUnique({
      where: { id },
      include: { job: true },
    });

    if (!match) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Match not found' },
      });
    }

    // Validate status transitions
    const validTransitions = getValidTransitions(match.status);
    if (!validTransitions.includes(data.status)) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_TRANSITION',
          message: `Cannot transition from ${match.status} to ${data.status}`,
        },
      });
    }

    const updated = await prisma.match.update({
      where: { id },
      data: {
        status: data.status,
        matchAnalysis: {
          ...(match.matchAnalysis as any || {}),
          lastStatusChange: {
            from: match.status,
            to: data.status,
            reason: data.reason,
            reasonCode: data.reasonCode,
            note: data.note,
            changedAt: new Date(),
          },
        },
        biasAudit: {
          ...(match.biasAudit as any || {}),
          fieldsUsed: ['status', 'overallScore'],
          decisionReasonCode: data.reasonCode,
          rejectedReason: data.reason,
        },
      },
    });

    return updated;
  });
}

function getValidTransitions(currentStatus: string): string[] {
  const transitions: Record<string, string[]> = {
    suggested: ['contacted', 'rejected'],
    contacted: ['screening', 'rejected', 'withdrawn'],
    screening: ['interview', 'rejected', 'withdrawn'],
    interview: ['offer', 'rejected', 'withdrawn'],
    offer: ['hired', 'rejected', 'withdrawn'],
    hired: [],
    rejected: [],
    withdrawn: [],
  };

  return transitions[currentStatus] || [];
}
