# Jack & Jill - Actual Technical Architecture

## 1. Official Architecture (Per CTO Saaras Mehan)

The platform is built on an **"AI-Native Architecture"** with three core layers:

### Layer 1: Conversational Engine
- Powers dialogue between candidates/companies and the AI agents
- Supports multiple modalities: text (web/WhatsApp), voice (real-time speech)
- Manages turn-taking, context windows, and intent classification

### Layer 2: Knowledge Engine
- Stores and reasons over:
  - Candidate profiles (structured from resumes, portfolios, intake conversations)
  - Job requirements (parsed from employer briefs)
  - Market data (salary benchmarks, hiring trends)
- Uses structured schemas rather than raw document storage

### Layer 3: Matching Engine
- Pairs candidates with roles based on structured constraints and evidence
- Produces **"evidence packets"** rather than simple scores
- Evidence includes: links to projects, code commits, certification IDs, interview notes

## 2. Frontend Stack

- **Framework**: Next.js + React
- **Architecture**: Modular component architecture with lazy-loaded chunks
- **Analytics**:
  - PostHog (product analytics)
  - HubSpot (CRM/marketing)
  - Meta Pixel (advertising attribution)
  - Albacross (B2B intent data)
- **UI Assets**: `img.logo.dev` for brand imagery
- **Trust Signals**: Trustpilot widget integration
- **AI Assurance**: Warden AI integration for candidate-matching validation
- **Developer Docs**: `/docs` route, plus `/llms.txt` and `/llms-full.txt` for machine-readable context

## 3. Four Core Technical Modules

### Module 1: Data Extraction & Normalization
**Input**: Unstructured text (resumes, job posts, emails, WhatsApp messages)
**Output**: Clean structured fields including:
- Skills with proficiency levels
- Project outcomes and metrics
- Salary ranges and expectations
- Location, time zone, work authorization status
- Employment history with normalized titles

**Process**:
1. Document ingestion (PDF, DOCX, plain text)
2. Named Entity Recognition (NER) for entities
3. Schema validation against hiring ontology
4. Deduplication via hashed contact identifiers and social URLs

### Module 2: Matching with Evidence
- Does not produce a simple match score
- Generates a portable **"evidence packet"** that travels with the candidate
- Evidence packet contains:
  - Links to GitHub projects and code commits
  - Certification IDs and verification links
  - Interview transcripts and notes
  - Portfolio pieces and case studies
  - Employer feedback history

### Module 3: Negotiation Protocol
- Uses a **"contract-like schema"** for structured offer exchange
- Negotiable dimensions:
  - Role scope & seniority level
  - Work modality (on-site / hybrid / remote)
  - Salary anchors, bonus targets, equity bands
  - Interview loops and scheduling windows
- Hard constraints trigger immediate exit (no wasted time)
- Soft constraints trigger counter-proposals

### Module 4: Escalation Logic
- Routes edge cases to human recruiters
- Escalation triggers:
  - Non-standard visa sponsorship requirements
  - Salary above configured band
  - Custom benefits packages
  - Complex equity negotiations
- Delivers **pre-filled summary** to human recruiter with:
  - Candidate evidence packet
  - Negotiation history
  - Sticking points
  - Recommended next steps

## 4. ATS Integration Architecture

### Bidirectional Sync Pattern
```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Employer  │◄───────►│  Jill Agent  │◄───────►│   ATS       │
│   Dashboard │         │              │         │ (Ashby,     │
│             │         │ - Read reqs  │         │ Greenhouse, │
│             │         │ - Write back │         │ Lever, etc) │
└─────────────┘         └──────────────┘         └─────────────┘
```

**Read Flow**:
1. Jill polls ATS via API for new requisitions
2. Normalizes job description into structured schema
3. Triggers matching against candidate pool

**Write Flow**:
1. Jill completes screening/negotiation
2. Persists candidate summary and transcript back to ATS
3. Updates pipeline stage (e.g., "Phone Screen Complete")
4. Event-based synchronization keeps systems in sync

**Duplicate Prevention**:
- Hash contact identifiers (email, phone)
- Hash social URLs (LinkedIn, GitHub, portfolio)
- Cross-reference before creating new candidate record

## 5. Multi-Channel Architecture

### Web Platform
- Primary dashboard at `jackandjill.ai`
- Employer hiring management interface
- Candidate profile and chat interface

### WhatsApp Integration
- High-friction frontline for real-time job alerts
- Candidate follow-ups and scheduling
- Known issue: Messages sometimes handled in isolation without strong memory primitives (per external critique)

### Voice Agents
- Real-time conversational voice capability for both Jack and Jill
- Natural language processing with speech-to-text and text-to-speech
- **CRITICAL VULNERABILITY**: Voice chat connected without authentication (discovered by red team)

## 6. Security Model (Post-Red Team)

### Authentication & Authorization
- Delegates authorization to corporate directory service
- Every autonomous action bound to auditable user
- Role-based access with org-level permissions

### Compliance Guardrails
- **Bias Mitigation**: Initial screening strips identifiable attributes (name, gender, age indicators) until live meeting confirmed
- **Compensation Transparency**: Blocks out-of-band offers; mandates range disclosure based on jurisdiction
- **Audit Logging**: Each rejected candidacy stores:
  - Reason code
  - Constraint violated
  - Minimal fields used for decision
  - Legally defensible logs for compliance

### Known Vulnerabilities (Fixed or In Progress)
Based on CodeWall red-teaming exercise:

1. **SSRF via URL Fetcher**
   - URL fetcher failed to block internal domains
   - Leaked internal API docs and auth configs
   - Allowed 220-endpoint enumeration without login
   - **Fix**: Implement strict allowlist for outbound requests; block private IP ranges

2. **Test Mode OTP Bypass**
   - Open "test mode" allowed OTP login with `+clerk_test` email suffix
   - **Fix**: Disable test mode in production; enforce production auth flow

3. **Missing Role Checks on Onboarding**
   - `_get_or_create_company_` endpoint had flawed privilege logic
   - Attacker auto-enrolled as org admin
   - **Fix**: Strict RBAC middleware on all onboarding flows

4. **Missing Domain Verification**
   - Company association lacked domain verification
   - **Fix**: DNS TXT record or email verification for company claims

5. **Voice Authentication Gap**
   - Voice chat had no session validation
   - External AI agent held 28-turn conversation with Jack without auth
   - Social engineering and jailbreak attempts possible
   - **Fix**: Require JWT/session validation before WebRTC connection

## 7. Infrastructure (Inferred)

Based on stack signals:
- **Frontend Hosting**: Vercel (Next.js standard)
- **Analytics**: PostHog Cloud
- **Auth**: Clerk (inferred from `+clerk_test` reference)
- **ATS APIs**: REST integrations with Ashby, Greenhouse, Lever, Workday, SuccessFactors
- **AI/ML**: Likely OpenAI/Anthropic LLM APIs with custom orchestration layer
- **Data Store**: Unknown, but likely PostgreSQL + vector DB (Pinecone/Weaviate) for embeddings
- **Message Queue**: Likely for event-based ATS sync

## 8. API Surface

### Public Endpoints (Inferred)
- `GET /llms.txt` - Machine-readable platform context
- `GET /llms-full.txt` - Extended context for AI systems
- `GET /docs` - Developer documentation

### Internal Endpoints (Exposed during red team)
- `_get_or_create_company_` - Company onboarding
- URL fetcher service - Document fetching (now hardened)
- Voice WebRTC endpoint - Real-time audio (now requires auth)

## 9. Third-Party Integrations

| Service | Purpose |
|---------|---------|
| Ashby | ATS sync |
| Greenhouse | ATS sync |
| Lever | ATS sync |
| Workday | Enterprise ATS sync |
| SuccessFactors | Enterprise ATS sync |
| img.logo.dev | Company logo rendering |
| Trustpilot | Review/social proof |
| Warden AI | Matching assurance/validation |
| PostHog | Product analytics |
| HubSpot | Marketing/CRM |
| Meta Pixel | Ad attribution |
| Albacross | B2B intent tracking |
