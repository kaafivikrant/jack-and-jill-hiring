import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jack-and-jill/db';
import { requirePermission } from '../middleware/auth';

const createJobSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().min(1),
  department: z.string().optional(),
  level: z.string().optional(),
  requirements: z.object({
    skills: z.array(z.object({
      name: z.string(),
      required: z.boolean().default(true),
      minimumProficiency: z.number().min(1).max(5).optional(),
      yearsExperience: z.number().optional(),
    })),
    experienceYears: z.object({
      min: z.number(),
      max: z.number().optional(),
    }).optional(),
  }).optional(),
  compensation: z.object({
    salary: z.object({
      currency: z.string(),
      min: z.number(),
      max: z.number(),
      period: z.enum(['hourly', 'yearly']),
    }),
    equity: z.object({
      available: z.boolean(),
      details: z.string().optional(),
    }).optional(),
    bonus: z.object({
      available: z.boolean(),
      target: z.number().optional(),
    }).optional(),
  }),
  location: z.object({
    type: z.enum(['remote', 'hybrid', 'onsite']),
    cities: z.array(z.string()).optional(),
    countries: z.array(z.string()).optional(),
  }),
  negotiable: z.array(z.object({
    dimension: z.string(),
    min: z.any(),
    max: z.any(),
    hardConstraint: z.boolean(),
  })).optional(),
});

export async function jobRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // Search jobs (public for candidates)
  app.get('/', async (request) => {
    const {
      query,
      location,
      remote,
      salaryMin,
      salaryMax,
      skills,
      limit = '20',
      offset = '0',
    } = request.query as Record<string, string>;

    const where: any = { status: 'published' };

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (location) {
      where.OR = where.OR || [];
      where.OR.push({
        OR: [
          { locationType: location },
          { title: { contains: location, mode: 'insensitive' } },
        ],
      });
    }

    if (remote) {
      where.locationType = 'remote';
    }

    if (salaryMin) {
      where.salaryMax = { gte: parseInt(salaryMin) };
    }

    if (salaryMax) {
      where.salaryMin = { lte: parseInt(salaryMax) };
    }

    const jobs = await prisma.job.findMany({
      where,
      include: {
        employer: { select: { companyName: true, logoUrl: true } },
        requirements: true,
        _count: { select: { matches: true } },
      },
      orderBy: { publishedAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.job.count({ where });

    return { jobs, total, hasMore: parseInt(offset) + jobs.length < total };
  });

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        employer: { select: { companyName: true, logoUrl: true, size: true, industry: true } },
        requirements: { include: { skill: true } },
        _count: { select: { matches: true } },
      },
    });

    if (!job) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Job not found' },
      });
    }

    return job;
  });

  app.post(
    '/',
    { onRequest: [requirePermission('jobs:write')] },
    async (request, reply) => {
      const data = createJobSchema.parse(request.body);

      const employer = await prisma.employer.findUnique({
        where: { userId: request.user.id },
      });

      if (!employer) {
        return reply.status(404).send({
          error: { code: 'NOT_FOUND', message: 'Employer not found' },
        });
      }

      // Create requirements with skill lookup
      const requirementsData = [];
      if (data.requirements?.skills) {
        for (const req of data.requirements.skills) {
          let skill = await prisma.skill.findUnique({
            where: { name: req.name },
          });

          if (!skill) {
            skill = await prisma.skill.create({
              data: { name: req.name, category: 'general' },
            });
          }

          requirementsData.push({
            skillId: skill.id,
            skillName: req.name,
            required: req.required,
            minProficiency: req.minimumProficiency,
            minYears: req.yearsExperience,
          });
        }
      }

      const job = await prisma.job.create({
        data: {
          employerId: employer.id,
          title: data.title,
          description: data.description,
          department: data.department,
          level: data.level,
          salaryMin: data.compensation.salary.min,
          salaryMax: data.compensation.salary.max,
          salaryCurrency: data.compensation.salary.currency,
          salaryPeriod: data.compensation.salary.period,
          equityAvailable: data.compensation.equity?.available || false,
          locationType: data.location.type,
          status: 'draft',
          requirements: { create: requirementsData },
        },
      });

      return reply.status(201).send(job);
    }
  );

  app.post(
    '/:id/publish',
    { onRequest: [requirePermission('jobs:write')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      const employer = await prisma.employer.findUnique({
        where: { userId: request.user.id },
      });

      const job = await prisma.job.findFirst({
        where: { id, employerId: employer?.id },
      });

      if (!job) {
        return reply.status(404).send({
          error: { code: 'NOT_FOUND', message: 'Job not found' },
        });
      }

      const updated = await prisma.job.update({
        where: { id },
        data: { status: 'published', publishedAt: new Date() },
      });

      return updated;
    }
  );
}
