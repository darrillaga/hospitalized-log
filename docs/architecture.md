# Architecture

## Overview

Hospital Care Coordination App - A mobile-first web application for families to coordinate care for hospitalized loved ones. Built with Next.js 14, TypeScript, and modern web technologies.

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│  Next.js 14 (App Router) + TypeScript + Tailwind + shadcn  │
│  - Mobile-first responsive UI                                │
│  - Web Speech API for voice input                            │
│  - next-intl for Spanish i18n                                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    API Layer (Next.js)                       │
│  - REST API routes                                           │
│  - NextAuth.js authentication                                │
│  - Middleware (auth, whitelist, rate limiting)               │
└─────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┼─────────────┐
                ▼             ▼             ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │  PostgreSQL  │  │  OpenAI API  │  │  WhatsApp    │
    │  + pgvector  │  │  (GPT-4)     │  │  Cloud API   │
    │  (Prisma)    │  │              │  │  (Meta)      │
    └──────────────┘  └──────────────┘  └──────────────┘
```

## Tech Stack

### Frontend

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui components
- **i18n**: next-intl (Spanish default)
- **Voice Input**: Web Speech API
- **State**: React Server Components + Server Actions

### Backend

- **API**: Next.js API Routes
- **Auth**: NextAuth.js with Google OIDC
- **ORM**: Prisma
- **Database**: PostgreSQL with pgvector extension
- **AI**: OpenAI GPT-4 with RAG (Retrieval-Augmented Generation)
- **Integrations**: Meta WhatsApp Cloud API

### DevOps

- **Testing**: Vitest (unit) + @vercel/agent-browser (E2E)
- **CI/CD**: GitHub Actions
- **Deployment**: Vercel
- **Monitoring**: Vercel Analytics
- **Code Quality**: ESLint, Prettier, TypeScript strict

## Data Models

### Core Entities

#### User

```typescript
{
  id: string
  email: string
  name: string
  image?: string
  role: 'MEMBER' // all members equal
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### WhitelistEntry

```typescript
{
  id: string
  email: string
  approved: boolean
  approvedBy?: string
  approvedAt?: DateTime
  createdAt: DateTime
}
```

#### Patient

```typescript
{
  id: string
  name: string
  roomNumber?: string
  floor?: string
  admissionDate: DateTime
  hospital: string
  emergencyContacts: EmergencyContact[]
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### Note

```typescript
{
  id: string
  patientId: string
  authorId: string
  content: string
  type: 'TEXT' | 'VOICE'
  audioUrl?: string // if voice note
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### MedicalRound

```typescript
{
  id: string
  patientId: string
  doctorName: string
  specialty?: string
  notes: string
  scheduledAt?: DateTime // future rounds
  completedAt?: DateTime // past rounds
  createdBy: string
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### Medication

```typescript
{
  id: string
  patientId: string
  name: string
  dosage: string
  frequency: string
  startDate: DateTime
  endDate?: DateTime
  administrationLog: MedicationLog[]
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### MedicationLog

```typescript
{
  id: string
  medicationId: string
  administeredBy: string
  administeredAt: DateTime
  notes?: string
}
```

#### VitalSign

```typescript
{
  id: string
  patientId: string
  type: 'BLOOD_PRESSURE' | 'TEMPERATURE' | 'OXYGEN' | 'HEART_RATE' | 'PAIN_LEVEL'
  value: string // e.g., "120/80", "36.5", "98", "72", "5"
  unit: string // e.g., "mmHg", "°C", "%", "bpm", "1-10"
  recordedBy: string
  recordedAt: DateTime
  notes?: string
}
```

#### Visitor

```typescript
{
  id: string
  patientId: string
  name: string
  relationship?: string
  visitedAt: DateTime
  leftAt?: DateTime
  notes?: string
  loggedBy: string
}
```

#### Question

```typescript
{
  id: string
  patientId: string
  content: string
  category?: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH'
  status: 'PENDING' | 'ASKED' | 'ANSWERED'
  answer?: string
  answeredBy?: string
  answeredAt?: DateTime
  extractedByAI: boolean // true if AI-generated
  createdBy: string
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### WhatsAppMessage

```typescript
{
  id: string
  from: string
  body: string
  mediaUrl?: string
  messageId: string // WhatsApp message ID
  processed: boolean
  createdNoteId?: string
  receivedAt: DateTime
}
```

#### FeatureFlag (for free/paid tiers)

```typescript
{
  id: string
  patientId: string
  isPremium: boolean
  premiumUntil?: DateTime
  features: {
    aiAutoExtract: boolean
    aiChat: boolean
    aiRecap: boolean
    whatsappNotifications: boolean
    multiPatient: boolean
    unlimitedMembers: boolean
  }
}
```

## Authentication & Authorization

### Authentication Flow

1. User visits app → redirected to `/login`
2. Clicks "Sign in with Google" → NextAuth.js Google provider
3. After OAuth callback, check email against `WhitelistEntry` table
4. If whitelisted: Create/update `User` → issue session
5. If not whitelisted: Show "Access Denied" page

### Whitelist Management

- Admin adds family member emails to whitelist via admin panel
- Pre-approved emails can immediately access after OAuth
- Whitelist stored in database (not config file for security)

### Session Management

- JWT sessions with NextAuth.js
- Session includes: userId, email, name, role
- Middleware protects all `/app/*` routes
- API routes check session server-side

## AI Strategy (Zero-Hallucination)

### Principles

1. **Grounded responses only** - AI never invents data
2. **RAG (Retrieval-Augmented Generation)** - Always retrieve from DB first
3. **Cite sources** - Show which notes/records informed the answer
4. **Confidence scoring** - If insufficient data, say "I don't have enough information"

### Implementation

#### Auto-Extract Questions

```typescript
// Input: Recent notes (last 24h)
// Process:
//   1. Embed notes using OpenAI embeddings
//   2. Identify concerns, symptoms, changes
//   3. Generate questions in Spanish
//   4. Format: "¿Deberíamos preguntar sobre X porque Y?"
// Output: List of suggested questions with source note reference
```

#### AI Chat (Premium)

```typescript
// Input: User question
// Process:
//   1. Embed question using OpenAI embeddings
//   2. Vector search in notes/rounds/medications/vitals (pgvector)
//   3. Retrieve top 5 relevant records
//   4. Send to GPT-4 with prompt: "Answer ONLY using this data: [records]"
//   5. If no relevant data: "No tengo información sobre eso"
// Output: Answer + citations (e.g., "Según nota del 26/01 a las 14:30...")
```

#### Daily Recap (Premium)

```typescript
// Input: All events from last 24h
// Process:
//   1. Retrieve: notes, rounds, medications, vitals, visitors
//   2. Group by category
//   3. Generate Spanish summary
//   4. Highlight: changes in vitals, new medications, scheduled rounds
// Output: Structured daily report
```

### pgvector Schema

```sql
CREATE EXTENSION vector;

CREATE TABLE embeddings (
  id UUID PRIMARY KEY,
  record_type VARCHAR(50), -- 'note', 'round', 'medication', etc.
  record_id UUID,
  content TEXT,
  embedding VECTOR(1536), -- OpenAI ada-002 dimensions
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX ON embeddings USING ivfflat (embedding vector_cosine_ops);
```

## WhatsApp Integration

### Incoming Messages (Free Tier)

```
WhatsApp → Webhook → /api/webhooks/whatsapp
  ↓
Parse message body
  ↓
Create Note record
  ↓
Store WhatsAppMessage for audit
```

### Outgoing Notifications (Premium)

```
Event (scheduled round) → Trigger
  ↓
Check FeatureFlag.whatsappNotifications
  ↓
If enabled: Send via Meta Cloud API
  ↓
Message: "Ronda médica programada: Dr. X a las 15:00"
```

### Setup Requirements

1. Meta Developer Account
2. WhatsApp Business App created
3. Phone number verified
4. Webhook URL configured: `https://app.com/api/webhooks/whatsapp`
5. Webhook verify token stored in env

## Feature Flags & Tiers

### Free Tier Limits (Enforced in Middleware)

- Single patient per family
- Max 10 family members (check User count)
- Data retention: 90 days (cron job archives old records)
- AI features disabled (return 403 with upgrade prompt)

### Premium Tier Unlocks

- Stored in `FeatureFlag` table per patient
- Checked in API routes before processing
- Graceful degradation: free tier features always work

## Internationalization (i18n)

### Language Setup

- **Default**: Spanish (es)
- **Structure**: next-intl with JSON files
- **Location**: `/messages/es.json`
- **Keys**: Nested structure by page/feature

```json
{
  "common": {
    "save": "Guardar",
    "cancel": "Cancelar"
  },
  "notes": {
    "title": "Notas",
    "add": "Agregar Nota"
  }
}
```

### Voice Input Language

- Web Speech API set to `lang="es-ES"`
- Fallback text input always available

## Security Considerations

### Data Protection

- All API routes require authentication
- Row-level security: users only access their patient data
- Environment variables for secrets (never commit)
- HTTPS only (enforced by Vercel)

### Rate Limiting

- API routes: 100 requests/minute per user
- AI endpoints: 10 requests/minute per user
- WhatsApp webhook: Verify signature

### Input Validation

- Zod schemas for all API inputs
- Sanitize user content (XSS prevention)
- File upload validation (if implemented)

## Performance Optimization

### Caching Strategy

- Static pages: ISR (Incremental Static Regeneration)
- Timeline: Revalidate on mutation
- AI embeddings: Cache for 24h

### Database Indexing

- Index on `patientId` for all tables
- Index on `createdAt` for timeline queries
- Vector index on embeddings

### Bundle Size

- Tree-shaking with Next.js
- Dynamic imports for heavy components
- shadcn/ui (only import used components)

## Deployment Architecture

```
GitHub → GitHub Actions → Vercel
  │           │              │
  │           ▼              ▼
  │      Run Tests      Build Next.js
  │      Coverage       Deploy Preview
  │           │              │
  └───────────┴──────────────┘
              │
              ▼
     Merge to main → Production Deploy
```

### Environment Variables

- `DATABASE_URL` - Postgres connection string
- `NEXTAUTH_SECRET` - NextAuth.js secret
- `NEXTAUTH_URL` - App URL
- `GOOGLE_CLIENT_ID` - OAuth client ID
- `GOOGLE_CLIENT_SECRET` - OAuth client secret
- `OPENAI_API_KEY` - OpenAI API key (premium)
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp API token
- `WHATSAPP_PHONE_NUMBER_ID` - WhatsApp phone number ID
- `WHATSAPP_VERIFY_TOKEN` - Webhook verify token

## Future Considerations

### Scalability

- Multi-tenancy: Separate data by `patientId`
- Read replicas for reporting
- Redis for session store (if needed)

### Feature Additions

- Mobile apps (React Native)
- PDF export (premium)
- Analytics dashboard (premium)
- Push notifications (PWA)
- Offline support (service worker)

### Monitoring

- Vercel Analytics for performance
- Sentry for error tracking
- OpenTelemetry for tracing
- Database query monitoring
