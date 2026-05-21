/// <reference types="cypress" />

describe('Feature: {{FEATURE_NAME}} — Smoke Happy Path', () => {
  beforeEach(() => {
    {{BEFORE_EACH_SETUP}}
  })

  {{TEST_CASES}}
})
