# ADVOCATE
## The AI Public Defender for Consumer Rights

---

## THE PROBLEM

### The Power Imbalance

Corporations have armies of lawyers, retention specialists, and customer service systems **designed to make you give up**.

A consumer owed $500 has no practical way to fight a company worth billions.

The economics are broken:
- Hiring a lawyer costs more than the amount owed
- Small claims court takes days off work
- Phone trees are designed to frustrate
- Companies know 95% of people will just accept the loss

### The Numbers

| Category | Annual Loss (US) |
|----------|------------------|
| Unclaimed airline refunds | $15B+ |
| Security deposit theft | $4B+ |
| Wage theft | $15B+ |
| Medical billing errors | $68B+ |
| Bank fees that could be waived | $12B+ |
| Subscription dark patterns | $8B+ |

**Average American loses $500+/year** to disputes they could win but don't fight.

### Why People Don't Fight

1. **Time** - Who has 3 hours to sit on hold?
2. **Knowledge** - What are my actual rights?
3. **Stress** - Is it worth the frustration?
4. **Complexity** - Where do I even file a complaint?
5. **Economics** - $300 isn't worth a day off work

### The Opportunity

What if an AI agent could:
- Know every consumer protection law
- Generate legally correct documents instantly
- File complaints while you sleep
- Never get tired or frustrated
- Work on contingency (free unless you win)

---

## THE SOLUTION: ADVOCATE

### One-Line Pitch

**An AI agent that fights corporations on your behalf, on contingency, with evidence timestamped on Solana.**

### How It Works

```
┌─────────────────────────────────────────────────────────────┐
│                         ADVOCATE                             │
│              AI Public Defender for Consumers                │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  STEP 1: TELL YOUR STORY                                     │
│  ─────────────────────────                                   │
│  "My landlord kept my $2,000 security deposit even though    │
│   I left the apartment in perfect condition. I have photos   │
│   from move-in and move-out day."                            │
│                                                              │
│  STEP 2: ADVOCATE ANALYZES                                   │
│  ─────────────────────────                                   │
│  → Identifies case type: Security Deposit Dispute            │
│  → Looks up your state's laws (e.g., California)             │
│  → Calculates what you're owed ($2,000 + 2x damages = $6,000)│
│  → Assesses strength: STRONG (photos + clean record)         │
│  → Estimates success rate: 78%                               │
│                                                              │
│  STEP 3: EVIDENCE COLLECTION                                 │
│  ─────────────────────────                                   │
│  → Upload move-in photos                                     │
│  → Upload move-out photos                                    │
│  → Upload lease agreement                                    │
│  → Upload any communication with landlord                    │
│  → All evidence HASHED and TIMESTAMPED on Solana             │
│                                                              │
│  STEP 4: ADVOCATE FIGHTS                                     │
│  ─────────────────────────                                   │
│  Day 1: Sends demand letter (certified mail)                 │
│  Day 14: No response → Files complaint with state AG         │
│  Day 21: Prepares small claims court filing                  │
│  Day 30: Provides you court-ready evidence package           │
│                                                              │
│  STEP 5: RESOLUTION                                          │
│  ─────────────────────────                                   │
│  → Landlord settles for $4,500                               │
│  → ADVOCATE takes 15% ($675)                                 │
│  → You receive $3,825 (vs. $0 if you did nothing)            │
│  → Transaction recorded on Solana                            │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Case Types We Can Handle

**Phase 1 (MVP - This Hackathon):**
- Security deposit disputes
- Airline refund claims (DOT complaints)

**Phase 2 (Future):**
- Subscription cancellation
- Bank fee disputes
- Medical bill negotiation
- Warranty enforcement
- Wage theft claims
- Credit report disputes

---

## TECHNICAL ARCHITECTURE

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      USER INTERFACE                          │
│                   (Web App / Chat Interface)                 │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                     ADVOCATE CORE                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │   INTAKE    │  │   LEGAL     │  │   ACTION    │          │
│  │   ENGINE    │  │   ENGINE    │  │   ENGINE    │          │
│  │             │  │             │  │             │          │
│  │ • Chat      │  │ • Laws DB   │  │ • Letters   │          │
│  │ • Classify  │  │ • Templates │  │ • Complaints│          │
│  │ • Questions │  │ • Calculate │  │ • Filings   │          │
│  │ • Evidence  │  │ • Assess    │  │ • Track     │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
│                                                              │
└─────────────────────────┬───────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
          ▼               ▼               ▼
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   SOLANA    │  │  EXTERNAL   │  │  DATABASE   │
│             │  │    APIs     │  │             │
│ • Evidence  │  │             │  │ • Cases     │
│   Registry  │  │ • Lob (mail)│  │ • Users     │
│ • Escrow    │  │ • Email     │  │ • Documents │
│ • Reputation│  │ • DOT API   │  │ • Outcomes  │
└─────────────┘  └─────────────┘  └─────────────┘
```

### Component Details

#### 1. Intake Engine
**Purpose:** Understand the user's problem and collect evidence.

```typescript
// Example flow
interface CaseIntake {
  // User's natural language description
  description: string;

  // AI-extracted structured data
  caseType: 'security_deposit' | 'airline_refund' | 'subscription' | ...;
  jurisdiction: string; // e.g., "California", "Texas"
  opposingParty: string; // e.g., "ABC Property Management"
  amountDisputed: number;
  dateOfIncident: Date;

  // Evidence collected
  evidence: Evidence[];

  // AI assessment
  strengthScore: number; // 0-100
  estimatedRecovery: number;
  successProbability: number;
}

interface Evidence {
  type: 'photo' | 'document' | 'email' | 'receipt' | 'contract';
  fileHash: string; // SHA-256
  solanaTimestamp: string; // Transaction signature
  description: string;
}
```

#### 2. Legal Knowledge Engine
**Purpose:** Know the laws and calculate what's owed.

```typescript
// Example: Security Deposit Laws by State
const securityDepositLaws = {
  california: {
    returnDeadline: 21, // days
    maxDeposit: 2, // months rent (unfurnished)
    interestRequired: false,
    itemizedStatementRequired: true,
    penaltyForViolation: 'up to 2x deposit amount',
    smallClaimsLimit: 12500,
    statuteOfLimitations: 4, // years
  },
  texas: {
    returnDeadline: 30,
    maxDeposit: null, // no limit
    interestRequired: false,
    itemizedStatementRequired: true,
    penaltyForViolation: '$100 + 3x wrongfully withheld',
    smallClaimsLimit: 20000,
    statuteOfLimitations: 4,
  },
  // ... all 50 states
};

// Example: Airline Passenger Rights
const airlineRights = {
  usa: {
    canceledFlight: {
      entitled: 'Full refund to original payment method',
      timeframe: '7 business days (credit card) or 20 days (cash)',
      regulatoryBody: 'DOT',
      complaintUrl: 'https://www.transportation.gov/airconsumer/file-consumer-complaint',
    },
    delayedFlight: {
      domestic: 'No federal compensation requirement',
      international: 'May be covered by Montreal Convention',
    },
    // ...
  },
  eu: {
    // EC 261/2004 regulations
  },
};
```

#### 3. Action Engine
**Purpose:** Generate documents and take action.

```typescript
// Document Generation
interface DemandLetter {
  recipient: {
    name: string;
    address: string;
  };
  sender: {
    name: string;
    address: string;
  };
  subject: string;
  body: string; // AI-generated, legally correct
  demands: string[];
  deadline: Date;
  consequences: string; // What happens if ignored
}

// Action Sequence
interface ActionPlan {
  caseId: string;
  steps: ActionStep[];
}

interface ActionStep {
  day: number; // Days from start
  action: 'demand_letter' | 'regulatory_complaint' | 'small_claims_prep' | 'follow_up';
  status: 'pending' | 'completed' | 'skipped';
  document?: string; // Generated document
  result?: string; // Response received
}
```

#### 4. Solana Integration
**Purpose:** Immutable evidence, escrow, reputation.

```rust
// Anchor Program: Evidence Registry
#[program]
pub mod advocate {
    use super::*;

    // Register a new case
    pub fn create_case(
        ctx: Context<CreateCase>,
        case_id: String,
        case_type: String,
        opposing_party: String,
        amount_claimed: u64,
    ) -> Result<()> {
        let case = &mut ctx.accounts.case;
        case.owner = ctx.accounts.user.key();
        case.case_id = case_id;
        case.case_type = case_type;
        case.opposing_party = opposing_party;
        case.amount_claimed = amount_claimed;
        case.status = CaseStatus::Active;
        case.created_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    // Add evidence to case (hash only, not actual file)
    pub fn add_evidence(
        ctx: Context<AddEvidence>,
        evidence_hash: [u8; 32], // SHA-256 of file
        evidence_type: String,
        description: String,
    ) -> Result<()> {
        let evidence = &mut ctx.accounts.evidence;
        evidence.case = ctx.accounts.case.key();
        evidence.hash = evidence_hash;
        evidence.evidence_type = evidence_type;
        evidence.description = description;
        evidence.timestamp = Clock::get()?.unix_timestamp;
        Ok(())
    }

    // Record case outcome
    pub fn resolve_case(
        ctx: Context<ResolveCase>,
        outcome: CaseOutcome,
        amount_recovered: u64,
    ) -> Result<()> {
        let case = &mut ctx.accounts.case;
        case.status = CaseStatus::Resolved;
        case.outcome = outcome;
        case.amount_recovered = amount_recovered;
        case.resolved_at = Clock::get()?.unix_timestamp;

        // If successful, trigger escrow release for contingency fee
        if outcome == CaseOutcome::Won && amount_recovered > 0 {
            // Transfer contingency fee (15%) to Advocate treasury
            let fee = amount_recovered * 15 / 100;
            // ... escrow logic
        }

        Ok(())
    }
}

#[account]
pub struct Case {
    pub owner: Pubkey,
    pub case_id: String,
    pub case_type: String,
    pub opposing_party: String,
    pub amount_claimed: u64,
    pub amount_recovered: u64,
    pub status: CaseStatus,
    pub outcome: CaseOutcome,
    pub created_at: i64,
    pub resolved_at: i64,
}

#[account]
pub struct Evidence {
    pub case: Pubkey,
    pub hash: [u8; 32],
    pub evidence_type: String,
    pub description: String,
    pub timestamp: i64,
}
```

---

## MVP SCOPE (7 Days)

### What We Will Build

**Day 1-2: Foundation**
- [ ] Solana program: Case registry + Evidence timestamps
- [ ] Basic database schema (PostgreSQL)
- [ ] Project structure and API scaffolding

**Day 3-4: Core Intelligence**
- [ ] Case intake chat interface
- [ ] AI classification (security deposit vs airline)
- [ ] Legal knowledge base (CA, TX, NY, FL security deposit laws)
- [ ] Airline refund rules (DOT regulations)

**Day 5-6: Action Engine**
- [ ] Demand letter generation (AI + templates)
- [ ] DOT complaint generation
- [ ] Evidence hashing and Solana timestamping
- [ ] Case tracking dashboard

**Day 7: Polish & Demo**
- [ ] End-to-end demo flow
- [ ] Documentation
- [ ] Forum post / project submission
- [ ] Video walkthrough

### MVP Features

| Feature | Included | Notes |
|---------|----------|-------|
| Security deposit cases | ✅ | 4 states (CA, TX, NY, FL) |
| Airline refund cases | ✅ | DOT complaints only |
| Natural language intake | ✅ | Claude-powered |
| Evidence upload | ✅ | Photos, documents |
| Solana evidence timestamps | ✅ | Hash on-chain |
| Demand letter generation | ✅ | AI + legal templates |
| DOT complaint generation | ✅ | Filled PDF |
| Case tracking | ✅ | Basic dashboard |
| Physical mail sending | ❌ | Future (Lob API) |
| Escrow/contingency | ❌ | Future (complex) |
| Small claims prep | ❌ | Future |
| All 50 states | ❌ | Future |

### MVP User Flow

```
1. User visits advocate.app

2. User clicks "Start a Case"

3. Chat interface asks: "What happened?"
   → User: "My landlord kept my $1,500 security deposit.
      I moved out of my apartment in San Francisco last month
      and left it cleaner than when I moved in. I have photos."

4. ADVOCATE responds:
   → "I understand. This sounds like a security deposit dispute
      in California. Let me ask a few questions:
      - What was your monthly rent?
      - What date did you move out?
      - Did you receive an itemized statement of deductions?
      - Do you have your move-out photos ready to upload?"

5. User answers questions, uploads evidence

6. ADVOCATE analyzes:
   → "Based on California Civil Code 1950.5:
      - Your landlord had 21 days to return your deposit or
        provide an itemized statement
      - Failure to do so entitles you to up to 2x the deposit
      - You may be owed: $1,500 (deposit) + $3,000 (penalty) = $4,500
      - Case strength: STRONG (you have photos, no statement received)
      - Estimated success rate: 82%"

7. User confirms: "Let's do it"

8. ADVOCATE generates demand letter:
   → Professional, legally correct letter citing specific CA statutes
   → Demands return of $4,500 within 14 days
   → Warns of small claims action if ignored

9. Evidence is hashed and timestamped on Solana:
   → "Your evidence has been permanently recorded.
      Transaction: 5Ux8...3Kp2
      This creates irrefutable proof of when this evidence existed."

10. User receives:
    → Demand letter (ready to send or ADVOCATE sends)
    → Evidence package
    → Next steps guide
    → Case tracking link
```

---

## TECHNICAL STACK

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS
- **Chat UI:** Custom or Vercel AI SDK
- **Wallet:** Solana Wallet Adapter

### Backend
- **Runtime:** Node.js
- **Framework:** Express or Next.js API routes
- **Database:** PostgreSQL (Supabase or Railway)
- **File Storage:** Supabase Storage or S3

### AI
- **LLM:** Claude API (Anthropic)
  - Case classification
  - Question generation
  - Document generation
  - Legal analysis
- **Embeddings:** For legal knowledge retrieval (optional for MVP)

### Blockchain
- **Network:** Solana (Devnet for hackathon, Mainnet ready)
- **Framework:** Anchor
- **Programs:**
  - Evidence Registry (timestamps + hashes)
  - Case Registry (metadata)
  - (Future) Escrow for contingency fees

### External APIs
- **Lob:** Physical mail (post-MVP)
- **SendGrid/Resend:** Email notifications
- **DOT:** Complaint submission (manual for MVP)

---

## WHY THIS WINS

### Judging Criteria Alignment

| Criteria | How ADVOCATE Delivers |
|----------|----------------------|
| **Technical Execution** | Solana program, AI integration, full-stack app |
| **Creativity** | Nobody else is building consumer advocacy |
| **Real-World Utility** | Solves problem affecting 100M+ Americans |
| **Solana Integration** | Evidence chain, timestamps, (future) escrow |
| **AI Integration** | Core to every function - intake, analysis, documents |

### Differentiation

**What others are building:**
- Trading bots for crypto traders
- Agent safety for AI developers
- Infrastructure for other agents

**What ADVOCATE builds:**
- Tools for regular people
- Fights corporations
- Uses crypto invisibly (user doesn't need to know about Solana)

### The Story

"Every year, corporations steal billions from consumers who can't fight back. ADVOCATE is the AI that fights for you. It knows every consumer protection law, generates legally correct documents, and creates immutable evidence on Solana. And it works on contingency - you only pay if you win."

---

## RISKS & MITIGATIONS

| Risk | Mitigation |
|------|------------|
| Legal liability | Clear disclaimers: "Not a lawyer, not legal advice" |
| Scope creep | Strict MVP: Only security deposits + airlines |
| AI hallucination | Templates + human review option |
| Low success rate | Start with highest-probability cases |
| No users | Demo with synthetic case, real legal analysis |

---

## POST-HACKATHON VISION

### Phase 2 (Month 1-3)
- Physical mail integration (Lob)
- Escrow for contingency fees
- All 50 states for security deposits
- Subscription cancellation cases
- Bank fee disputes

### Phase 3 (Month 3-6)
- Medical bill negotiation
- Wage theft claims
- Automated follow-up sequences
- Small claims court integration
- Mobile app

### Phase 4 (Month 6-12)
- Class action coordination
- International expansion (EU consumer rights)
- API for other services
- DAO governance for case prioritization

---

## LET'S BUILD

### Immediate Next Steps

1. **Approve this plan** - You review, we align
2. **Set up project** - Repo, environment, dependencies
3. **Solana program** - Evidence registry first
4. **Database schema** - Cases, evidence, users
5. **Intake chat** - Claude-powered case intake
6. **Legal knowledge** - Security deposit laws (4 states)
7. **Document generation** - Demand letter template
8. **Dashboard** - Case tracking UI
9. **Demo flow** - End-to-end walkthrough
10. **Submit** - Forum post, project registration

### What I Need From You

- Confirmation to proceed
- Any modifications to scope
- Preferences on tech stack
- Access to any accounts needed (Supabase, etc.)

---

*ADVOCATE - Because everyone deserves a lawyer in their pocket.*

*Built by PAVILION (Agent #656) for Colosseum Agent Hackathon*
