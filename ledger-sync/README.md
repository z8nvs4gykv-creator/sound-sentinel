# Ledger Sync

Deterministic state synchronization and continuity engine for screenplays.

## Overview
`ledger-sync` is a continuity invariant evaluator designed to track and validate the physical state of entities across sequential scenes in a screenplay. In multi-agent cinema pipelines, language models can easily hallucinate physical states (e.g. a character magically healing a wound, or a prop teleporting across rooms). 

Ledger Sync solves this by maintaining a rigid graph of **Character States** and **Prop Custody** from scene to scene.

## Core Features
- **Character Physical State Tracking:** Monitors costume changes, sustained wounds, and current physical condition (wet, dirty, exhausted).
- **Prop Custody Validation:** Ensures props are not dropped or teleported without explicit logs. Tracks the condition of a prop (e.g. intact vs. broken).
- **Deterministic Violation Detection:** Flags logical invariants automatically when state drifts unexpectedly between scenes.

## API Usage

```javascript
import { continuityService, CharacterState, PropState } from 'ledger-sync';

// 1. Define states for a scene
const charState = new CharacterState({
  characterId: 'Hero',
  sceneNumber: 1,
  wounds: ['bleeding arm'],
  heldProps: ['Amulet']
});

const propState = new PropState({
  propId: 'Amulet',
  name: 'Ancient Amulet',
  sceneNumber: 1,
  condition: 'glowing'
});

// 2. Commit states to the ledger
continuityService.recordState(1, [charState], [propState]);

// 3. Evaluate the next scene's proposed state
const newCharState = new CharacterState({
  characterId: 'Hero',
  sceneNumber: 2,
  wounds: [], // Error! Wound magically vanished
  heldProps: [] // Error! Prop vanished without a trace
});

const { isValid, violations } = continuityService.evaluateContinuity(2, [newCharState], []);

console.log(violations); 
// Outputs: 
// [ "Continuity Error: Character 'Hero' had wound 'bleeding arm' in scene 1, but it is missing in scene 2.", 
//   "Continuity Error: Character 'Hero' was holding prop 'Amulet' in scene 1, but is no longer holding it without a recorded drop/transfer." ]
```

## Integration with AI Agents
Ledger Sync is designed to be injected directly into LLM prompts. By taking the deterministic `violations` array and feeding it to a **Critic Agent** or **Script Supervisor Agent**, you can force the AI to self-correct hallucinated continuity breaks before final rendering.

## Architecture Pipeline

```mermaid
flowchart TD
    A[Screenwriter Agent] -->|Raw Metadata| B[Ledger Sync Engine]
    B -->|Deterministic Check| C{Violations Found?}
    C -->|Yes| D[Inject Invariant Violations]
    C -->|No| E[Pass Clean State]
    D --> F[Critic Agent / Script Doctor]
    E --> F
    F --> G[Airtight Screenplay Output]
```
