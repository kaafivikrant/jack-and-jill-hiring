# Jack & Jill - API Design & Implementation

## 1. API Architecture

- **Style**: REST + JSON for external; tRPC for internal services
- **Auth**: JWT (15min) + Refresh tokens (Clerk-compatible)
- **Rate Limiting**: Tier-based (candidates generous, employers stricter)
- **Versioning**: URL path (`/v1/...`)
- **Documentation**: OpenAPI 3.0 at `/docs`

## 2. Authentication Endpoints

### POST /v1/auth/register
```json
// Request
{
  "email": "candidate@example.com",
  "password": "securePassword123",
  "role": "candidate",
  "name": "Jane Doe"
}

// Response 201
{
  "user": {
    "id": "uuid",
    "email": "candidate@example.com",
    "role": "candidate"
  },
  "tokens": {
    "access": "jwt_access_token",
    "refresh": "jwt_refresh_token"
  }
}
```

### POST /v1/auth/oauth/linkedin
```json
// Request
{
  "code": "linkedin_oauth_code",
  "redirectUri": "https://jackandjill.ai/auth/callback"
}

// Response 200
{
  "user": { ... },
  "tokens": { ... },
  "profileImported": true,
  "skillsExtracted": 12
}
```

## 3. Candidate Endpoints (Jack)

### GET /v1/candidates/me
```json
// Response 200
{
  "id": "uuid",
  "headline": "Senior Full Stack Engineer",
  "summary": "Passionate about building scalable systems...",
  "location": {
    "city": "San Francisco",
    "country": "US",
    "timezone": "America/Los_Angeles",
    "remotePreference": "hybrid"
  },
  "skills": [
    { "name": "React", "proficiency": 5, "yearsExperience": 6 },
    { "name": "Node.js", "proficiency": 4, "yearsExperience": 5 }
  ],
  "profileCompleteness": 85,
  "evidencePacket": {
    "commits": [...],
    "certifications": [...]
  }
}
```

### PUT /v1/candidates/me
```json
// Request
{
  "headline": "Staff Engineer",
  "summary": "Updated summary...",
  "salaryExpectation": {
    "currency": "USD",
    "min": 180000,
    "max": 220000,
    "period": "yearly"
  }
}
```

### POST /v1/candidates/me/resume
```json
// Multipart form-data: file=resume.pdf

// Response 202 (async processing)
{
  "uploadId": "uuid",
  "status": "processing",
  "estimatedCompletion": "30s"
}

// Webhook callback when done
{
  "uploadId": "uuid",
  "status": "completed",
  "extractedData": {
    "skills": [...],
    "experience": [...],
    "education": [...]
  }
}
```

### GET /v1/candidates/me/matches
```json
// Query params: ?status=suggested&limit=20&offset=0

// Response 200
{
  "matches": [
    {
      "id": "match-uuid",
      "job": {
        "id": "job-uuid",
        "title": "Senior Full Stack Engineer",
        "company": "Acme Corp",
        "salary": { "min": 190000, "max": 240000, "currency": "USD" },
        "location": { "type": "hybrid", "city": "San Francisco" }
      },
      "overallScore": 92,
      "matchAnalysis": {
        "skillMatch": 95,
        "experienceMatch": 90,
        "salaryAlignment": 88,
        "reasons": [
          { "type": "strong_fit", "field": "React", "description": "Expert-level match" },
          { "type": "strong_fit", "field": "Node.js", "description": "5+ years experience" }
        ]
      },
      "status": "suggested",
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ],
  "total": 47,
  "hasMore": true
}
```

## 4. Employer Endpoints (Jill)

### POST /v1/jobs
```json
// Request
{
  "title": "Senior Full Stack Engineer",
  "description": "We're looking for...",
  "department": "Engineering",
  "level": "senior",
  "requirements": {
    "skills": [
      { "name": "React", "required": true, "minimumProficiency": 4, "yearsExperience": 4 },
      { "name": "Node.js", "required": true, "minimumProficiency": 3, "yearsExperience": 3 }
    ],
    "experienceYears": { "min": 5 }
  },
  "compensation": {
    "salary": { "currency": "USD", "min": 180000, "max": 240000, "period": "yearly" },
    "equity": { "available": true, "details": "0.1% - 0.5%" }
  },
  "location": {
    "type": "hybrid",
    "cities": ["San Francisco"],
    "countries": ["US"]
  },
  "negotiable": [
    { "dimension": "salary", "min": 160000, "max": 260000, "hardConstraint": false },
    { "dimension": "remote_days", "min": 2, "max": 5, "hardConstraint": false }
  ]
}

// Response 201
{
  "id": "job-uuid",
  "status": "draft",
  "atsId": null,
  "estimatedMatches": 1250,
  "createdAt": "2024-01-15T10:00:00Z"
}
```

### GET /v1/jobs/:id/matches
```json
// Query params: ?minScore=70&status=suggested&limit=20

// Response 200
{
  "matches": [
    {
      "id": "match-uuid",
      "candidate": {
        "id": "candidate-uuid",
        "headline": "Senior Full Stack Engineer",
        // Note: No name/identifiable info until screening complete
        "skills": ["React", "Node.js", "TypeScript"],
        "yearsExperience": 6,
        "evidencePacket": {
          "commits": [...],
          "certifications": [...]
        }
      },
      "overallScore": 92,
      "matchAnalysis": { ... },
      "negotiationState": null,
      "status": "suggested"
    }
  ],
  "total": 47,
  "aggregations": {
    "scoreDistribution": { "90-100": 5, "80-89": 15, "70-79": 27 },
    "topSkills": ["React", "Node.js", "TypeScript"],
    "averageYearsExperience": 5.8
  }
}
```

### PUT /v1/matches/:id/status
```json
// Request - employer initiates contact
{
  "status": "contacted",
  "note": "Strong React background, want to interview"
}

// Request - reject with reason
{
  "status": "rejected",
  "reasonCode": "skill_mismatch",
  "reason": "Not enough backend experience"
}
```

## 5. ATS Integration Endpoints

### POST /v1/ats/integrations
```json
// Request
{
  "provider": "ashby",
  "apiKey": "ashby_api_key",
  "webhookUrl": "https://jackandjill.ai/webhooks/ats/ashby"
}

// Response 201
{
  "id": "integration-uuid",
  "provider": "ashby",
  "status": "active",
  "lastSyncAt": null,
  "syncedJobs": 0
}
```

### GET /v1/ats/integrations/:id/sync
```json
// Trigger manual sync
// Response 202
{
  "syncId": "sync-uuid",
  "status": "in_progress",
  "estimatedCompletion": "2m"
}
```

## 6. Conversation Endpoints (Agent API)

### POST /v1/conversations
```json
// Request
{
  "agent": "jack",
  "channel": "web",
  "initialMessage": "Hi, I'm looking for a new role"
}

// Response 201
{
  "id": "conversation-uuid",
  "agent": "jack",
  "state": "greeting",
  "reply": {
    "content": "Hello! I'm Jack, your AI career agent. I'd love to help you find your next opportunity. To get started, could you tell me a bit about your current role and what you're looking for next?",
    "suggestedResponses": [
      "I'm a software engineer looking for senior roles",
      "I want to switch to product management",
      "I'm just exploring options"
    ]
  }
}
```

### POST /v1/conversations/:id/messages
```json
// Request
{
  "content": "I'm a software engineer looking for senior roles"
}

// Response 200
{
  "message": {
    "id": "msg-uuid",
    "role": "agent",
    "content": "Great! What technologies do you specialize in? And are you open to remote, hybrid, or on-site roles?",
    "metadata": {
      "intent": "skill_intake",
      "entities": { "role_level": "senior" },
      "confidence": 0.94
    }
  },
  "conversationState": "intake"
}
```

## 7. Voice API (WebRTC)

### POST /v1/conversations/:id/voice/connect
```json
// Request
{
  "sdpOffer": "webrtc_sdp_offer"
}

// Response 200
{
  "sdpAnswer": "webrtc_sdp_answer",
  "iceServers": [
    { "urls": "stun:stun.jackandjill.ai:3478" }
  ],
  "sessionId": "voice-session-uuid"
}

// CRITICAL: Must validate JWT session before this endpoint!
// Pre-red-team vulnerability: no auth check
```

## 8. Webhooks

### Employer Webhooks
```json
// POST https://employer.com/webhooks/jackandjill
{
  "event": "match.suggested",
  "timestamp": "2024-01-15T10:00:00Z",
  "data": {
    "matchId": "match-uuid",
    "jobId": "job-uuid",
    "candidateSummary": {
      "headline": "Senior Full Stack Engineer",
      "skills": ["React", "Node.js"],
      "overallScore": 92
    }
  }
}
```

### Supported Events
- `match.suggested`
- `match.contact_initiated`
- `match.screening_scheduled`
- `match.interview_scheduled`
- `match.offer_extended`
- `match.hired`
- `match.rejected`
- `job.published`
- `job.closed`

## 9. Error Handling

```json
// Standard error format
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      { "field": "salary.min", "message": "Must be positive integer" }
    ],
    "requestId": "req-uuid",
    "timestamp": "2024-01-15T10:00:00Z"
  }
}
```

### Error Codes
| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Input validation failed |
| `UNAUTHORIZED` | 401 | Missing or invalid token |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `RATE_LIMITED` | 429 | Too many requests |
| `CONFLICT` | 409 | Duplicate or conflicting state |
| `INTERNAL_ERROR` | 500 | Server error |

## 10. Rate Limits

| Role | Endpoint Type | Limit |
|------|--------------|-------|
| Candidate | All | 100 req/min |
| Employer (Free) | Job posting | 3/day |
| Employer (Basic) | Job posting | 10/day |
| Employer (Pro) | Job posting | 50/day |
| Employer (Enterprise) | Job posting | Unlimited |
| All | Conversation | 50 messages/min |
| All | Resume upload | 5/hour |

## 11. Implementation Example (Node.js/Fastify)

```typescript
// src/routes/candidates.ts
import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const updateProfileSchema = z.object({
  headline: z.string().max(255).optional(),
  summary: z.string().max(2000).optional(),
  salaryExpectation: z.object({
    currency: z.string().length(3),
    min: z.number().positive(),
    max: z.number().positive(),
    period: z.enum(['hourly', 'yearly'])
  }).optional()
});

export async function candidateRoutes(app: FastifyInstance) {
  // Require authentication
  app.addHook('onRequest', app.authenticate);

  // GET /v1/candidates/me
  app.get('/me', async (request, reply) => {
    const userId = request.user.id;
    const candidate = await app.db.candidates.findByUserId(userId);

    if (!candidate) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Candidate profile not found' }
      });
    }

    return candidate;
  });

  // PUT /v1/candidates/me
  app.put('/me', {
    schema: {
      body: updateProfileSchema
    }
  }, async (request, reply) => {
    const userId = request.user.id;
    const data = request.body;

    // Update profile
    const updated = await app.db.candidates.update(userId, data);

    // Recalculate profile completeness
    const completeness = calculateCompleteness(updated);
    await app.db.candidates.update(userId, { profileCompleteness: completeness });

    // If salary changed, re-run matching
    if (data.salaryExpectation) {
      await app.queue.publish('candidate.updated', {
        candidateId: updated.id,
        changedFields: ['salaryExpectation']
      });
    }

    return updated;
  });
}
```
