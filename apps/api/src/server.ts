import fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import dotenv from 'dotenv';
import { prisma } from '@jack-and-jill/db';
import { authRoutes } from './routes/auth';
import { candidateRoutes } from './routes/candidates';
import { employerRoutes } from './routes/employers';
import { jobRoutes } from './routes/jobs';
import { matchRoutes } from './routes/matches';
import { conversationRoutes } from './routes/conversations';
import { atsRoutes } from './routes/ats';
import { errorHandler } from './utils/error-handler';
import { authenticate } from './middleware/auth';

dotenv.config();

const app = fastify({
  logger: {
    level: 'info',
    transport: process.env.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    } : undefined,
  },
});

// Register plugins
app.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
});

app.register(jwt, {
  secret: process.env.JWT_SECRET || 'dev-secret-change-me',
  sign: { expiresIn: process.env.JWT_EXPIRES_IN || '15m' },
});

app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

app.register(swagger, {
  openapi: {
    info: {
      title: 'Jack & Jill API',
      description: 'AI-native hiring platform API',
      version: '1.0.0',
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
});

app.register(swaggerUi, {
  routePrefix: '/docs',
});

// Error handling
app.setErrorHandler(errorHandler);

// Health check
app.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Register routes
app.register(authRoutes, { prefix: '/v1/auth' });
app.register(candidateRoutes, { prefix: '/v1/candidates' });
app.register(employerRoutes, { prefix: '/v1/employers' });
app.register(jobRoutes, { prefix: '/v1/jobs' });
app.register(matchRoutes, { prefix: '/v1/matches' });
app.register(conversationRoutes, { prefix: '/v1/conversations' });
app.register(atsRoutes, { prefix: '/v1/ats' });

// Decorate with auth helper
app.decorate('authenticate', authenticate);

// Graceful shutdown
app.addHook('onClose', async () => {
  await prisma.$disconnect();
});

const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3001');
    await app.listen({ port, host: '0.0.0.0' });
    app.log.info(`Server running on http://localhost:${port}`);
    app.log.info(`API Docs available at http://localhost:${port}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
