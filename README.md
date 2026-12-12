# FlakeGate (`flake-gate`)

**Sub-100ms CI/CD Flaky Test vs. Real Regression Classifier**

**FlakeGate** fuses stack trace signals, `git diff` proximity, 30-day historical failure volatility, and runner resource contention to classify test failures in **< 100ms** — auto-retrying transient infra flakes while immediately blocking real regressions.

## Run Tests & Benchmarks

```bash
npm test
npm run benchmark
```

## License

MIT
