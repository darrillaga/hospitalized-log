# Code Quality Audit

Comprehensive development quality check including coverage, code style, patterns, and best practices.

## Instructions

Perform a thorough code quality audit:

1. **Generate Test Coverage Report**

   ```bash
   npm run test:coverage
   ```

2. **Analyze Coverage**
   - Open coverage report: `open coverage/index.html` (macOS) or `xdg-open coverage/index.html` (Linux)
   - Check overall coverage: Should be 80% or higher
   - Identify untested files (red/orange in report)
   - Identify untested branches and lines

3. **Review Code Style**

   ```bash
   npm run lint
   ```

   - Zero errors: ✅ Excellent
   - 1-5 warnings: ⚠️ Good, but could improve
   - > 5 warnings or any errors: ❌ Needs attention

4. **Check TypeScript Strictness**

   ```bash
   npm run type-check
   ```

   - Verify `strict: true` in `tsconfig.json`
   - Zero type errors: ✅ Type-safe

5. **Check for Code Smells**

   Look for these patterns:
   - **Large files** (>500 lines): Consider splitting
     ```bash
     find . -name "*.ts" -o -name "*.tsx" | xargs wc -l | sort -rn | head -10
     ```
   - **Too many props**: Components with >10 props need refactoring
   - **Duplicate code**: Look for copy-pasted logic
   - **Missing error handling**: Check for try-catch blocks around async operations
   - **Console.logs**: Should only be in development

6. **Security Audit**

   ```bash
   npm audit
   ```

   - Fix critical and high vulnerabilities immediately
   - Run `npm audit fix` to auto-fix

7. **Dependency Check**

   ```bash
   npm outdated
   ```

   - Update patch versions: `npm update`
   - Review major version updates carefully

8. **Bundle Size Analysis** (after Phase 1+)

   ```bash
   npm run build
   ```

   - Check bundle sizes in output
   - First Load JS should be <200KB for main pages
   - Use dynamic imports for large dependencies

## Quality Standards

### Coverage Targets

| Category   | Target | Excellent |
| ---------- | ------ | --------- |
| Statements | 80%    | 90%+      |
| Branches   | 75%    | 85%+      |
| Functions  | 80%    | 90%+      |
| Lines      | 80%    | 90%+      |

### Code Style Standards

1. **File organization**:

   ```
   /app         - Next.js pages and API routes
   /components  - Reusable React components
   /lib         - Utilities, helpers, services
   /prisma      - Database schema and migrations
   /messages    - i18n translations
   /tests       - Test files (mirrors src structure)
   ```

2. **Naming conventions**:
   - Components: PascalCase (`NoteForm.tsx`)
   - Files: kebab-case (`note-form.tsx`) or PascalCase (for components)
   - Functions: camelCase (`createNote`)
   - Constants: UPPER_SNAKE_CASE (`MAX_RETRIES`)
   - Types/Interfaces: PascalCase (`interface User {}`)

3. **Component patterns**:
   - Prefer Server Components (default in App Router)
   - Use Client Components only when needed (`'use client'`)
   - Extract complex logic to custom hooks
   - Keep components focused (single responsibility)

4. **Type safety**:
   - No `any` types (use `unknown` if truly unknown)
   - No `@ts-ignore` (fix the issue instead)
   - Define prop types with interfaces
   - Use Zod for runtime validation

### Best Practices Checklist

#### React/Next.js

- ✅ Use Server Components by default
- ✅ Use Server Actions for mutations
- ✅ Implement loading.tsx for Suspense boundaries
- ✅ Implement error.tsx for error boundaries
- ✅ Use next/image for images
- ✅ Use next/link for navigation
- ✅ Avoid useState for URL state (use searchParams)

#### API Routes

- ✅ Validate input with Zod schemas
- ✅ Return consistent error format
- ✅ Check authentication on every route
- ✅ Implement rate limiting
- ✅ Use HTTP status codes correctly
- ✅ Handle errors gracefully (try-catch)

#### Database

- ✅ Use Prisma transactions for related operations
- ✅ Add indexes for frequently queried fields
- ✅ Use soft deletes for important data
- ✅ Validate foreign keys
- ✅ Use prepared statements (Prisma does this automatically)

#### Testing

- ✅ Unit tests for utilities and helpers
- ✅ Integration tests for API routes
- ✅ E2E tests for critical user flows
- ✅ Mock external services (OpenAI, WhatsApp)
- ✅ Test error cases, not just happy paths
- ✅ Use descriptive test names

#### Performance

- ✅ Use React.memo for expensive components
- ✅ Implement pagination for lists
- ✅ Use database indexes
- ✅ Cache AI responses (embeddings, chat)
- ✅ Lazy load heavy components
- ✅ Optimize images (next/image)

#### Security

- ✅ Never commit secrets to git
- ✅ Validate all user input
- ✅ Sanitize output (XSS prevention)
- ✅ Use HTTPS only (Vercel enforces)
- ✅ Implement rate limiting
- ✅ Check authentication on all routes
- ✅ Use CSRF protection (NextAuth handles this)

#### Accessibility

- ✅ Use semantic HTML
- ✅ Add aria-labels to interactive elements
- ✅ Ensure keyboard navigation works
- ✅ Test with screen reader (if possible)
- ✅ Maintain color contrast (WCAG AA)
- ✅ Add alt text to images

## Common Issues & Fixes

### Low Coverage

**Problem**: Coverage below 80%

**Solutions**:

1. Add tests for untested files
2. Focus on critical paths first (auth, API routes, data mutations)
3. Use coverage report to identify gaps: `open coverage/index.html`

### Type Errors

**Problem**: TypeScript errors

**Solutions**:

1. Enable strict mode: `"strict": true` in tsconfig.json
2. Fix `any` types by defining proper types
3. Use generics for reusable functions
4. Import types from Prisma: `import type { User } from '@prisma/client'`

### Lint Warnings

**Problem**: Too many lint warnings

**Solutions**:

1. Auto-fix: `npm run lint:fix`
2. Configure ESLint rules in `.eslintrc.json`
3. Add comments for unavoidable exceptions:
   ```typescript
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   const data: any = await response.json();
   ```

### Large Bundle Size

**Problem**: Bundle too large (>300KB first load)

**Solutions**:

1. Dynamic imports:
   ```typescript
   const Component = dynamic(() => import("./Component"));
   ```
2. Remove unused dependencies
3. Use lighter alternatives (e.g., day.js instead of moment.js)
4. Analyze bundle: `npm run build` and check output

### Performance Issues

**Problem**: Slow page loads or renders

**Solutions**:

1. Use React.memo for expensive components
2. Implement virtualization for long lists (react-window)
3. Add database indexes
4. Use React Suspense for lazy loading
5. Optimize images with next/image

## Reporting

After running the audit, report:

1. **Coverage**: X% statements, Y% branches, Z% functions
2. **Lint**: N errors, M warnings
3. **Type Check**: Pass/Fail
4. **Security**: N vulnerabilities (critical, high, medium, low)
5. **Bundle Size**: X KB first load JS
6. **Issues Found**: List of code smells or violations
7. **Recommendations**: Prioritized list of improvements

## Example Report

```
Code Quality Audit Report
========================

✅ Coverage: 85% statements, 82% branches, 87% functions
✅ Lint: 0 errors, 3 warnings
✅ Type Check: Pass
⚠️ Security: 2 moderate vulnerabilities in dev dependencies
✅ Bundle Size: 145 KB first load JS

Issues Found:
- 2 files exceed 500 lines (/app/api/chat/route.ts, /components/Timeline.tsx)
- 5 TODO comments in code
- 1 console.log in production code (/lib/debug.ts:12)

Recommendations:
1. Split large files into smaller modules
2. Address TODO comments or remove
3. Remove console.log from production code
4. Update dev dependencies to fix vulnerabilities
```

## When to Run

- **Before every commit**: Quick check (lint, type-check, test)
- **Before PR**: Full audit
- **Weekly**: Comprehensive audit with bundle analysis
- **After major changes**: Full audit + performance check
