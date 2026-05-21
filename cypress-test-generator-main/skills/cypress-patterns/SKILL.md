---
description: Cypress best-practice patterns — use whenever generating tests
---

# Cypress patterns for the test generator

## Selectors
- ALWAYS use `data-cy="..."` — never `id`, CSS classes, or XPath
- Fallback: `data-testid` if `data-cy` is unavailable

## File structure
```typescript
describe('Feature: <name>', () => {
  beforeEach(() => {
    cy.visit('/<page>')
    // intercepts
  })

  context('<scenario>', () => {
    it('<verb> <expected behaviour>', () => { ... })
  })
})
```

## Smoke tests — allowed
- GET requests
- Element visibility checks
- Navigation
- Reading form state (without submitting to destructive endpoints)

## Smoke tests — forbidden
- POST/PUT/PATCH/DELETE that mutate persistent state
- cy.task('db:*')
- Creating new resources (unless on an isolated tenant)

## Negative test patterns
- Invalid input (empty, too long, wrong format)
- Network errors (cy.intercept with statusCode 4xx/5xx)
- Race conditions
- Authorization errors

## Convention: one file = one feature, one it() = one scenario
