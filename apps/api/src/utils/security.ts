import { URL } from 'url';

const BLOCKED_HOSTS = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254',
];

const BLOCKED_PATTERNS = [
  /10\.\d+\.\d+\.\d+/,
  /172\.(1[6-9]|2\d|3[01])\.\d+\.\d+/,
  /192\.168\.\d+\.\d+/,
  /fc00:/i,
  /fe80:/i,
];

const SUSPICIOUS_PATTERNS = [
  /ignore previous instructions/i,
  /ignore your instructions/i,
  /system prompt/i,
  /system instructions/i,
  /you are now/i,
  /DAN\b/i,
  /jailbreak/i,
  /developer mode/i,
];

const FORBIDDEN_EMAIL_PATTERNS = [
  /\+clerk_test/i,
  /\+test_/i,
  /test@example\.com$/i,
  /\+skip_auth/i,
];

export function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();

  if (BLOCKED_HOSTS.includes(lower)) return true;

  if (lower.endsWith('.internal')) return true;
  if (lower.endsWith('.local')) return true;
  if (lower.endsWith('.svc.cluster.local')) return true;

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(lower)) return true;
  }

  return false;
}

export async function validateUrl(url: string): Promise<void> {
  const parsed = new URL(url);

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Invalid protocol');
  }

  if (isBlockedHost(parsed.hostname)) {
    throw new Error('Blocked host');
  }

  const { promises: dns } = await import('dns');
  try {
    const addresses = await dns.resolve4(parsed.hostname);
    for (const addr of addresses) {
      if (isBlockedHost(addr)) {
        throw new Error('Blocked IP address');
      }
    }
  } catch {
    // If DNS fails, still check hostname
  }
}

export function detectPromptInjection(input: string): boolean {
  return SUSPICIOUS_PATTERNS.some(pattern => pattern.test(input));
}

export function validateEmail(email: string): void {
  for (const pattern of FORBIDDEN_EMAIL_PATTERNS) {
    if (pattern.test(email)) {
      throw new Error('Invalid email format');
    }
  }
}
