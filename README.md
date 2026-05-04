# Jack & Jill Hiring Platform - Complete Architecture Documentation

## What is Jack & Jill?

**Jack & Jill** (operated by Tinker Tailor Talent Ltd.) is an AI-native hiring platform founded in 2024, headquartered in London with a San Francisco office. It has raised **$20M in Seed funding** (led by Creendum) and operates a network of ~180,000-200,000 professionals serving 1,000+ Seed-to-Series-C startups.

The platform uses **dual AI agents**:
- **Jack** - A free AI career agent for candidates
- **Jill** - An AI recruiter for employers

## Documentation Structure

This repository contains comprehensive documentation to replicate the Jack & Jill platform:

### 📋 [01 - Business Architecture](docs/01-business-architecture.md)
- Company overview, funding, team size
- Dual-agent system (Jack & Jill)
- Core value propositions and revenue model
- Key business metrics and market position

### 🏗️ [02 - Technical Architecture](docs/02-technical-architecture.md)
- Three-layer AI-native architecture (Conversational, Knowledge, Matching)
- Four core modules (Extraction, Matching, Negotiation, Escalation)
- Frontend stack (Next.js, React, analytics integrations)
- ATS integration architecture (Ashby, Greenhouse, Lever, Workday, SuccessFactors)
- Multi-channel support (Web, WhatsApp, Voice)

### 💾 [03 - Data Architecture](docs/03-data-architecture.md)
- Complete database schema (PostgreSQL)
- Candidate profile data model with evidence packets
- Job requisition structured schema
- Match record with negotiation state
- Vector search schema (pgvector)
- Deduplication strategy
- Compliance & audit logging

### 🔌 [04 - API Design](docs/04-api-design.md)
- REST API specification with request/response examples
- Authentication flows (JWT + OAuth)
- Candidate, Employer, ATS, and Conversation endpoints
- Voice API (WebRTC) with authentication requirements
- Webhook events and error handling
- Rate limiting rules
- Implementation example in Node.js/Fastify

### 🎨 [05 - Frontend Architecture](docs/05-frontend-architecture.md)
- Next.js 14 project structure
- Key components (Chat, VoiceCall, JobPipeline)
- Analytics integration (PostHog, HubSpot, Meta Pixel)
- Real-time WebSocket implementation
- Code examples for critical UI components

### 🔒 [06 - Security Hardening](docs/06-security-hardening.md)
- **5 critical vulnerabilities** discovered during red-team exercise
- SSRF protection implementation
- OTP bypass prevention
- Role-based access control (RBAC)
- Domain verification system
- Voice authentication hardening
- Prompt injection defenses
- Complete security checklist

### 🚀 [07 - DevOps & Deployment](docs/07-devops-deployment.md)
- Infrastructure stack (AWS, ECS, Aurora, ElastiCache)
- Local development setup with docker-compose
- CI/CD pipeline (GitHub Actions)
- Terraform infrastructure as code
- Monitoring & alerting (Datadog)
- Backup & disaster recovery runbooks

## Quick Start

```bash
# 1. Clone the documentation
cd jack-and-jill-hiring

# 2. Review architecture
open docs/01-business-architecture.md
open docs/02-technical-architecture.md

# 3. Set up local development
docker-compose up -d postgres redis opensearch kafka
pnpm install
pnpm db:migrate
pnpm dev

# 4. Deploy to AWS
terraform init
terraform plan
terraform apply
```

## Key Sources

- [Jack & Jill Official Website](https://www.jackandjill.ai/)
- [Meet Jack - AI Career Agent](https://www.jackandjill.ai/)
- [Meet Jill - AI Recruiter](https://jackandjill.ai/jill)
- [Agent-to-Agent Hiring Architecture](https://agentsdb.com/jack-jill-ai-agents-bot-to-bot-hiring-deals)
- [Security Red-Team Analysis](https://tiatra.com/jack-jill-went-up-the-hill-and-an-ai-tried-to-hack-them/)
- [Structuralist Critique](https://medium.com/@jugaadtiger/the-mirror-of-shallow-systems-a-structuralist-critique-of-jack-jill-ai-2f2deb09acab)

## License

This documentation is provided for educational and replication purposes. Jack & Jill is a trademark of Tinker Tailor Talent Ltd.
