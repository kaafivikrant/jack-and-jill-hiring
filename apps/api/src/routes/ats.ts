import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jack-and-jill/db';

const createIntegrationSchema = z.object({
  provider: z.enum(['ashby', 'greenhouse', 'lever', 'workday', 'successfactors']),
  apiKey: z.string().min(1),
  webhookUrl: z.string().url().optional(),
});

export async function atsRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.post('/integrations', async (request, reply) => {
    const data = createIntegrationSchema.parse(request.body);

    const employer = await prisma.employer.findUnique({
      where: { userId: request.user.id },
    });

    if (!employer) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Employer not found' },
      });
    }

    const integration = await prisma.atsIntegration.create({
      data: {
        employerId: employer.id,
        provider: data.provider,
        accessToken: data.apiKey, // Should be encrypted in production
        status: 'active',
      },
    });

    return reply.status(201).send({
      id: integration.id,
      provider: integration.provider,
      status: integration.status,
      lastSyncAt: integration.lastSyncAt,
      syncedJobs: 0,
    });
  });

  app.get('/integrations', async (request, reply) => {
    const employer = await prisma.employer.findUnique({
      where: { userId: request.user.id },
    });

    if (!employer) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Employer not found' },
      });
    }

    const integrations = await prisma.atsIntegration.findMany({
      where: { employerId: employer.id },
    });

    return { integrations };
  });

  app.post('/integrations/:id/sync', async (request, reply) => {
    const { id } = request.params as { id: string };

    const integration = await prisma.atsIntegration.findUnique({
      where: { id },
      include: { employer: true },
    });

    if (!integration || integration.employer.userId !== request.user.id) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Integration not found' },
      });
    }

    // Mock sync - in production, call ATS API
    await prisma.atsIntegration.update({
      where: { id },
      data: { lastSyncAt: new Date() },
    });

    return {
      syncId: `sync-${Date.now()}`,
      status: 'completed',
      estimatedCompletion: '0s',
      syncedJobs: Math.floor(Math.random() * 10),
    };
  });
}
