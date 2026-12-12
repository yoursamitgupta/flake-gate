# Architecture — FlakeGate

## System Flow

```mermaid
flowchart LR
    JUnit_XML_And_Git_Diff --> Signal_Fusion_Engine --> Flake_Or_Regression_Decision
```

## Deterministic Execution & Failure Modes
- Designed for local-first, low-latency deterministic execution with zero hidden network dependencies.
- Invalid inputs fail closed or return explicit structured error states without crashing the host pipeline.
