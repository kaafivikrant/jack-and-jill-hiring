import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jack-and-jill/db';
import { requirePermission } from '../middleware/auth';

const updateCompanySchema = z.object({
  companyName: z.string().min(1).max(255).optional(),
  domain: z.string().optional(),
  size: z.string().optional(),
  industry: z.string().optional(),
});

export async function employerRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.get('/me', async (request, reply) => {
    const employer = await prisma.employer.findUnique({
      where: { userId: request.user.id },
      include: {
        jobs: {
          where: { status: { not: 'archived' } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        teamMembers: true,
        subscriptions: { where: { status: 'active' } },
      },
    });

    if (!employer) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Employer profile not found' },
      });
    }

    return employer;
  });

  app.put('/me', async (request, reply) => {
    const data = updateCompanySchema.parse(request.body);

    const employer = await prisma.employer.update({
      where: { userId: request.user.id },
      data: {
        ...data,
        domainVerified: data.domain ? false : undefined,
        updatedAt: new Date(),
      },
    });

    return employer;
  });

  app.post(
    '/me/verify-domain',
    { onRequest: [requirePermission('company:write')] },
    async (request, reply) => {
      const employer = await prisma.employer.findUnique({
        where: { userId: request.user.id },
      });

      if (!employer || !employer.domain) {
        return reply.status(400).send({
          error: { code: 'BAD_REQUEST', message: 'No domain configured' },
        });
      }

      // Verify DNS TXT record (simplified)
      const isVerified = await verifyDnsTxtRecord(employer.domain, employer.id);

      if (isVerified) {
        await prisma.employer.update({
          where: { id: employer.id },
          data: { domainVerified: true },
        });

        return { verified: true };
      }

      return reply.status(400).send({
        error: {
          code: 'VERIFICATION_FAILED',
          message: `Add TXT record: jackandjill-verify=${employer.id}`,
        },
      });
    }
  );

  app.get('/me/team', async (request, reply) => {
    const employer = await prisma.employer.findUnique({
      where: { userId: request.user.id },
      include: { teamMembers: true },
    });

    if (!employer) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Employer not found' },
      });
    }

    return { team: employer.teamMembers };
  });
}

async function verifyDnsTxtRecord(domain: string, companyId: string): Promise<boolean> {
  try {
    const { promises: dns } = await import('dns');
    const records = await dns.resolveTxt(domain);

    for (const record of records) {
      const joined = record.join('');
      if (joined.includes(`jackandjill-verify=${companyId}`)) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}
