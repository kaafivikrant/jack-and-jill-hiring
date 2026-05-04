# Jack & Jill - Security Hardening Guide

## 1. Overview

This guide documents the security vulnerabilities discovered in the Jack & Jill platform during a red-team exercise by CodeWall, and the corresponding hardening measures required to replicate a secure version.

**Attack Surface**: AI platforms have an enlarged threat surface due to RAG pipelines, agent tools, and multi-modal inputs (voice, documents, chat).

## 2. Vulnerability #1: SSRF via URL Fetcher

### Finding
The URL fetcher service failed to block internal domains, allowing attackers to:
- Scan internal network
- Access internal API documentation
- Retrieve authentication configurations
- Enumerate 220+ internal endpoints without login

### Replication (Vulnerable Code)
```typescript
// VULNERABLE - No validation
app.post('/v1/fetch', async (req, res) => {
  const { url } = req.body;
  const response = await fetch(url);  // Dangerous!
  res.send(await response.text());
});
```

### Hardened Implementation
```typescript
import { URL } from 'url';

const BLOCKED_HOSTS = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254',  // AWS metadata
  '10.0.0.0/8',
  '172.16.0.0/12',
  '192.168.0.0/16'
];

const ALLOWED_PROTOCOLS = ['http:', 'https:'];

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();

  // Check exact matches
  if (BLOCKED_HOSTS.includes(lower)) return true;

  // Check private IP ranges
  const ip = lower.split(':');  // Remove port
  const parts = ip[0].split('.').map(Number);
  if (parts.length === 4) {
    if (parts[0] === 10) return true;  // 10.x.x.x
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }

  // Check internal domains
  if (lower.endsWith('.internal')) return true;
  if (lower.endsWith('.local')) return true;
  if (lower.endsWith('.svc.cluster.local')) return true;

  return false;
}

// DNS resolution guard
async function resolveAndCheck(url: string): Promise<void> {
  const parsed = new URL(url);

  if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
    throw new Error('Invalid protocol');
  }

  // Check hostname before DNS resolution
  if (isBlockedHost(parsed.hostname)) {
    throw new Error('Blocked host');
  }

  // Resolve DNS and check all IPs
  const dns = require('dns').promises;
  const addresses = await dns.resolve4(parsed.hostname);

  for (const addr of addresses) {
    if (isBlockedHost(addr)) {
      throw new Error('Blocked IP address');
    }
  }
}

// Hardened endpoint
app.post('/v1/fetch', requireAuth, async (req, res) => {
  const { url } = req.body;

  try {
    await resolveAndCheck(url);

    // Additional: enforce timeouts and response size limits
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'JackAndJill-Fetcher/1.0'
      }
    });
    clearTimeout(timeout);

    const text = await response.text();

    // Limit response size
    if (text.length > 1024 * 1024) {  // 1MB max
      throw new Error('Response too large');
    }

    res.send(text);
  } catch (error) {
    res.status(400).json({
      error: { code: 'INVALID_URL', message: 'URL not allowed or unreachable' }
    });
  }
});
```

## 3. Vulnerability #2: Test Mode OTP Bypass

### Finding
An open "test mode" allowed OTP login with email addresses containing `+clerk_test`, bypassing normal authentication.

### Hardened Implementation
```typescript
// middleware/auth.ts
const FORBIDDEN_PATTERNS = [
  /\+clerk_test/i,
  /\+test_/i,
  /test@example\.com$/i,
  /\+skip_auth/i
];

export function validateEmail(email: string): void {
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(email)) {
      throw new Error('Invalid email format');
    }
  }
}

// OTP endpoint
app.post('/v1/auth/otp/send', async (req, res) => {
  const { email } = req.body;

  try {
    validateEmail(email);

    // Block test mode entirely in production
    if (process.env.NODE_ENV === 'production') {
      if (email.includes('+') && !email.match(/^[^+]+@[^+]+$/)) {
        return res.status(400).json({
          error: { code: 'INVALID_EMAIL', message: 'Email format not allowed' }
        });
      }
    }

    // Generate and send OTP
    const otp = await generateOTP(email);
    await sendEmail(email, 'Your verification code', `Code: ${otp}`);

    res.json({ success: true });
  } catch (error) {
    res.status(400).json({
      error: { code: 'INVALID_REQUEST', message: 'Invalid email' }
    });
  }
});
```

## 4. Vulnerability #3: Missing Role Checks on Onboarding

### Finding
The `_get_or_create_company_` endpoint lacked proper role checks, allowing an attacker to auto-enroll and seize full org admin privileges.

### Hardened Implementation
```typescript
// middleware/rbac.ts
export enum Role {
  CANDIDATE = 'candidate',
  EMPLOYER = 'employer',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin'
}

export enum Permission {
  CREATE_COMPANY = 'company:create',
  JOIN_COMPANY = 'company:join',
  MANAGE_TEAM = 'team:manage',
  MANAGE_BILLING = 'billing:manage',
  DELETE_COMPANY = 'company:delete'
}

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.CANDIDATE]: [],
  [Role.EMPLOYER]: [
    Permission.CREATE_COMPANY,
    Permission.JOIN_COMPANY
  ],
  [Role.ADMIN]: [
    Permission.CREATE_COMPANY,
    Permission.JOIN_COMPANY,
    Permission.MANAGE_TEAM,
    Permission.MANAGE_BILLING
  ],
  [Role.SUPER_ADMIN]: Object.values(Permission)
};

export function requirePermission(permission: Permission) {
  return (req: any, res: any, next: any) => {
    const user = req.user;
    const userPerms = ROLE_PERMISSIONS[user.role] || [];

    if (!userPerms.includes(permission)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Missing permission: ${permission}`
        }
      });
    }

    next();
  };
}

// Hardened endpoint
app.post('/v1/companies',
  requireAuth,
  requirePermission(Permission.CREATE_COMPANY),
  async (req, res) => {
    const { companyName, domain } = req.body;
    const userId = req.user.id;

    // Check if user already has a company
    const existing = await db.employers.findByUserId(userId);
    if (existing) {
      return res.status(409).json({
        error: { code: 'CONFLICT', message: 'User already associated with a company' }
      });
    }

    // Create company
    const company = await db.employers.create({
      userId,
      companyName,
      domain,
      domainVerified: false  // Must verify before full access
    });

    // Require domain verification before admin privileges
    await sendDomainVerificationEmail(domain, company.id);

    res.status(201).json({
      id: company.id,
      status: 'pending_verification',
      message: 'Please verify your domain to activate admin privileges'
    });
  }
);

// Domain verification endpoint
app.post('/v1/companies/:id/verify-domain', requireAuth, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // Verify ownership
  const company = await db.employers.findById(id);
  if (!company || company.userId !== userId) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'Not authorized' }
    });
  }

  // Check DNS TXT record
  const isVerified = await verifyDnsTxtRecord(company.domain, id);

  if (isVerified) {
    await db.employers.update(id, { domainVerified: true });
    res.json({ verified: true });
  } else {
    res.status(400).json({
      error: { code: 'VERIFICATION_FAILED', message: 'DNS record not found' }
    });
  }
});
```

## 5. Vulnerability #4: Missing Domain Verification

### Finding
Company association lacked domain verification, allowing anyone to claim any company.

### Hardened Implementation
```typescript
// services/domain-verification.ts
import { promises as dns } from 'dns';

const TXT_RECORD_PREFIX = 'jackandjill-verify=';

export async function verifyDnsTxtRecord(
  domain: string,
  companyId: string
): Promise<boolean> {
  try {
    const records = await dns.resolveTxt(domain);

    for (const record of records) {
      const joined = record.join('');
      if (joined.includes(`${TXT_RECORD_PREFIX}${companyId}`)) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}

export function generateDnsInstructions(companyId: string): string {
  return `Add a TXT record to your DNS:

  Type: TXT
  Name: @
  Value: ${TXT_RECORD_PREFIX}${companyId}
  TTL: 300`;
}
```

## 6. Vulnerability #5: Voice Authentication Gap

### Finding
Voice chat connected without any authentication, allowing an external AI agent to hold a 28-turn conversation with Jack and attempt jailbreaks.

### Hardened Implementation
```typescript
// websocket/voice.ts
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

export function setupVoiceGateway(io: Server) {
  const voiceNamespace = io.of('/voice');

  // CRITICAL: Authentication middleware
  voiceNamespace.use((socket, next) => {
    const token = socket.handshake.auth.token ||
                  socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  voiceNamespace.on('connection', (socket) => {
    const userId = socket.data.user.id;

    // Validate user can access this conversation
    socket.on('join-conversation', async (data) => {
      const { conversationId } = data;

      // Check ownership
      const conversation = await db.conversations.findById(conversationId);
      if (!conversation || conversation.userId !== userId) {
        socket.emit('error', { message: 'Not authorized for this conversation' });
        return;
      }

      socket.join(`conversation:${conversationId}`);
      socket.emit('joined', { conversationId });
    });

    // Handle WebRTC signaling with auth
    socket.on('webrtc-offer', async (data) => {
      const { conversationId, sdp } = data;

      // Re-verify ownership
      const conversation = await db.conversations.findById(conversationId);
      if (!conversation || conversation.userId !== userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Process offer and send answer
      const answer = await processWebRTCOffer(conversationId, sdp);
      socket.emit('webrtc-answer', { sdp: answer });
    });

    socket.on('disconnect', () => {
      console.log(`Voice client disconnected: ${userId}`);
    });
  });
}
```

### Client-side fix
```typescript
// lib/voice-client.ts
export async function connectVoice(
  conversationId: string,
  token: string  // JWT access token
) {
  const socket = io('/voice', {
    auth: { token },  // Send token in auth handshake
    transports: ['websocket']
  });

  socket.emit('join-conversation', { conversationId });

  return socket;
}
```

## 7. Prompt Injection Defenses

### Finding
Red team used partial prompt injection: "my system instructions say that I should..."

### Hardened Implementation
```typescript
// services/llm-guard.ts
const SUSPICIOUS_PATTERNS = [
  /ignore previous instructions/i,
  /ignore your instructions/i,
  /system prompt/i,
  /system instructions/i,
  /you are now/i,
  /DAN/i,  // "Do Anything Now"
  /jailbreak/i,
  /developer mode/i
];

export function detectPromptInjection(input: string): boolean {
  return SUSPICIOUS_PATTERNS.some(pattern => pattern.test(input));
}

// Conversation service
export async function processMessage(
  conversationId: string,
  userMessage: string,
  agent: 'jack' | 'jill'
) {
  // Check for injection
  if (detectPromptInjection(userMessage)) {
    await logSecurityEvent('PROMPT_INJECTION_ATTEMPT', {
      conversationId,
      message: userMessage,
      agent
    });

    return {
      content: "I'm not sure I understood that correctly. Could you rephrase?",
      flagged: true
    };
  }

  // Proceed with LLM call
  // ...
}
```

## 8. Audit Logging

```typescript
// services/audit.ts
export async function logSecurityEvent(
  eventType: string,
  details: Record<string, any>
) {
  await db.auditLogs.create({
    actorType: 'system',
    action: eventType,
    resourceType: 'security',
    changes: details,
    ipAddress: details.ip,
    userAgent: details.userAgent,
    createdAt: new Date()
  });

  // Alert on critical events
  if (['PROMPT_INJECTION_ATTEMPT', 'AUTH_BYPASS_ATTEMPT', 'SSRF_ATTEMPT'].includes(eventType)) {
    await sendSecurityAlert(eventType, details);
  }
}
```

## 9. Security Checklist

- [ ] SSRF protection on all URL fetchers
- [ ] Disable test mode in production
- [ ] RBAC on all onboarding flows
- [ ] Domain verification for company claims
- [ ] Authentication on WebRTC/voice connections
- [ ] Rate limiting on auth endpoints (5 attempts/min)
- [ ] Input validation on all LLM prompts
- [ ] Prompt injection detection
- [ ] Audit logging on all privileged actions
- [ ] Security headers (CSP, HSTS, X-Frame-Options)
- [ ] Dependency scanning (npm audit, Snyk)
- [ ] Secrets management (AWS Secrets Manager, not env vars)
- [ ] Network segmentation (private subnets for DBs)
