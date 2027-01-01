# FlowGate

FlowGate routes purchase requests to the people who need to review them. The requester can see who voted, which checks are still open, and why a request was rejected.

**[Try the live demo](https://flowgate-web.vercel.app/)** · **[Watch the 48-second walkthrough](https://flowgate-web.vercel.app/flowgate.mp4?v=guided-48)** · [API docs](https://flowgate-api.vercel.app/api/docs) · [Local setup](#local-setup)

## Try both outcomes

Charlie needs four servers for Engineering. The $145,000 purchase needs two committee votes and clearance from Legal. Choose **Start guided demo** on the [landing page](https://flowgate-web.vercel.app/) to try each role in a private demo workspace.

### Approval

1. **Charlie** — Review the prefilled request and select **Submit for Approval**.
2. **Alice** — Select **Switch to Alice**, then **Approve for committee** to cast the first vote.
3. **Linda** — Select **Switch to Linda**, then **Approve for Legal** and **Approve for committee**. Linda provides legal clearance and the second vote.
4. Select **Switch back to Charlie** to see the completed review.

![Charlie’s request tracker shows both committee votes, legal clearance and the approved purchase](docs/screenshots/approved.png)

### Rejection

Select **Try another scenario** and submit the new request with **Reject** selected. Cast Alice’s vote again, then switch to Linda. The signed vendor agreement is missing. Enter a reason and select **Reject for Legal**.

Switch back to Charlie. The new request shows what to attach, and the earlier approval stays in the list.

![Charlie sees the rejected request, Linda’s instruction to attach the signed vendor agreement and the earlier approved request](docs/screenshots/rejected.png)

## System Architecture

The Next.js frontend and NestJS API run on Vercel. FlowGate uses Neon for PostgreSQL and Upstash for Redis. The TypeScript monorepo shares domain types between the web app and API.

The workflow engine tracks committee votes separately from legal review. That distinction matters in the demo because Linda acts in both roles. The engine checks the required votes and review decisions before it marks the purchase approved.

```mermaid
graph TD
    subgraph ClientLayer["Frontend Experience (apps/web :3000)"]
        UI["Next.js 14 App Router + React 18"]
        Builder["Visual Workflow Builder (@xyflow/react)"]
        Viewer["Live DAG Execution Graph & Timeline"]
        AuditUI["Cryptographic Audit Ledger Inspector"]
        DelegationUI["Out-of-Office Delegation Management"]
    end

    subgraph APILayer["Backend Core API (apps/api :4000)"]
        NestApp["NestJS 10 REST Application (/api/v1)"]
        TenantGuard["Tenant Resolution & Logical Isolation Interceptors"]
        AuthGuards["JWT Authentication & Strict RBAC Guards"]
        DAGEngine["Transactional DAG Execution Engine"]
        ASTEval["Safe AST Condition Evaluator (Zero-eval)"]
        DelegationEngine["Out-of-Office Delegation Engine"]
        AuditEngine["SHA-256 Hash-Chained Audit Service"]
        OutboxWorker["Transactional Outbox Event Publisher"]
    end

    subgraph DataQueueLayer["Infrastructure & Persistence"]
        Postgres[("PostgreSQL 16 (Physical Composite FKs)")]
        Redis[("Redis 7 (BullMQ Distributed Queues)")]
        Workers["Async BullMQ Queue Workers (Notifications & Webhooks)"]
        Webhooks["SSRF-Guarded Outbound Webhook Dispatcher"]
    end

    ClientLayer -->|REST + Bearer JWT| APILayer
    NestApp -->|Row-level tenant isolation| Postgres
    NestApp -->|Distributed locking & job enqueue| Redis
    Redis --> Workers
    Workers -->|HMAC-SHA256 Signed Payloads| Webhooks
    OutboxWorker -->|Batch Polling & Idempotent Push| Redis
```

---

## Core Technical Highlights & Engineering Decisions

### 1. Dynamic DAG Execution Engine & Join Convergence

Workflows in FlowGate are evaluated as dynamic Directed Acyclic Graphs supporting sequential steps, parallel approval forks, conditional branches, and join synchronization:

- **Graph Validation**: Enforces single-component DAG topology, root trigger presence, non-empty terminal end nodes, and cycle detection via Kahn's algorithm before workflows can be activated.
- **Join Synchronization**: Supports `ALL_INCOMING` and `ANY_INCOMING` join policies. An `ALL_INCOMING` join guarantees that every incoming branch is conclusively evaluated (`COMPLETED` or `PRUNED_SKIPPED`) before downstream execution resumes.
- **Branch Pruning**: When a condition node evaluates to false, unselected branches and downstream nodes are deterministically pruned to `PRUNED_SKIPPED` / `SKIPPED`, preventing join deadlocks.

```mermaid
flowchart LR
    Start(["TRIGGER: Capex Request"]) --> Cond{"CONDITION: Amount > $10,000"}

    Cond -->|"True ($145,000)"| Fork["PARALLEL FORK"]
    Cond -.->"False (Pruned)"| FastTrack["Fast-Track Auto Review (SKIPPED)"]

    Fork --> ParApp["PARALLEL APPROVAL<br/>(2-of-3 Quorum: CFO, Legal, Admin)"]
    Fork --> LegalRev["Legal & Export Compliance"]

    ParApp --> Join["JOIN: ALL_INCOMING<br/>(Synchronized Convergence)"]
    LegalRev --> Join
    FastTrack -.-> Join

    Join --> Approved(["END: APPROVED"])

    classDef default fill:#0f172a,stroke:#334155,stroke-width:1px,color:#f8fafc;
    classDef highlight fill:#1e1b4b,stroke:#6366f1,stroke-width:2px,color:#ffffff;
    classDef active fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#ecfdf5;
    classDef pruned stroke-dasharray: 5 5,stroke:#64748b,color:#94a3b8;

    class Start,Approved highlight;
    class ParApp,LegalRev,Join active;
    class FastTrack pruned;
```

### 2. Quorum Policies & Pessimistic Concurrency Control

- **Quorum Mathematics**: Supports `PARALLEL_AND` (unanimous approval required) and `PARALLEL_OR` (k-of-n quorum threshold).
- **Veto Semantics**: Offers configurable `SOFT_REJECTION` (a single rejection tallies as a vote, allowing quorum to still be reached if sufficient approvals remain) and `STRICT_VETO` (any single rejection immediately rejects the step and request).
- **Concurrency Safety**: High-concurrency voting is protected via database-level pessimistic row locking (`SELECT ... FOR UPDATE`) and serializable Prisma transactions. Concurrent votes from multiple approvers are serialized, eliminating race conditions and double-voting.

### 3. Safe AST Condition Evaluator

Workflow conditions are evaluated using an abstract syntax tree (AST) engine:

- **Zero-`eval` Design**: Implemented without dynamic JavaScript code generation (`eval`, `Function`), guaranteeing immunity from code injection vulnerabilities.
- **Recursive AST Support**: Evaluates nested logical operators (`AND`, `OR`, `NOT`) alongside type-safe numeric, string, and boolean comparison operators (`GT`, `GTE`, `LT`, `LTE`, `EQ`, `NEQ`, `IN`, `CONTAINS`, `STARTS_WITH`, `ENDS_WITH`).
- **Input Schema Enforcement**: Validates runtime payloads against predefined field types (`NUMBER`, `STRING`, `BOOLEAN`) and boundary constraints before executing condition routing.

### 4. Cryptographic SHA-256 Tamper-Evident Audit Chain

Every lifecycle event (workflow creation, step sign-off, comment, state transition, and delegation action) is appended to an immutable audit ledger:

- **Blockchain-Style Hash Linking**: Each `AuditLog` entry stores a cryptographic hash computed as:
  $$\text{Hash}_n = \text{SHA256}(\text{TenantId} \parallel \text{EntityType} \parallel \text{EntityId} \parallel \text{Action} \parallel \text{Metadata} \parallel \text{Timestamp} \parallel \text{Hash}_{n-1})$$
- **Tamper Detection**: An integrated verification engine recalculates the hash chain from genesis to head. If any database record or previous hash pointer is altered, the verification algorithm immediately identifies the compromised entry.

```mermaid
flowchart LR
    Genesis["Genesis Block<br/>PrevHash: null<br/>Hash: 3f8a..."] --> Entry1["Event 1: Request Created<br/>PrevHash: 3f8a...<br/>Hash: 8c12..."]
    Entry1 --> Entry2["Event 2: CFO Approval<br/>PrevHash: 8c12...<br/>Hash: a9b4..."]
    Entry2 --> Entry3["Event 3: Legal Quorum Reached<br/>PrevHash: a9b4...<br/>Hash: 7e51..."]

    style Genesis fill:#1e1b4b,stroke:#6366f1,stroke-width:1px,color:#fff
    style Entry1 fill:#0f172a,stroke:#334155,stroke-width:1px,color:#fff
    style Entry2 fill:#0f172a,stroke:#334155,stroke-width:1px,color:#fff
    style Entry3 fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#fff
```

### 5. Out-of-Office Approval Delegation Engine

- **Delegation Lifecycle**: Allows approvers to designate colleagues to act on their behalf during specific time windows (`startDate` to `endDate`).
- **Cycle Prevention**: Validates against self-delegations and circular delegation chains ($A \to B \to A$) via graph cycle traversal.
- **Scope Specificity**: Delegations can be scoped universally across all tenant workflows or constrained to individual workflow definitions.
- **Audit Attestation**: When a delegatee votes, the audit log immutably records both the acting delegatee and the delegator on whose authority the action was cast.

### 6. Transactional Outbox Pattern & SSRF Defense

- **Guaranteed Event Publishing**: State changes and outbox events are written atomically within the same PostgreSQL transaction. An asynchronous publisher polls pending events with Redis distributed locking, guaranteeing at-least-once delivery to BullMQ queues.
- **SSRF-Protected Outbound Webhooks**: Every webhook destination URL undergoes strict DNS resolution and IP verification prior to connection. Outbound HTTP requests targeting private IPv4/IPv6 ranges (RFC 1918, link-local, loopback, cloud metadata endpoints `169.254.169.254`) are intercepted and blocked at the socket layer. Payloads are signed with unique HMAC-SHA256 secrets.

---

## Monorepo Directory Structure

```text
flowgate/
├── .github/
│   └── workflows/
│       └── ci.yml                     # Multi-service GitHub Actions CI workflow
├── apps/
│   ├── api/                           # NestJS 10 REST API Application (Port 4000)
│   │   ├── prisma/
│   │   │   ├── migrations/            # Version-controlled forward migrations
│   │   │   ├── schema.prisma          # Multi-tenant Prisma schema with physical constraints
│   │   │   └── seed.ts                # Flagship showcase seed script (Acme & Globex)
│   │   ├── src/
│   │   │   ├── audit/                 # SHA-256 hash chaining & verification service
│   │   │   ├── auth/                  # JWT auth, tenant resolution & RBAC guards
│   │   │   ├── common/                # Tenant-aware query helpers & filters
│   │   │   ├── escalations/           # BullMQ timeout & SLA escalation processor
│   │   │   ├── health/                # Liveness & database connectivity probes
│   │   │   ├── notifications/         # BullMQ async email/notification worker
│   │   │   ├── outbox/                # Transactional outbox event publisher
│   │   │   ├── queues/                # BullMQ queue management & health metrics
│   │   │   ├── requests/              # Request lifecycle & approval action controllers
│   │   │   ├── webhooks/              # Outbound webhooks & SSRF socket protection
│   │   │   └── workflows/             # DAG Engine, AST Evaluator & Delegation Service
│   │   └── test/                      # 11 E2E integration test suites (135 tests)
│   └── web/                           # Next.js 14 App Router Application (Port 3000)
│       ├── src/
│       │   ├── app/                   # Next.js pages: dashboard, requests, builder
│       │   ├── components/
│       │   │   ├── workflow-builder/   # Visual interactive React Flow canvas builder
│       │   │   └── workflow-execution/ # Live DAG viewer, timeline & audit inspector
│       │   └── lib/                   # Typed API client & session storage
│       └── tailwind.config.ts
├── packages/
│   ├── shared-types/                  # Shared TypeScript interfaces, AST & DTO contracts
│   ├── eslint-config/                 # Shared linting configs
│   └── tsconfig/                      # Shared base TypeScript configs
├── docker-compose.yml                 # Local PostgreSQL 16 & Redis 7 services
├── pnpm-workspace.yaml                # Monorepo workspace configuration
├── DEVELOPMENT_LOG.md                 # Chronological development milestone changelog
└── README.md                          # Recruiter-ready portfolio documentation
```

---

## Local setup

### 1. Prerequisites

- **Node.js**: `v20.x` or `v24.x` (LTS recommended)
- **pnpm**: `v9.x` or `v12.x` (`corepack enable pnpm` or `npm install -g pnpm`)
- **Docker & Docker Compose**: For running PostgreSQL 16 and Redis 7 containers

### 2. Installation & Environment Configuration

Clone the repository and install all monorepo dependencies:

```bash
git clone https://github.com/kvijay5/FlowGate.git
cd FlowGate
pnpm install
```

Copy the example environment configuration to `.env`:

```bash
cp .env.example .env
```

_(Default values in `.env.example` pre-configure PostgreSQL on port 5432, Redis on port 6379, NestJS on port 4000, and Next.js on port 3000)._

### 3. Launch Local Infrastructure

Start PostgreSQL and Redis in the background using Docker Compose:

```bash
pnpm docker:up
```

### 4. Database Migrations & Showcase Seeding

Apply versioned Prisma migrations and seed the database with the rich showcase dataset:

```bash
pnpm db:migrate
pnpm db:seed
```

### 5. Build Shared Types & Run Development Servers

Build the shared contract packages and start both services:

```bash
pnpm build:shared
pnpm dev
```

- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
- **Backend API Health Probe**: [http://localhost:4000/health](http://localhost:4000/health)

---

## Verification & Quality Assurance Suite

FlowGate enforces 100% test passing rates, strict type checking, and zero lint warnings across all packages.

```bash
# 1. Type-check all workspaces (0 errors)
pnpm check-types

# 2. Lint all workspaces with ESLint (0 errors, 0 warnings)
pnpm lint

# 3. Verify Prettier formatting
pnpm format:check

# 4. Run backend & frontend unit test suites (258 tests passing)
pnpm test

# 5. Run end-to-end integration & concurrency test suites (requires Docker Postgres + Redis)
pnpm test:e2e

# 6. Production build verification
pnpm build
```

**Automated Test Summary:**

- **Backend Unit Tests (`apps/api`)**: 230 passed in 21 test suites.
- **Frontend Unit Tests (`apps/web`)**: 28 passed in 3 test suites.
- **E2E & Concurrency Tests (`apps/api/test`)**: 138 passed in 12 test suites.
- **Total Passing Tests**: **396 passed**, 0 failed.

---

## REST API Reference (`/api/v1`)

| Endpoint                         | Method | Role                      | Description                                                                 |
| :------------------------------- | :----- | :------------------------ | :-------------------------------------------------------------------------- |
| `/api/v1/auth/login`             | `POST` | Public                    | Authenticates tenant user; returns JWT token. Rate-limited.                 |
| `/api/v1/workflows`              | `GET`  | Authenticated             | Lists all workflows belonging to the authenticated tenant.                  |
| `/api/v1/workflows`              | `POST` | `TENANT_ADMIN`, `MANAGER` | Validates and creates a new DAG workflow definition.                        |
| `/api/v1/workflows/:id/publish`  | `POST` | `TENANT_ADMIN`, `MANAGER` | Validates DAG topology and publishes workflow to `ACTIVE`.                  |
| `/api/v1/requests`               | `GET`  | Authenticated             | Queries requests with filter parameters (`pending_approval`, `mine`, etc.). |
| `/api/v1/requests`               | `POST` | Authenticated             | Submits new request with validated `requestData` for condition evaluation.  |
| `/api/v1/requests/:id`           | `GET`  | Authenticated             | Returns request details, step progressions, and node execution states.      |
| `/api/v1/requests/:id/actions`   | `POST` | Approver / Delegatee      | Submits approval, rejection, or changes requested with row-level locking.   |
| `/api/v1/requests/:id/resubmit`  | `POST` | Requester                 | Resubmits request with selective fast-forwarding or full reset.             |
| `/api/v1/delegations`            | `GET`  | Authenticated             | Returns active and historical delegations for the tenant.                   |
| `/api/v1/delegations`            | `POST` | Authenticated             | Authorizes a colleague for out-of-office delegation with date bounds.       |
| `/api/v1/delegations/:id/revoke` | `POST` | Authenticated             | Revokes an active or scheduled delegation.                                  |
| `/api/v1/audit/verify`           | `GET`  | Authenticated             | Recalculates and verifies SHA-256 hash chain integrity for the tenant.      |
| `/api/v1/webhooks`               | `POST` | `TENANT_ADMIN`            | Configures SSRF-protected outbound webhook with HMAC-SHA256 signature.      |

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
