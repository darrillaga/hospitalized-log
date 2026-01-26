# Validate Before Push

Run all quality checks before pushing code to ensure CI will pass.

## Instructions

Run all validation checks:

1. **Lint**: Check code style

   ```bash
   npm run lint
   ```

2. **Type Check**: Verify TypeScript types

   ```bash
   npm run type-check
   ```

3. **Format Check**: Verify code formatting

   ```bash
   npm run format:check
   ```

4. **Tests**: Run all tests

   ```bash
   npm run test
   ```

5. **Test Coverage**: Ensure 80%+ coverage

   ```bash
   npm run test:coverage
   ```

6. **Build**: Verify production build succeeds
   ```bash
   npm run build
   ```

## Expected Results

All commands should exit with status code 0 (success).

- ✅ Lint: No errors or warnings
- ✅ Type check: No TypeScript errors
- ✅ Format: All files properly formatted
- ✅ Tests: All tests passing
- ✅ Coverage: 80% or higher
- ✅ Build: Successful production build

## Fixing Issues

### Lint Errors

```bash
npm run lint:fix
```

### Format Errors

```bash
npm run format
```

### Type Errors

- Fix manually based on TypeScript error messages
- Run `npm run type-check` to verify

### Test Failures

- Fix failing tests
- Run individual test: `npm run test -- path/to/test.spec.ts`

### Coverage Below 80%

- Add tests for untested code
- Check coverage report: `open coverage/index.html`

### Build Errors

- Check for missing dependencies
- Verify environment variables in `.env.local`
- Fix any import/export errors

## Quick Validate (Fast)

If you're in a hurry, run this combined command:

```bash
npm run lint && npm run type-check && npm run test
```

## Full Validate (Comprehensive)

For a complete check before important commits:

```bash
npm run lint && npm run type-check && npm run format:check && npm run test:coverage && npm run build
```

## CI Simulation

This validation replicates what GitHub Actions CI will run. If all checks pass locally, CI should pass too.
