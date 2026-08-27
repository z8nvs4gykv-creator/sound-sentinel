# 🎬 Multi-Agent Cinema Tool (Express + Node.js with Google Gemini / Vertex AI)

A lightweight, modular Node.js & Express framework for **multi-agent collaborative filmmaking and cinematic storytelling**, powered by **Google Gemini** and **Vertex AI**.

---

## 🌟 Multi-Agent Cinema Architecture

```
                  ┌────────────────────────┐
                  │    Director Agent      │
                  │ (Artistic Vision, Tone,│
                  │    Scene Outlining)    │
                  └───────────┬────────────┘
                              │
                              ▼
                  ┌────────────────────────┐
                  │   Screenwriter Agent   │
                  │(Screenplay, Dialogue,  │
                  │   Character Beats)     │
                  └───────────┬────────────┘
                              │
               ┌──────────────┴──────────────┐
               ▼                             ▼
   ┌───────────────────────┐     ┌───────────────────────┐
   │ Cinematographer Agent │     │     Sound Agent       │
   │ (Shot Lists, Lighting,│     │ (Music Score, Foley,  │
   │  GenAI Visual Prompts)│     │  Acoustic Dynamics)   │
   └───────────┬───────────┘     └───────────┬───────────┘
               │                             │
               └──────────────┬──────────────┘
                              ▼
                  ┌────────────────────────┐
                  │      Critic Agent      │
                  │ (Pacing Audit, Score,  │
                  │   Script Doctoring)    │
                  └────────────────────────┘
```

---

## 📂 Streamlined Project Structure

```
cinema-tool/
├── .env.example              # Environment variables (Gemini & Vertex AI)
├── .gitignore                # Git exclusions
├── package.json              # Package metadata, ES modules & scripts
├── README.md                 # Complete documentation & API guide
│
├── public/                   # Interactive Web Studio Dashboard
│   ├── index.html            # Studio UI & live agent thought stream
│   ├── styles.css            # Dark cinematic theme
│   └── app.js                # Frontend client & SSE stream handler
│
├── examples/
│   └── sample-workflow.js    # Programmatic script for running workflows
│
├── tests/
│   └── cinema.test.js        # Streamlined test suite
│
└── src/
    ├── server.js             # HTTP server entrypoint & graceful shutdown
    ├── app.js                # Express app factory
    │
    ├── config/
    │   ├── index.js          # Central configuration loader
    │   └── agents.config.js  # Agent personas & default prompts
    │
    ├── utils/
    │   ├── constants.js      # Roles, workflow modes, genres, aspect ratios
    │   └── logger.js         # Colorized console logger
    │
    ├── models/
    │   ├── CinemaProject.js  # Project domain model
    │   ├── Scene.js          # Scene model (script + visuals + audio + critique)
    │   └── AgentLog.js       # Structured agent telemetry log
    │
    ├── services/
    │   ├── cinemaService.js  # Project & workflow orchestration
    │   ├── exportService.js  # Fountain screenplay & JSON exports
    │   └── llm/
    │       ├── BaseLLMProvider.js    # Pluggable LLM interface
    │       ├── MockProvider.js       # Built-in instant simulator
    │       ├── GeminiProvider.js     # Google Gemini & Vertex AI client
    │       └── LLMProviderFactory.js # Dynamic provider factory
    │
    ├── agents/
    │   ├── BaseAgent.js              # Base agent class with event emitter
    │   ├── DirectorAgent.js          # Creative vision & outlines
    │   ├── ScreenwriterAgent.js      # Screenplay generation
    │   ├── CinematographerAgent.js   # Shot lists & visual prompt specs
    │   ├── SoundAgent.js             # Audio blueprints & score
    │   ├── CriticAgent.js            # Script doctor audit
    │   └── agentRegistry.js          # Dynamic registry for cinema agents
    │
    ├── orchestrator/
    │   ├── WorkflowEngine.js         # Sequential & Parallel execution graphs
    │   ├── MessageBus.js             # Event pub/sub & SSE streaming
    │   └── MemoryStore.js            # In-memory storage & shared agent context
    │
    ├── middleware/
    │   └── errorHandler.js           # Centralized JSON error handler
    │
    ├── controllers/
    │   ├── projectController.js      # Project CRUD & export endpoints
    │   ├── agentController.js        # Agent inspection & execution
    │   └── workflowController.js     # Workflow dispatch & SSE streaming
    │
    └── routes/
        ├── api.js                    # Unified /api/v1 router
        ├── health.routes.js          # /api/v1/health
        ├── projects.routes.js        # /api/v1/projects
        ├── agents.routes.js          # /api/v1/agents
        └── workflows.routes.js       # /api/v1/workflows
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd cinema-tool
npm install
```

### 2. Configure Google Gemini or Vertex AI

Edit your `.env` file:

#### Option A: Google Gemini API (Google AI Studio)
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash
```

#### Option B: Google Cloud Vertex AI
```env
LLM_PROVIDER=vertex
GEMINI_MODEL=gemini-1.5-flash
VERTEX_PROJECT_ID=your_gcp_project_id
VERTEX_LOCATION=us-central1
VERTEX_ACCESS_TOKEN=your_oauth_or_service_account_token
```

#### Option C: Mock Mode (No API keys needed)
```env
LLM_PROVIDER=mock
```

### 3. Start the Server
```bash
npm start
```
Open **`http://localhost:3000`** in your browser.

### 4. Run Tests & Examples
```bash
# Run unit & integration tests
npm test

# Run programmatic multi-agent execution example
npm run example
```
