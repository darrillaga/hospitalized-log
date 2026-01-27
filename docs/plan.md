# Implementation Plan

## Overview

Full development roadmap for Hospital Care Coordination App with testing, CI/CD, and deployment.

## Git Strategy

- **Repository**: github.com/darrillaga/hospitalized-log
- **Main branch**: `main` (protected, deploy to production)
- **Feature branches**: `feat/<name>` (one per major phase)
- **Commits**: Atomic, conventional commits format
- **History**: Linear (rebase before merge)

### Conventional Commits Format

```
feat: add voice input for notes
fix: correct vital signs chart rendering
docs: update API design with new endpoints
test: add E2E tests for medical rounds
chore: update dependencies
```

## Development Phases

### Phase 0: Foundation & Documentation ✅

**Branch**: `main`
**Goal**: Initial repository setup with documentation

- [x] Initialize Git repository
- [x] Add LICENSE (Elastic License 2.0)
- [x] Create `/docs` structure
  - [x] `architecture.md` - System design
  - [x] `plan.md` - This file
  - [ ] `api-design.md` - API specification
  - [ ] `whatsapp-integration.md` - WhatsApp setup
- [ ] Create `.claude/commands/` skills
  - [ ] `preview.md` - Start dev server
  - [ ] `validate.md` - Pre-push validation
  - [ ] `quality.md` - Code quality audit
- [ ] Create `README.md`
- [ ] Create `.gitignore`
- [ ] Initial commit and push

**Checkpoint**: Review documentation in GitHub

---

### Phase 1: Project Initialization

**Branch**: `feat/project-init`
**Goal**: Set up Next.js 14 project with TypeScript and tooling

#### Tasks

1. Initialize Next.js 14 with TypeScript
   ```bash
   npx create-next-app@latest . --typescript --tailwind --app --no-src-dir
   ```
2. Configure TypeScript strict mode (`tsconfig.json`)
3. Setup ESLint + Prettier
   - Install: `eslint-config-prettier`, `prettier-plugin-tailwindcss`
   - Configure: `.eslintrc.json`, `.prettierrc`
4. Setup project structure
   ```
   /app
     /[locale]
       /layout.tsx
       /page.tsx
     /api
   /components
   /lib
   /prisma
   /messages
     /es.json
   ```
5. Install core dependencies
   ```bash
   npm install next-intl @prisma/client prisma
   npm install -D @types/node typescript
   ```
6. Configure `next.config.js` with next-intl
7. Add npm scripts
   ```json
   {
     "dev": "next dev",
     "build": "next build",
     "start": "next start",
     "lint": "next lint",
     "format": "prettier --write .",
     "type-check": "tsc --noEmit"
   }
   ```

#### Testing

- Run `npm run lint` - Should pass
- Run `npm run type-check` - Should pass
- Run `npm run dev` - Should start server

#### Commit

```
feat: initialize Next.js 14 project with TypeScript

- Add Next.js 14 with App Router
- Configure TypeScript strict mode
- Setup ESLint and Prettier
- Install core dependencies
- Configure next-intl for Spanish i18n
```

---

### Phase 2: Database & Authentication

**Branch**: `feat/auth-database`
**Goal**: Setup Prisma, PostgreSQL, and NextAuth.js with Google OIDC

#### Tasks

1. Setup Prisma
   ```bash
   npx prisma init
   ```
2. Define Prisma schema (see architecture.md)
   - User, WhitelistEntry, Patient, Note, MedicalRound, etc.
3. Configure database connection (`.env.local`)
   ```
   DATABASE_URL="postgresql://..."
   ```
4. Run migrations
   ```bash
   npx prisma migrate dev --name init
   ```
5. Generate Prisma Client
   ```bash
   npx prisma generate
   ```
6. Install NextAuth.js
   ```bash
   npm install next-auth @auth/prisma-adapter
   ```
7. Configure NextAuth.js (`/app/api/auth/[...nextauth]/route.ts`)
   - Google provider
   - Prisma adapter
   - Session strategy: JWT
8. Create whitelist middleware (`/middleware.ts`)
   - Check if user email in `WhitelistEntry`
   - Redirect to `/unauthorized` if not whitelisted
9. Create auth pages
   - `/app/[locale]/login/page.tsx`
   - `/app/[locale]/unauthorized/page.tsx`
10. Setup seed script for initial whitelist entries
    ```bash
    npx prisma db seed
    ```

#### Testing

- Manual test: Sign in with Google
- Check whitelist validation works
- Verify session persists

#### Unit Tests

- `lib/auth.test.ts` - Test whitelist check logic
- `middleware.test.ts` - Test auth middleware

#### Commits

```
feat: setup Prisma with PostgreSQL schema

- Define all data models
- Create initial migration
- Add seed script for whitelist

feat: implement NextAuth.js with Google OIDC

- Configure Google provider
- Add Prisma adapter
- Create login and unauthorized pages

feat: add whitelist middleware

- Check user email against whitelist
- Protect all /app routes
- Add unit tests for auth logic
```

**Checkpoint**: Test authentication flow - Sign in with Google, verify whitelist

---

### Phase 3: UI Foundation & Internationalization

**Branch**: `feat/ui-foundation`
**Goal**: Setup shadcn/ui, mobile-first layouts, and Spanish translations

#### Tasks

1. Install shadcn/ui
   ```bash
   npx shadcn-ui@latest init
   ```
2. Configure theme (`tailwind.config.js`)
3. Install shadcn components
   ```bash
   npx shadcn-ui@latest add button card input label textarea dialog
   npx shadcn-ui@latest add dropdown-menu avatar separator tabs
   npx shadcn-ui@latest add sheet navigation-menu badge
   ```
4. Create mobile-first layout
   - `/app/[locale]/(app)/layout.tsx` - App shell with navigation
   - Bottom navigation for mobile
   - Sidebar for desktop
5. Create Spanish translations
   - `/messages/es.json` - All UI strings
6. Create auth pages with i18n
   - Login page with Google button
   - Unauthorized page
7. Create dashboard shell
   - `/app/[locale]/(app)/dashboard/page.tsx`
   - Empty state with navigation

#### Testing

- Visual test: Check responsive layouts (mobile, tablet, desktop)
- i18n test: Verify all text is in Spanish

#### Commits

```
feat: setup shadcn/ui with custom theme

- Initialize shadcn/ui
- Install core components
- Configure Tailwind theme

feat: create mobile-first layout with navigation

- Bottom nav for mobile
- Sidebar for desktop
- Responsive header

feat: add Spanish translations with next-intl

- Create es.json with all UI strings
- Configure i18n routing
```

**Checkpoint**: Navigate through app - UI should be mobile-friendly and in Spanish

---

### Phase 4: Timeline & Notes (Free Tier)

**Branch**: `feat/timeline-notes`
**Goal**: Core note-taking with text and voice input

#### Tasks

1. Create Timeline component
   - `/components/timeline.tsx`
   - Chronological view of all events
   - Grouped by date
   - Filter by type (notes, rounds, vitals, etc.)
2. Create Note form
   - `/components/note-form.tsx`
   - Text input (textarea)
   - Voice input button (Web Speech API)
   - Character counter
3. Implement voice input
   - `/lib/voice-input.ts`
   - Use Web Speech API with Spanish language
   - Real-time transcription
   - Fallback to text if not supported
4. Create API routes
   - `POST /api/notes` - Create note
   - `GET /api/notes` - List notes (paginated)
   - `PUT /api/notes/[id]` - Update note
   - `DELETE /api/notes/[id]` - Delete note
5. Create notes page
   - `/app/[locale]/(app)/notes/page.tsx`
   - List all notes
   - Add new note button
   - Edit/delete actions
6. Integrate timeline with dashboard
   - Show recent events
   - "View All" link to timeline page

#### Testing

- Unit tests:
  - `lib/voice-input.test.ts` - Mock Web Speech API
  - `app/api/notes/route.test.ts` - API endpoints
- E2E tests:
  - Create note with text
  - Create note with voice (mocked)
  - Edit note
  - Delete note
  - View timeline

#### Commits

```
feat: create timeline component

- Chronological event view
- Grouped by date
- Filter by event type

feat: implement note form with text input

- Textarea with character counter
- Save and cancel actions
- Real-time validation

feat: add voice input for notes

- Web Speech API integration
- Spanish language support
- Fallback to text input

feat: create notes API endpoints

- CRUD operations
- Pagination support
- Authorization checks

test: add unit and E2E tests for notes

- Test API endpoints
- Test voice input (mocked)
- E2E test for full flow
```

**Checkpoint**: Add notes via text and voice, view in timeline

---

### Phase 5: Medical Rounds (Free Tier)

**Branch**: `feat/medical-rounds`
**Goal**: Log past rounds and schedule future ones

#### Tasks

1. Create Medical Round form
   - `/components/medical-round-form.tsx`
   - Doctor name, specialty
   - Notes textarea
   - Scheduled date/time (future) or completed date (past)
   - Toggle: "Past round" vs "Scheduled round"
2. Create API routes
   - `POST /api/rounds` - Create round
   - `GET /api/rounds` - List rounds (past and future)
   - `PUT /api/rounds/[id]` - Update round
   - `DELETE /api/rounds/[id]` - Delete round
3. Create medical rounds page
   - `/app/[locale]/(app)/rounds/page.tsx`
   - Tabs: "Past Rounds" | "Scheduled"
   - Add round button
   - Edit/delete actions
4. Add rounds to timeline
   - Past rounds: Show as completed events
   - Scheduled rounds: Show with badge "Próximo"
5. Create upcoming rounds widget for dashboard
   - Show next 3 scheduled rounds
   - Countdown timer

#### Testing

- Unit tests:
  - `app/api/rounds/route.test.ts` - API endpoints
- E2E tests:
  - Log past round
  - Schedule future round
  - View in timeline
  - Edit scheduled round

#### Commits

```
feat: create medical round form

- Toggle for past vs scheduled
- Doctor info and notes
- Date/time picker

feat: implement rounds API endpoints

- CRUD operations
- Separate past and future rounds
- Authorization checks

feat: add rounds page with tabs

- Past rounds tab
- Scheduled rounds tab
- Integration with timeline

test: add unit and E2E tests for medical rounds

- Test API endpoints
- E2E test for logging and scheduling
```

**Checkpoint**: Log medical rounds, schedule future ones, view in timeline

---

### Phase 6: Health Tracking (Free Tier)

**Branch**: `feat/health-tracking`
**Goal**: Track medications, vital signs, and visitors

#### Tasks

##### Medications

1. Create Medication form
   - Name, dosage, frequency
   - Start date, end date (optional)
2. Create Medication log form
   - Quick "Mark as given" button
   - Notes field (optional)
3. Create API routes
   - `POST /api/medications` - Add medication
   - `GET /api/medications` - List medications
   - `POST /api/medications/[id]/log` - Log administration
   - `GET /api/medications/[id]/logs` - Get log history
4. Create medications page
   - `/app/[locale]/(app)/medications/page.tsx`
   - List active medications
   - Log administration
   - View history

##### Vital Signs

1. Create Vital Signs form
   - Type selector: Blood Pressure, Temperature, Oxygen, Heart Rate, Pain Level
   - Value input (with units)
   - Notes field (optional)
2. Create API routes
   - `POST /api/vitals` - Record vital sign
   - `GET /api/vitals` - List vitals (filterable by type)
3. Create vitals page
   - `/app/[locale]/(app)/vitals/page.tsx`
   - Quick add buttons for each type
   - Chart view (simple line chart)
   - Table view with history

##### Visitors

1. Create Visitor form
   - Name, relationship
   - Visit date/time
   - Left at time (optional)
   - Notes
2. Create API routes
   - `POST /api/visitors` - Log visitor
   - `GET /api/visitors` - List visitors
3. Create visitors page
   - `/app/[locale]/(app)/visitors/page.tsx`
   - Log new visitor
   - View history

#### Testing

- Unit tests for all API routes
- E2E tests:
  - Add medication and log administration
  - Record vital signs
  - Log visitor

#### Commits

```
feat: implement medications tracker

- Add medication form
- Log administration
- View history

feat: add vital signs logging

- Multiple vital types
- Chart visualization
- History table

feat: create visitor log

- Log visitor entry/exit
- View visit history

test: add tests for health tracking features

- Unit tests for APIs
- E2E tests for all trackers
```

**Checkpoint**: Track medications, vital signs, and visitors

---

### Phase 7: Questions for Doctors (Free/Premium)

**Branch**: `feat/questions`
**Goal**: Manual questions list (free) + AI auto-extract (premium)

#### Tasks

1. Create Question form
   - Content textarea
   - Priority selector (Low, Medium, High)
   - Category (optional)
2. Create API routes
   - `POST /api/questions` - Add question
   - `GET /api/questions` - List questions (filter by status)
   - `PUT /api/questions/[id]` - Update question (mark as asked/answered)
   - `DELETE /api/questions/[id]` - Delete question
3. Create questions page
   - `/app/[locale]/(app)/questions/page.tsx`
   - Tabs: "Pendientes" | "Preguntadas" | "Respondidas"
   - Add question button
   - Mark as asked/answered actions
4. AI auto-extract endpoint (premium)
   - `POST /api/questions/auto-extract`
   - Check feature flag
   - Analyze recent notes
   - Generate suggested questions
   - Return with source citations

#### Testing

- Unit tests:
  - Test API endpoints
  - Test feature flag check
- E2E tests:
  - Add manual question
  - Mark as asked
  - Add answer

#### Commits

```
feat: create questions for doctors list

- Add/edit/delete questions
- Priority and status tracking
- Tabs for organization

feat: add AI auto-extract endpoint (premium)

- Feature flag check
- Analyze recent notes
- Generate suggested questions

test: add tests for questions feature

- Unit tests for APIs
- E2E tests for manual flow
```

**Checkpoint**: Manage questions list manually

---

### Phase 8: Patient Info & Dashboard

**Branch**: `feat/patient-info`
**Goal**: Patient profile and enhanced dashboard

#### Tasks

1. Create Patient info form
   - Name, room number, floor
   - Hospital name
   - Admission date (auto-calculate days)
   - Emergency contacts (array)
2. Create API routes
   - `POST /api/patient` - Create patient
   - `GET /api/patient` - Get patient info
   - `PUT /api/patient` - Update patient info
3. Create patient page
   - `/app/[locale]/(app)/patient/page.tsx`
   - Display patient info
   - Edit button
   - Days hospitalized counter
4. Enhance dashboard
   - Welcome message with patient name
   - Quick stats: Days hospitalized, pending questions, scheduled rounds
   - Recent timeline events (last 5)
   - Quick action buttons

#### Testing

- Unit tests for API routes
- E2E tests:
  - Create patient profile
  - Update patient info
  - View dashboard

#### Commits

```
feat: create patient profile management

- Patient info form
- Days hospitalized counter
- Emergency contacts

feat: enhance dashboard with quick stats

- Welcome message
- Key metrics
- Recent timeline
- Quick actions

test: add tests for patient info and dashboard
```

**Checkpoint**: Core free tier features complete - full app functional

---

### Phase 9: WhatsApp Incoming (Free Tier)

**Branch**: `feat/whatsapp-incoming`
**Goal**: Receive WhatsApp messages and create notes

#### Tasks

1. Create WhatsApp webhook endpoint
   - `GET /api/webhooks/whatsapp` - Verify webhook
   - `POST /api/webhooks/whatsapp` - Receive messages
2. Implement webhook verification
   - Check verify token from env
3. Parse incoming messages
   - Extract: from, body, mediaUrl
   - Store in `WhatsAppMessage` table
4. Auto-create notes from messages
   - Create `Note` record
   - Link to `WhatsAppMessage`
   - Mark as processed
5. Add admin panel for WhatsApp config
   - View recent messages
   - Re-process failed messages

#### Testing

- Unit tests:
  - Test webhook verification
  - Test message parsing
  - Test note creation
- Integration test:
  - Mock WhatsApp webhook call

#### Commits

```
feat: implement WhatsApp webhook receiver

- Verify webhook endpoint
- Parse incoming messages
- Store in database

feat: auto-create notes from WhatsApp messages

- Process message body
- Create note record
- Link to WhatsApp message

test: add tests for WhatsApp integration

- Unit tests for webhook
- Integration tests for message processing
```

**Checkpoint**: Send WhatsApp message → verify note created in app

---

### Phase 10: AI Features (Premium)

**Branch**: `feat/ai-premium`
**Goal**: AI chat, auto-extract questions, daily recap

#### Tasks

##### Setup pgvector

1. Add pgvector extension to Prisma schema
2. Create `Embedding` model
3. Run migration
4. Install OpenAI SDK
   ```bash
   npm install openai
   ```
5. Create embedding generation function
   - `/lib/embeddings.ts`
   - Generate embeddings for notes, rounds, etc.
   - Store in `Embedding` table

##### AI Auto-Extract Questions (already created endpoint in Phase 7)

1. Implement extraction logic
   - Retrieve recent notes (last 24-48h)
   - Generate embeddings
   - Use GPT-4 to identify concerns
   - Format as questions in Spanish
2. Test with feature flag

##### AI Chat

1. Create chat interface
   - `/app/[locale]/(app)/chat/page.tsx`
   - Message input
   - Chat history
   - "Powered by AI" disclaimer
2. Create chat API
   - `POST /api/chat` - Send message
   - Check feature flag
   - Vector search for relevant records
   - Send to GPT-4 with grounded prompt
   - Return answer with citations
3. Add "No hallucination" safeguards
   - If no relevant data: "No tengo información"
   - Always cite sources
   - Confidence scoring

##### Daily Recap

1. Create recap API
   - `POST /api/recap/generate` - Generate daily recap
   - Check feature flag
   - Retrieve last 24h events
   - Generate structured summary
   - Store in database (cache)
2. Create recap page
   - `/app/[locale]/(app)/recap/page.tsx`
   - Date selector
   - View recap
   - Regenerate button
3. Add recap widget to dashboard (premium)

#### Testing

- Unit tests:
  - Test embedding generation
  - Test vector search
  - Test GPT-4 prompt formatting
- E2E tests:
  - Chat with AI (mocked OpenAI)
  - Generate daily recap
- Integration tests:
  - Test full RAG pipeline

#### Commits

```
feat: setup pgvector for embeddings

- Add pgvector extension
- Create Embedding model
- Implement embedding generation

feat: implement AI chat with RAG

- Vector search for relevant data
- GPT-4 integration
- Citation system
- No-hallucination safeguards

feat: add daily recap generation

- Retrieve last 24h events
- Generate structured summary
- Cache results

test: add tests for AI features

- Unit tests for embeddings and prompts
- E2E tests for chat and recap
- Integration tests for full pipeline
```

**Checkpoint**: Use AI chat to ask questions (premium tier)

---

### Phase 11: WhatsApp Notifications (Premium)

**Branch**: `feat/whatsapp-notifications`
**Goal**: Send WhatsApp notifications for scheduled rounds

#### Tasks

1. Create notification sender function
   - `/lib/whatsapp.ts`
   - Use Meta Cloud API to send messages
   - Template message for round notifications
2. Create notification trigger
   - Cron job or scheduled task
   - Check for upcoming rounds (next 1 hour)
   - Send notification to all family members
3. Create API route for manual send
   - `POST /api/notifications/send`
   - Check feature flag
   - Send test notification
4. Add notification settings page
   - `/app/[locale]/(app)/settings/notifications/page.tsx`
   - Enable/disable notifications
   - Configure timing (e.g., 1 hour before)
5. Store notification history
   - `Notification` model
   - Track sent messages
   - Status: sent, failed

#### Testing

- Unit tests:
  - Test notification formatting
  - Test Meta API call (mocked)
- Integration test:
  - Trigger notification
  - Verify sent

#### Commits

```
feat: implement WhatsApp notification sender

- Meta Cloud API integration
- Template message for rounds
- Notification history tracking

feat: add scheduled round notifications

- Cron job for upcoming rounds
- Feature flag check
- Send to all family members

feat: create notification settings page

- Enable/disable toggle
- Timing configuration
- Test send button

test: add tests for WhatsApp notifications

- Unit tests for sender
- Integration tests for triggers
```

**Checkpoint**: Schedule round → receive WhatsApp notification (premium)

---

### Phase 12: Feature Flags & Tier Management

**Branch**: `feat/feature-flags`
**Goal**: Enforce free/premium tier limits

#### Tasks

1. Create `FeatureFlag` model and migration
2. Create feature flag service
   - `/lib/feature-flags.ts`
   - Check premium status
   - Return enabled features
3. Add middleware to check tier limits
   - Max 10 members for free tier
   - Single patient for free tier
   - 90-day data retention enforcement
4. Create upgrade prompts
   - Show when accessing premium features
   - "Upgrade to Premium" button
   - List premium benefits
5. Create admin panel for feature flags
   - `/app/[locale]/(app)/admin/feature-flags/page.tsx`
   - Enable/disable premium for testing

#### Testing

- Unit tests:
  - Test feature flag checks
  - Test tier limits enforcement
- E2E tests:
  - Access premium feature without flag (should show upgrade prompt)
  - Access premium feature with flag (should work)

#### Commits

```
feat: implement feature flag system

- FeatureFlag model
- Feature flag service
- Middleware checks

feat: enforce free tier limits

- Max 10 members
- Single patient
- 90-day retention

feat: add upgrade prompts for premium features

- Show benefits
- Graceful degradation

test: add tests for feature flag system

- Unit tests for service
- E2E tests for tier restrictions
```

**Checkpoint**: Test free and premium tier features

---

### Phase 13: Testing & Coverage

**Branch**: `feat/comprehensive-tests`
**Goal**: Achieve 80%+ test coverage

#### Tasks

1. Setup Vitest
   ```bash
   npm install -D vitest @vitejs/plugin-react jsdom
   npm install -D @testing-library/react @testing-library/jest-dom
   npm install -D @testing-library/user-event
   ```
2. Configure Vitest (`vitest.config.ts`)
3. Write unit tests for all utilities
   - `/lib/*.test.ts`
4. Write unit tests for all API routes
   - `/app/api/**/*.test.ts`
5. Write component tests
   - `/components/**/*.test.tsx`
6. Setup @vercel/agent-browser for E2E
   ```bash
   npm install -D @vercel/agent-browser
   ```
7. Write E2E tests for critical flows
   - `/tests/e2e/auth.spec.ts` - Login flow
   - `/tests/e2e/notes.spec.ts` - Create, edit, delete notes
   - `/tests/e2e/rounds.spec.ts` - Medical rounds
   - `/tests/e2e/questions.spec.ts` - Questions list
   - `/tests/e2e/chat.spec.ts` - AI chat (premium)
8. Run coverage report
   ```bash
   npm run test:coverage
   ```
9. Ensure 80%+ coverage

#### Testing

- Run all tests: `npm run test`
- Run E2E tests: `npm run test:e2e`
- Generate coverage: `npm run test:coverage`

#### Commits

```
test: setup Vitest with React Testing Library

- Configure Vitest
- Add test utilities
- Setup jsdom environment

test: add unit tests for utilities and API routes

- Achieve 80%+ coverage for lib
- Test all API endpoints

test: add component tests

- Test critical components
- Test user interactions

test: add E2E tests with @vercel/agent-browser

- Auth flow
- Notes CRUD
- Medical rounds
- AI chat (premium)

test: achieve 80%+ test coverage

- Final coverage report
- Update README with badge
```

**Checkpoint**: All tests passing, 80%+ coverage achieved

---

### Phase 14: CI/CD & Deployment

**Branch**: `feat/cicd`
**Goal**: Setup GitHub Actions and Vercel deployment

#### Tasks

1. Create GitHub Actions workflow
   - `.github/workflows/ci.yml`
   - Trigger on push and PR
   - Jobs: lint, type-check, test, coverage
2. Add coverage reporting
   - Install `vitest-coverage-v8`
   - Upload coverage to Codecov or GitHub
3. Create production build test
   - Job: build
   - Run `npm run build`
   - Ensure no errors
4. Setup Vercel deployment
   - Create `vercel.json` (if needed)
   - Link to Vercel project
   - Add environment variables
5. Configure Vercel GitHub integration
   - Auto-deploy from `main` branch
   - Preview deployments for PRs
6. Add status badges to README
   - CI status
   - Coverage percentage
   - Deployment status

#### CI Workflow

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint

  type-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run type-check

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v3

  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
```

#### Commits

```
ci: add GitHub Actions workflow

- Lint, type-check, test, build jobs
- Run on push and PR
- Coverage reporting

chore: configure Vercel deployment

- Add environment variables config
- Setup auto-deploy from main

docs: add CI and coverage badges to README
```

**Checkpoint**: Push to GitHub → CI passes → auto-deploy to Vercel

---

### Phase 15: Documentation & Polish

**Branch**: `feat/documentation`
**Goal**: Complete documentation and final touches

#### Tasks

1. Create comprehensive README
   - Project overview
   - Features list (free vs premium)
   - Tech stack
   - Setup instructions
   - Environment variables
   - Contributing guide
2. Create `.env.example`
   - All required variables
   - Comments explaining each
3. Update docs
   - Finalize `api-design.md`
   - Finalize `whatsapp-integration.md`
   - Add screenshots to docs (if desired)
4. Create CONTRIBUTING.md
   - How to contribute
   - Code style guide
   - PR process
5. Add LICENSE notice to README
6. Final polish
   - Fix any UI inconsistencies
   - Improve loading states
   - Add error boundaries
   - Improve accessibility (a11y)

#### Commits

```
docs: create comprehensive README

- Project overview and features
- Setup instructions
- Environment variables guide

docs: add .env.example with all variables

docs: finalize API and WhatsApp integration guides

docs: add CONTRIBUTING.md

chore: final UI polish and accessibility improvements
```

**Checkpoint**: Review complete documentation on GitHub

---

### Phase 16: MCP Server for AI Patient Actions

**Branch**: `feat/mcp-server`
**Goal**: Create an MCP (Model Context Protocol) server that exposes tools allowing AI assistants to execute actions over patient data

#### Overview

The MCP server provides a standardized interface for AI assistants on the site to interact with patient data through structured tools. This enables conversational AI features where the assistant can read patient information, create notes, log medical rounds, and perform other actions on behalf of the user.

#### Tasks

##### MCP Server Setup

1. Install MCP SDK
   ```bash
   npm install @modelcontextprotocol/sdk
   ```
2. Create MCP server entry point
   - `/lib/mcp/server.ts` - Main MCP server configuration
   - `/lib/mcp/index.ts` - Export utilities and types
3. Create MCP API route for SSE transport
   - `/app/api/mcp/route.ts` - HTTP SSE endpoint for MCP communication
4. Configure authentication middleware for MCP
   - Verify user session before tool execution
   - Pass user context to all tool handlers

##### Patient Information Tools

1. `get_patient_info` tool
   - Get current patient details (name, room, hospital, admission date)
   - Returns emergency contacts
   - Calculates days hospitalized
2. `update_patient_info` tool
   - Update patient name, room number, floor, hospital
   - Update emergency contacts
   - Input validation with Zod schemas

##### Notes Management Tools

1. `list_notes` tool
   - List notes with optional filters (date range, type)
   - Pagination support (limit, offset)
   - Returns note content, type, and timestamps
2. `create_note` tool
   - Create text note with content
   - Optional category/tags
   - Returns created note ID
3. `get_note` tool
   - Get single note by ID
   - Returns full note details
4. `update_note` tool
   - Update note content
   - Input: note ID, new content
5. `delete_note` tool
   - Delete note by ID
   - Soft delete with confirmation

##### Medical Rounds Tools

1. `list_rounds` tool
   - List past and scheduled rounds
   - Filter by type (past/scheduled)
   - Include doctor info and notes
2. `log_round` tool
   - Log a past medical round
   - Input: doctor name, specialty, notes, date
3. `schedule_round` tool
   - Schedule a future round
   - Input: doctor name, specialty, scheduled datetime, notes
4. `update_round` tool
   - Update round details
   - Mark scheduled as completed
5. `cancel_round` tool
   - Cancel/delete a scheduled round

##### Health Tracking Tools

1. `list_medications` tool
   - List current medications
   - Include dosage, frequency, schedule
2. `add_medication` tool
   - Add new medication to patient
   - Input: name, dosage, frequency, start date
3. `log_medication_given` tool
   - Log medication administration
   - Input: medication ID, timestamp, notes
4. `record_vital_sign` tool
   - Record vital sign measurement
   - Input: type (blood pressure, temperature, oxygen, heart rate, pain level), value, notes
5. `list_vitals` tool
   - List vital sign history
   - Filter by type and date range
6. `log_visitor` tool
   - Log visitor entry
   - Input: name, relationship, arrival time
7. `mark_visitor_left` tool
   - Mark visitor departure
   - Input: visitor ID, departure time

##### Questions Management Tools

1. `list_questions` tool
   - List questions by status (pending, asked, answered)
   - Filter by priority
2. `add_question` tool
   - Add question for doctor
   - Input: content, priority (low/medium/high)
3. `mark_question_asked` tool
   - Mark question as asked
   - Input: question ID
4. `record_answer` tool
   - Record doctor's answer
   - Input: question ID, answer content

##### Timeline Tools

1. `get_timeline` tool
   - Get unified timeline of all events
   - Filter by event types
   - Pagination support
   - Date range filtering

##### AI-Specific Tools (Premium)

1. `generate_daily_recap` tool
   - Generate AI-powered daily summary
   - Check premium feature flag
   - Returns structured recap
2. `extract_questions_from_notes` tool
   - AI auto-extract potential questions from recent notes
   - Check premium feature flag
   - Returns suggested questions with sources

#### MCP Tool Schema Example

```typescript
// /lib/mcp/tools/notes.ts
import { z } from "zod";
import { McpTool } from "../types";

export const createNoteTool: McpTool = {
  name: "create_note",
  description:
    "Create a new note for the patient. Use this to record observations, events, or any information about the patient's care.",
  inputSchema: z.object({
    content: z.string().min(1).max(10000).describe("The note content"),
    type: z.enum(["TEXT", "VOICE"]).default("TEXT").describe("Note type"),
  }),
  handler: async (input, context) => {
    // Verify authorization
    // Create note via Prisma
    // Return result
  },
};
```

#### Security & Authorization

1. Session validation
   - All tools require valid user session
   - Check whitelist membership
   - Pass user ID to all database operations
2. Patient access control
   - Verify user has access to patient
   - Check patient-user relationship
3. Feature flag enforcement
   - Premium tools check feature flags
   - Return graceful error if not authorized
4. Rate limiting
   - Implement per-user rate limits
   - Prevent abuse of AI-powered tools
5. Audit logging
   - Log all tool invocations
   - Store: user, tool, input (sanitized), result, timestamp

#### Testing

- Unit tests:
  - `lib/mcp/tools/*.test.ts` - Test each tool handler
  - `lib/mcp/server.test.ts` - Test server configuration
  - Test authorization checks
- Integration tests:
  - Test full MCP request/response cycle
  - Test with mocked AI client
  - Test rate limiting
  - Test audit logging

#### Commits

```
feat: setup MCP server with SDK

- Install @modelcontextprotocol/sdk
- Create server configuration
- Add API route for SSE transport
- Configure auth middleware

feat: implement patient info MCP tools

- get_patient_info tool
- update_patient_info tool
- Input validation with Zod

feat: add notes management MCP tools

- list_notes, create_note, get_note
- update_note, delete_note
- Full CRUD operations

feat: implement medical rounds MCP tools

- list_rounds, log_round, schedule_round
- update_round, cancel_round

feat: add health tracking MCP tools

- Medications: list, add, log given
- Vital signs: record, list
- Visitors: log entry/exit

feat: create questions MCP tools

- list_questions, add_question
- mark_question_asked, record_answer

feat: add timeline and AI MCP tools

- get_timeline with filters
- generate_daily_recap (premium)
- extract_questions_from_notes (premium)

feat: implement MCP security layer

- Session validation middleware
- Patient access control
- Rate limiting
- Audit logging

test: add MCP server tests

- Unit tests for all tools
- Integration tests for full cycle
- Security and authorization tests
```

**Checkpoint**: AI assistant can execute patient actions via MCP tools

---

## Timeline Estimate

- **Phase 0**: 1 hour - Foundation
- **Phase 1**: 2 hours - Project init
- **Phase 2**: 4 hours - Database & auth
- **Phase 3**: 3 hours - UI foundation
- **Phase 4**: 4 hours - Timeline & notes
- **Phase 5**: 3 hours - Medical rounds
- **Phase 6**: 5 hours - Health tracking (meds, vitals, visitors)
- **Phase 7**: 3 hours - Questions list
- **Phase 8**: 2 hours - Patient info & dashboard
- **Phase 9**: 3 hours - WhatsApp incoming
- **Phase 10**: 6 hours - AI features (premium)
- **Phase 11**: 3 hours - WhatsApp notifications
- **Phase 12**: 2 hours - Feature flags
- **Phase 13**: 6 hours - Testing & coverage
- **Phase 14**: 2 hours - CI/CD
- **Phase 15**: 2 hours - Documentation
- **Phase 16**: 6 hours - MCP Server for AI patient actions

**Total**: ~57 hours of development

## Success Criteria

- ✅ All free tier features functional
- ✅ All premium features behind feature flags
- ✅ 80%+ test coverage
- ✅ CI pipeline passing
- ✅ Auto-deploy to Vercel
- ✅ Comprehensive documentation
- ✅ Mobile-first, responsive UI
- ✅ Spanish i18n complete
- ✅ WhatsApp integration working
- ✅ AI features with zero-hallucination safeguards
- ✅ MCP server exposing all patient actions as tools
- ✅ AI assistants can execute patient actions via MCP
- ✅ MCP security layer with auth, rate limiting, and audit logging
