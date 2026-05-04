# Jack & Jill - Data Architecture & Schema

## 1. Data Model Overview

The platform uses a **structured schema-first approach** where unstructured inputs (resumes, job posts) are normalized into typed fields before storage.

## 2. Core Entities

### Candidate Profile (Jack's Output)
```typescript
interface CandidateProfile {
  id: string;                    // UUID v4
  userId: string;                  // Link to auth system

  // Contact (hashed for dedup)
  email: string;                   // Primary email (hashed for dedup key)
  phone?: string;                  // Optional (hashed)
  socialUrls: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
    twitter?: string;
  };

  // Structured from resume/intake
  name?: string;                   // Stripped during initial screening
  headline?: string;
  summary?: string;
  location: {
    city?: string;
    country?: string;
    timezone?: string;
    remotePreference: 'remote' | 'hybrid' | 'onsite' | 'flexible';
  };
  workAuthorization: {
    status: 'citizen' | 'permanent_resident' | 'work_visa' | 'sponsorship_required';
    countries: string[];           // Valid work countries
  };

  // Skills with proficiency
  skills: Array<{
    name: string;                   // Normalized skill name
    category: string;              // e.g., "frontend", "backend", "devops"
    proficiency: 1 | 2 | 3 | 4 | 5; // 1=beginner, 5=expert
    yearsExperience?: number;
    lastUsed?: Date;
  }>;

  // Employment history
  experience: Array<{
    company: string;
    title: string;
    startDate: Date;
    endDate?: Date;
    current: boolean;
    description?: string;
    outcomes?: string[];           // Measurable results
  }>;

  // Evidence packet (auto-generated)
  evidence: EvidencePacket;

  // Preferences
  salaryExpectation?: {
    currency: string;
    min: number;
    max: number;
    period: 'hourly' | 'yearly';
  };
  equityPreference?: 'required' | 'preferred' | 'indifferent';

  // System fields
  profileCompleteness: number;      // 0-100 score
  createdAt: Date;
  updatedAt: Date;
  lastActiveAt: Date;
}

interface EvidencePacket {
  commits?: Array<{
    url: string;
    repo: string;
    description: string;
    language: string;
  }>;
  certifications?: Array<{
    name: string;
    issuer: string;
    id: string;                    // Verifiable ID
    url?: string;
    dateObtained: Date;
  }>;
  projects?: Array<{
    name: string;
    url?: string;
    description: string;
    technologies: string[];
  }>;
  interviewNotes?: Array<{
    date: Date;
    type: 'mock' | 'screening' | 'technical';
    score?: number;
    notes: string;
  }>;
  portfolioPieces?: Array<{
    title: string;
    url: string;
    description: string;
  }>;
  endorsements?: Array<{
    from: string;                  // Anonymized reference
    relationship: string;
    text: string;
  }>;
}
```

### Job Requisition (Jill's Input)
```typescript
interface JobRequisition {
  id: string;
  employerId: string;
  atsId?: string;                  // External ID from ATS (Ashby, Greenhouse, etc.)

  // Basic info
  title: string;
  description: string;             // Raw JD
  department?: string;
  level: 'intern' | 'junior' | 'mid' | 'senior' | 'staff' | 'principal' | 'executive';

  // Structured requirements (parsed by Jill)
  requirements: {
    skills: Array<{
      name: string;
      required: boolean;
      minimumProficiency?: 1 | 2 | 3 | 4 | 5;
      yearsExperience?: number;
    }>;
    experienceYears?: {
      min: number;
      max?: number;
    };
    education?: Array<{
      degree: string;
      field?: string;
      required: boolean;
    }>;
    languages?: Array<{
      language: string;
      proficiency: 'basic' | 'conversational' | 'fluent' | 'native';
    }>;
  };

  // Compensation
  compensation: {
    salary: {
      currency: string;
      min: number;
      max: number;
      period: 'hourly' | 'yearly';
    };
    equity?: {
      available: boolean;
      details?: string;
      minPercent?: number;
      maxPercent?: number;
    };
    bonus?: {
      available: boolean;
      target?: number;              // Percentage of base
    };
  };

  // Logistics
  location: {
    type: 'remote' | 'hybrid' | 'onsite';
    cities?: string[];
    countries?: string[];
    timezonePreference?: string;    // e.g., "UTC-8 to UTC-5"
  };

  // Negotiable dimensions
  negotiable: Array<{
    dimension: string;              // e.g., "salary", "remote_days", "start_date"
    min: any;
    max: any;
    hardConstraint: boolean;        // If true, no negotiation
  }>;

  // Pipeline
  pipeline: {
    stages: Array<{
      name: string;
      order: number;
      required: boolean;
    }>;
    currentStage?: string;
  };

  // State
  status: 'draft' | 'published' | 'paused' | 'closed' | 'filled';
  publishedAt?: Date;
  closedAt?: Date;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
}
```

### Match Record
```typescript
interface MatchRecord {
  id: string;
  candidateId: string;
  jobId: string;

  // Match result
  status: 'suggested' | 'contacted' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected' | 'withdrawn';

  // Evidence-based scoring
  evidencePacket: EvidencePacket;   // Snapshot at match time

  // Match analysis
  matchAnalysis: {
    overallScore: number;           // 0-100
    skillMatch: number;
    experienceMatch: number;
    salaryAlignment: number;
    locationCompatibility: number;
    cultureIndicators?: number;

    // Explainability
    reasons: Array<{
      type: 'strong_fit' | 'partial_fit' | 'missing_skill' | 'salary_mismatch';
      field: string;
      description: string;
    }>;
  };

  // Negotiation state
  negotiationState?: {
    currentRound: number;
    proposals: Array<{
      round: number;
      from: 'jack' | 'jill' | 'candidate' | 'employer';
      proposedTerms: Record<string, any>;
      accepted: boolean;
      rejected: boolean;
      counterTo?: number;
    }>;
    agreedTerms?: Record<string, any>;
    stuckPoints?: string[];
  };

  // Escalation
  escalatedTo?: string;            // Human recruiter user ID
  escalationReason?: string;
  escalationSummary?: string;

  // Compliance
  biasAudit: {
    identifiableAttributesStripped: boolean;
    fieldsUsed: string[];
    decisionReasonCode?: string;
    rejectedReason?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}
```

### Conversation Session
```typescript
interface ConversationSession {
  id: string;
  participantId: string;          // Candidate or employer user ID
  agent: 'jack' | 'jill';
  channel: 'web' | 'whatsapp' | 'voice';

  // Memory
  context: {
    currentTopic?: string;
    extractedEntities: Record<string, any>;
    pendingQuestions: string[];
    confirmedFacts: Record<string, any>;
  };

  // Messages
  messages: Array<{
    id: string;
    role: 'user' | 'agent' | 'system';
    content: string;
    timestamp: Date;
    metadata?: {
      intent?: string;
      entities?: Record<string, any>;
      confidence?: number;
    };
  }>;

  // State machine
  state: 'greeting' | 'intake' | 'screening' | 'matching' | 'negotiation' | 'scheduling' | 'closed';

  createdAt: Date;
  updatedAt: Date;
}
```

## 3. Database Schema (PostgreSQL)

```sql
-- Users (Auth handled by Clerk or similar)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    email_hash VARCHAR(64) UNIQUE NOT NULL,  -- For dedup
    role VARCHAR(50) NOT NULL CHECK (role IN ('candidate', 'employer', 'admin')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Candidates
CREATE TABLE candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    headline VARCHAR(255),
    summary TEXT,
    remote_preference VARCHAR(20),
    profile_completeness INT DEFAULT 0 CHECK (profile_completeness BETWEEN 0 AND 100),
    salary_min INT,
    salary_max INT,
    salary_currency VARCHAR(3),
    equity_preference VARCHAR(20),
    last_active_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Skills (Normalized taxonomy)
CREATE TABLE skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(50) NOT NULL,
    aliases TEXT[]  -- e.g., ["ReactJS", "React.js"]
);

-- Candidate Skills
CREATE TABLE candidate_skills (
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
    proficiency INT CHECK (proficiency BETWEEN 1 AND 5),
    years_experience INT,
    last_used DATE,
    PRIMARY KEY (candidate_id, skill_id)
);

-- Experience
CREATE TABLE experiences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    company VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    current BOOLEAN DEFAULT FALSE,
    description TEXT,
    outcomes TEXT[]
);

-- Employers / Companies
CREATE TABLE employers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    company_name VARCHAR(255) NOT NULL,
    domain VARCHAR(255),  -- Must be verified
    domain_verified BOOLEAN DEFAULT FALSE,
    logo_url TEXT,
    size VARCHAR(50),  -- "1-10", "11-50", etc.
    industry VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Job Requisitions
CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employers(id) ON DELETE CASCADE,
    ats_id VARCHAR(255),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    department VARCHAR(100),
    level VARCHAR(50),
    salary_min INT,
    salary_max INT,
    salary_currency VARCHAR(3),
    salary_period VARCHAR(20),
    equity_available BOOLEAN DEFAULT FALSE,
    location_type VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'paused', 'closed', 'filled')),
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Job Requirements
CREATE TABLE job_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    skill_id UUID REFERENCES skills(id),
    skill_name VARCHAR(100),  -- Denormalized for flexibility
    required BOOLEAN DEFAULT TRUE,
    min_proficiency INT,
    min_years INT
);

-- Matches
CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidates(id),
    job_id UUID REFERENCES jobs(id),
    status VARCHAR(50) DEFAULT 'suggested',
    overall_score INT CHECK (overall_score BETWEEN 0 AND 100),
    match_analysis JSONB NOT NULL DEFAULT '{}',
    negotiation_state JSONB,
    escalated_to UUID REFERENCES users(id),
    escalation_reason TEXT,
    bias_audit JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(candidate_id, job_id)
);

-- Conversations
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    agent VARCHAR(10) CHECK (agent IN ('jack', 'jill')),
    channel VARCHAR(20) NOT NULL,
    state VARCHAR(50) DEFAULT 'greeting',
    context JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Evidence Packets
CREATE TABLE evidence_packets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidates(id),
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ATS Integrations
CREATE TABLE ats_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employers(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,  -- 'ashby', 'greenhouse', 'lever', etc.
    access_token_encrypted TEXT,
    refresh_token_encrypted TEXT,
    webhook_secret VARCHAR(255),
    status VARCHAR(20) DEFAULT 'active',
    last_sync_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_candidates_user ON candidates(user_id);
CREATE INDEX idx_candidates_completeness ON candidates(profile_completeness DESC);
CREATE INDEX idx_jobs_employer ON jobs(employer_id);
CREATE INDEX idx_jobs_status ON jobs(status) WHERE status = 'published';
CREATE INDEX idx_matches_candidate ON matches(candidate_id);
CREATE INDEX idx_matches_job ON matches(job_id);
CREATE INDEX idx_matches_score ON matches(overall_score DESC);
CREATE INDEX idx_conversations_user ON conversations(user_id);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_ats_integrations_employer ON ats_integrations(employer_id);
```

## 4. Vector Search Schema (for Semantic Matching)

```sql
-- Candidate embeddings (for semantic search)
CREATE TABLE candidate_embeddings (
    candidate_id UUID PRIMARY KEY REFERENCES candidates(id),
    embedding VECTOR(1536),  -- OpenAI ada-002 or similar
    skills_embedding VECTOR(1536),
    experience_embedding VECTOR(1536),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Job embeddings
CREATE TABLE job_embeddings (
    job_id UUID PRIMARY KEY REFERENCES jobs(id),
    embedding VECTOR(1536),
    requirements_embedding VECTOR(1536),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create similarity search indexes
CREATE INDEX ON candidate_embeddings USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX ON job_embeddings USING ivfflat (embedding vector_cosine_ops);
```

## 5. Data Flow

### Resume Ingestion Flow
```
PDF/DOCX/LinkedIn → Textract/spaCy → Structured JSON → Validate → Save to PostgreSQL → Generate embeddings → Store in vector DB
```

### Job Matching Flow
```
New Job Published → Parse requirements → Generate embedding → Query vector DB for top 100 candidates → Apply structured filters → Calculate match score → Generate evidence packet → Rank → Present to Jill
```

### Negotiation Flow
```
Match accepted by both parties → Extract negotiable dimensions → Round 1: Jill proposes terms → Jack evaluates against candidate constraints → If conflict: counter-propose or escalate → Repeat max 3 rounds → If agreement: generate offer summary → If stuck: escalate to human
```

## 6. Deduplication Strategy
```sql
-- Contact identifier hash for deduplication
CREATE UNIQUE INDEX idx_users_email_hash ON users(email_hash);

-- Social URL hashes
CREATE TABLE candidate_social_hashes (
    candidate_id UUID REFERENCES candidates(id),
    platform VARCHAR(50),
    url_hash VARCHAR(64),
    PRIMARY KEY (platform, url_hash)
);
```

## 7. Compliance & Audit
```sql
-- Bias audit log
CREATE TABLE bias_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID REFERENCES matches(id),
    identifiable_attributes_stripped BOOLEAN,
    fields_used TEXT[],
    decision_reason_code VARCHAR(50),
    rejected_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- General audit log (all agent actions)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_type VARCHAR(20) NOT NULL,  -- 'jack', 'jill', 'user', 'system'
    actor_id VARCHAR(255),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    changes JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Partition audit_logs by month for scale
CREATE TABLE audit_logs_y2024m05 PARTITION OF audit_logs
    FOR VALUES FROM ('2024-05-01') TO ('2024-06-01');
```
