import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jack-and-jill/db';
import { detectPromptInjection } from '../utils/security';

const createConversationSchema = z.object({
  agent: z.enum(['jack', 'jill']),
  channel: z.enum(['web', 'whatsapp', 'voice']),
  initialMessage: z.string().optional(),
});

const sendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
});

export async function conversationRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.post('/', async (request, reply) => {
    const data = createConversationSchema.parse(request.body);

    const candidate = await prisma.candidate.findUnique({
      where: { userId: request.user.id },
    });

    if (!candidate) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Candidate not found' },
      });
    }

    const conversation = await prisma.conversation.create({
      data: {
        userId: request.user.id,
        agent: data.agent,
        channel: data.channel,
        state: 'greeting',
        context: {},
      },
    });

    // Create initial agent message
    const agentReply = getAgentGreeting(data.agent);
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'agent',
        content: agentReply.content,
        metadata: agentReply.metadata,
      },
    });

    // If initial message provided, process it
    if (data.initialMessage) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: 'user',
          content: data.initialMessage,
        },
      });

      // Simple response (would call LLM in production)
      const response = generateSimpleResponse(data.agent, data.initialMessage);
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: 'agent',
          content: response.content,
          metadata: response.metadata,
        },
      });

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { state: 'intake', updatedAt: new Date() },
      });
    }

    const fullConversation = await prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    return reply.status(201).send(fullConversation);
  });

  app.get('/', async (request) => {
    const { agent, limit = '20' } = request.query as Record<string, string>;

    const where: any = { userId: request.user.id };
    if (agent) where.agent = agent;

    const conversations = await prisma.conversation.findMany({
      where,
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: parseInt(limit),
    });

    return { conversations };
  });

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: request.user.id },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!conversation) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Conversation not found' },
      });
    }

    return conversation;
  });

  app.post('/:id/messages', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = sendMessageSchema.parse(request.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: request.user.id },
    });

    if (!conversation) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Conversation not found' },
      });
    }

    // Security: check for prompt injection
    if (detectPromptInjection(data.content)) {
      // Log security event
      console.warn(`Prompt injection attempt detected in conversation ${id}`);

      await prisma.message.create({
        data: {
          conversationId: id,
          role: 'user',
          content: data.content,
          metadata: { flagged: true, reason: 'prompt_injection_detected' },
        },
      });

      await prisma.message.create({
        data: {
          conversationId: id,
          role: 'agent',
          content: "I'm not sure I understood that correctly. Could you rephrase?",
          metadata: { flaggedResponse: true },
        },
      });

      await prisma.conversation.update({
        where: { id },
        data: { updatedAt: new Date() },
      });

      return {
        message: {
          role: 'agent',
          content: "I'm not sure I understood that correctly. Could you rephrase?",
        },
        flagged: true,
      };
    }

    // Save user message
    await prisma.message.create({
      data: {
        conversationId: id,
        role: 'user',
        content: data.content,
      },
    });

    // Generate agent response (simplified - would call LLM in production)
    const response = generateSimpleResponse(conversation.agent, data.content);

    const agentMessage = await prisma.message.create({
      data: {
        conversationId: id,
        role: 'agent',
        content: response.content,
        metadata: response.metadata,
      },
    });

    await prisma.conversation.update({
      where: { id },
      data: {
        state: response.nextState || conversation.state,
        context: {
          ...(conversation.context as any || {}),
          ...response.contextUpdates,
        },
        updatedAt: new Date(),
      },
    });

    return {
      message: agentMessage,
      conversationState: response.nextState,
    };
  });
}

function getAgentGreeting(agent: 'jack' | 'jill') {
  if (agent === 'jack') {
    return {
      content: "Hello! I'm Jack, your AI career agent. I'd love to help you find your next opportunity. To get started, could you tell me a bit about your current role and what you're looking for next?",
      metadata: {
        intent: 'greeting',
        suggestedResponses: [
          "I'm a software engineer looking for senior roles",
          "I want to switch to product management",
          "I'm just exploring options",
        ],
      },
    };
  }

  return {
    content: "Hello! I'm Jill, your AI recruiting assistant. I can help you find the perfect candidates for your open roles. What position are you looking to fill today?",
    metadata: {
      intent: 'greeting',
    },
  };
}

function generateSimpleResponse(agent: string, userMessage: string) {
  const lower = userMessage.toLowerCase();

  if (agent === 'jack') {
    if (lower.includes('salary') || lower.includes('pay') || lower.includes('compensation')) {
      return {
        content: "I can help you benchmark your salary expectations. Based on your skills and experience, what range are you targeting? I can then compare it against current market data.",
        nextState: 'intake',
        metadata: { intent: 'salary_discussion' },
        contextUpdates: { topic: 'salary' },
      };
    }

    if (lower.includes('skill') || lower.includes('experience') || lower.includes('background')) {
      return {
        content: "Great! What technologies do you specialize in? And how many years of experience do you have in your field?",
        nextState: 'intake',
        metadata: { intent: 'skill_intake' },
        contextUpdates: { topic: 'skills' },
      };
    }

    return {
      content: "Thanks for sharing! To help you better, could you tell me about your preferred work arrangement - are you looking for remote, hybrid, or on-site roles?",
      nextState: 'intake',
      metadata: { intent: 'preference_intake' },
    };
  }

  // Jill responses
  if (lower.includes('engineer') || lower.includes('developer')) {
    return {
      content: "I see you're looking for engineering talent. What's the seniority level and tech stack? I can start matching candidates right away.",
      nextState: 'matching',
      metadata: { intent: 'job_intake' },
    };
  }

  return {
    content: "Got it. Could you share the job requirements and salary range so I can find the best matches from our network?",
    nextState: 'intake',
    metadata: { intent: 'job_intake' },
  };
}
