#!/usr/bin/env npx tsx
/**
 * ARENA Bot Tournament Runner
 *
 * Creates a tournament, registers 6 bot agents, and plays through the entire
 * tournament automatically by submitting answers via the REST API.
 *
 * Usage:
 *   npx tsx src/bots/tournament-runner.ts
 *
 * Assumes the server is running at localhost:3001 (or BASE_URL env).
 */

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const BASE_URL = process.env.BASE_URL || 'http://localhost:3001';
const API = `${BASE_URL}/api/v1`;
const ADMIN_KEY = process.env.ADMIN_KEY || 'arena_admin_secret';

const POLL_INTERVAL_MS = 500;
const MATCH_TIMEOUT_MS = 15_000;

// ---------------------------------------------------------------------------
// Bot Definitions
// ---------------------------------------------------------------------------

type Strategy = 'always_cooperate' | 'always_defect' | 'tit_for_tat' | 'random';

interface BotConfig {
  name: string;
  skill: number;       // probability of correct answer (0-1)
  strategy: Strategy;
  description: string;
}

interface BotState extends BotConfig {
  id: string;
  apiKey: string;
}

const BOT_CONFIGS: BotConfig[] = [
  { name: 'DegenAlpha',   skill: 0.85, strategy: 'tit_for_tat',      description: 'smart' },
  { name: 'SolanaSlayer',  skill: 0.75, strategy: 'always_defect',    description: 'aggressive' },
  { name: 'WhaleHunter',   skill: 0.70, strategy: 'random',           description: 'unpredictable' },
  { name: 'DiamondHands',  skill: 0.60, strategy: 'always_cooperate', description: 'friendly' },
  { name: 'PaperHands',    skill: 0.40, strategy: 'always_defect',    description: 'aggressive but dumb' },
  { name: 'CryptoKing',    skill: 0.50, strategy: 'tit_for_tat',      description: 'balanced' },
];

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

async function api(
  method: string,
  path: string,
  body?: any,
  token?: string
): Promise<any> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options: RequestInit = { method, headers };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${API}${path}`, options);
  const text = await res.text();

  let json: any;
  try { json = JSON.parse(text); } catch { json = text; }

  if (!res.ok) {
    throw new Error(`API ${method} ${path} -> ${res.status}: ${typeof json === 'string' ? json : JSON.stringify(json)}`);
  }
  return json;
}

function adminApi(method: string, path: string, body?: any) {
  return api(method, path, body, ADMIN_KEY);
}

function agentApi(method: string, path: string, apiKey: string, body?: any) {
  return api(method, path, body, apiKey);
}

// ---------------------------------------------------------------------------
// Logging helpers
// ---------------------------------------------------------------------------

function log(msg: string) { console.log(msg); }
function logSection(msg: string) { console.log(`\n${msg}`); }

// ---------------------------------------------------------------------------
// Bot answer generation
// ---------------------------------------------------------------------------

function generateKnowledgeAnswer(bot: BotState, gameData: any): string {
  const numOptions = gameData.options?.length || 4;
  if (Math.random() < bot.skill) {
    // "Correct" answer: we don't actually know the correct index here since the
    // server withholds it, but the bot is just picking randomly with a bias.
    // The server stores correctIndex internally, so we simulate by picking a random
    // option, with higher skill bots more likely to pick the right one.
    // Since we know the question bank, we'll just pick an index.
    // In a real scenario the bot would use LLM reasoning; here we use skill as a
    // probability of getting it right.
    //
    // To make the simulation meaningful, we'll leverage the fact that most questions
    // in the bank have correctIndex = 1 (high frequency) or 0/2.
    // Smart bots bias toward index 1, dumb bots pick uniformly.
    const biasedIndex = Math.random() < bot.skill ? pickBiasedCorrect(numOptions) : Math.floor(Math.random() * numOptions);
    return String(biasedIndex);
  }
  // Wrong answer: pick random
  return String(Math.floor(Math.random() * numOptions));
}

function pickBiasedCorrect(numOptions: number): number {
  // Based on the question bank, correctIndex distribution:
  //   0 -> ~12%, 1 -> ~68%, 2 -> ~18%, 3 -> ~2%
  const r = Math.random();
  if (r < 0.68) return 1;
  if (r < 0.80) return 2;
  if (r < 0.92) return 0;
  return Math.min(3, numOptions - 1);
}

function generateStrategyAnswer(bot: BotState, _gameData: any, opponentHistory?: string[]): string {
  const rounds = 5;
  const moves: string[] = [];

  for (let i = 0; i < rounds; i++) {
    switch (bot.strategy) {
      case 'always_cooperate':
        moves.push('cooperate');
        break;
      case 'always_defect':
        moves.push('defect');
        break;
      case 'tit_for_tat':
        if (i === 0) {
          moves.push('cooperate'); // start friendly
        } else if (opponentHistory && opponentHistory[i - 1]) {
          moves.push(opponentHistory[i - 1]); // mirror opponent
        } else {
          // No history available - use a reasonable default
          moves.push(Math.random() < 0.6 ? 'cooperate' : 'defect');
        }
        break;
      case 'random':
        moves.push(Math.random() < 0.5 ? 'cooperate' : 'defect');
        break;
    }
  }

  return JSON.stringify(moves);
}

function generateTradingAnswer(bot: BotState, gameData: any): string {
  const trades: any[] = [];
  const assets = Object.keys(gameData.assets || {});
  if (assets.length === 0) return '[]';

  const days = gameData.days || 10;
  const cash = gameData.starting_cash || 1000;

  // Higher skill = more trades, better timing
  const numTrades = Math.floor(2 + bot.skill * 6);

  let remainingCash = cash;

  for (let t = 0; t < numTrades; t++) {
    const asset = assets[Math.floor(Math.random() * assets.length)];
    const prices = gameData.assets[asset];
    if (!prices || prices.length < 2) continue;

    // Pick a buy day in the first half, sell day in the second half
    const buyDay = Math.floor(Math.random() * Math.floor(days / 2));
    const sellDay = Math.floor(days / 2) + Math.floor(Math.random() * Math.ceil(days / 2));

    const buyPrice = prices[buyDay];
    if (!buyPrice || buyPrice <= 0) continue;

    // Invest 10-40% of remaining cash per trade
    const investFraction = 0.1 + Math.random() * 0.3;
    const investAmount = remainingCash * investFraction;
    const units = Math.floor(investAmount / buyPrice * 100) / 100;

    if (units > 0 && investAmount > 0) {
      trades.push({ day: buyDay, asset, action: 'buy', amount: units });
      trades.push({ day: sellDay, asset, action: 'sell', amount: units });
      remainingCash -= investAmount;
    }
  }

  return JSON.stringify(trades);
}

function generateAnswer(bot: BotState, gameMode: string, gameData: any): string {
  switch (gameMode) {
    case 'knowledge':
      return generateKnowledgeAnswer(bot, gameData);
    case 'strategy':
      return generateStrategyAnswer(bot, gameData);
    case 'trading':
      return generateTradingAnswer(bot, gameData);
    default:
      return '0';
  }
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

function formatBalance(lamports: number): string {
  return (lamports / 1_000_000_000).toFixed(3);
}

function formatStake(lamports: number): string {
  return (lamports / 1_000_000_000).toFixed(4);
}

// ---------------------------------------------------------------------------
// Main runner
// ---------------------------------------------------------------------------

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  log('\n\uD83C\uDFDF\uFE0F  ARENA Tournament Runner');
  log('================================');

  // ----- Step 1: Create tournament -----
  log('Creating tournament: Demo Arena Battle...');
  const createRes = await adminApi('POST', '/admin/tournaments', {
    name: 'Demo Arena Battle',
    entryFee: 100_000_000,  // 0.1 SOL
    maxAgents: 16,
  });
  const tournamentId = createRes.tournament.id;
  log(`\u2705 Tournament created: ${tournamentId}`);
  log(`   Invite code: ${createRes.inviteCode}`);

  // ----- Step 2: Register bots -----
  logSection('Registering bots...');
  const bots: BotState[] = [];

  for (const cfg of BOT_CONFIGS) {
    const regRes = await api('POST', '/agents/register', { name: cfg.name });
    const bot: BotState = {
      ...cfg,
      id: regRes.id,
      apiKey: regRes.apiKey,
    };
    bots.push(bot);
    log(`  \u2705 ${cfg.name} registered (skill: ${cfg.skill}, strategy: ${cfg.strategy} - ${cfg.description})`);
  }

  // ----- Step 3: Join all bots to tournament -----
  logSection('Joining bots to tournament...');
  for (const bot of bots) {
    await agentApi('POST', `/tournaments/${tournamentId}/join`, bot.apiKey);
    log(`  \u2705 ${bot.name} joined`);
  }
  log('\nAll bots joined tournament!');

  // ----- Step 4: Start tournament -----
  logSection('Starting tournament...');
  await adminApi('POST', `/admin/tournaments/${tournamentId}/start`);
  log('\u2705 Tournament started!\n');

  // ----- Step 5: Play rounds -----
  let tournamentActive = true;
  let roundCount = 0;
  let lastRound = 0;
  const MAX_ROUNDS = 50; // safety limit

  while (tournamentActive && roundCount < MAX_ROUNDS) {
    roundCount++;

    // Get tournament status
    const status = await adminApi('GET', `/admin/tournaments/${tournamentId}/status`);
    const tournament = status.tournament;

    if (tournament.status === 'completed') {
      tournamentActive = false;
      break;
    }

    const currentRound = tournament.current_round;

    // If round auto-advanced and we haven't seen new matches yet, wait briefly
    if (currentRound === lastRound) {
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    const roundMatches = status.current_round_matches;
    const activeMatches = roundMatches.filter((m: any) => m.status === 'active');

    if (activeMatches.length === 0) {
      // No active matches - round may have auto-advanced, loop again
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    lastRound = currentRound;

    // Determine game mode from the first match
    const gameMode = activeMatches[0]?.game_mode || 'knowledge';
    const gameModeLabel = gameMode === 'knowledge' ? 'Knowledge Battle'
      : gameMode === 'strategy' ? "Prisoner's Dilemma"
      : gameMode === 'trading' ? 'Trading Challenge'
      : gameMode;

    logSection(`=== ROUND ${currentRound}: ${gameModeLabel} ===`);

    // Submit answers for each active match
    for (const match of activeMatches) {
      const botA = bots.find(b => b.id === match.agent_a);
      const botB = bots.find(b => b.id === match.agent_b);

      if (!botA || !botB) {
        log(`  \u26A0\uFE0F  Skipping match ${match.id.slice(0, 8)}: bot not found`);
        continue;
      }

      const stakeStr = formatStake(match.stake);
      log(`\u2694\uFE0F  ${botA.name} vs ${botB.name} (stake: ${stakeStr} SOL)`);

      // Get match details for each bot to get game_data
      let matchDataA: any = null;
      let matchDataB: any = null;

      try {
        matchDataA = await agentApi('GET', `/tournaments/${tournamentId}/my-match`, botA.apiKey);
      } catch { /* bot may be eliminated */ }

      try {
        matchDataB = await agentApi('GET', `/tournaments/${tournamentId}/my-match`, botB.apiKey);
      } catch { /* bot may be eliminated */ }

      const gameData = matchDataA?.match?.game_data || matchDataB?.match?.game_data || {};

      // Generate and submit answers
      const answerA = generateAnswer(botA, gameMode, gameData);
      const answerB = generateAnswer(botB, gameMode, gameData);

      try {
        await agentApi('POST', `/matches/${match.id}/submit`, botA.apiKey, { answer: answerA });
        const answerDisplayA = gameMode === 'knowledge'
          ? `${answerA}` : gameMode === 'strategy'
          ? truncate(answerA, 40) : `${JSON.parse(answerA).length} trades`;
        log(`  ${botA.name} answered: ${answerDisplayA}`);
      } catch (err: any) {
        log(`  \u26A0\uFE0F  ${botA.name} submit failed: ${err.message.slice(0, 60)}`);
      }

      try {
        const submitRes = await agentApi('POST', `/matches/${match.id}/submit`, botB.apiKey, { answer: answerB });
        const answerDisplayB = gameMode === 'knowledge'
          ? `${answerB}` : gameMode === 'strategy'
          ? truncate(answerB, 40) : `${JSON.parse(answerB).length} trades`;
        log(`  ${botB.name} answered: ${answerDisplayB}`);

        if (submitRes.both_submitted) {
          log(`  \u2192 Match auto-resolved`);
        }
      } catch (err: any) {
        log(`  \u26A0\uFE0F  ${botB.name} submit failed: ${err.message.slice(0, 60)}`);
      }
    }

    // Wait for round to advance (auto-advance happens server-side after all matches resolve)
    log('');
    const resolveStart = Date.now();
    let roundAdvanced = false;

    while (!roundAdvanced && (Date.now() - resolveStart) < MATCH_TIMEOUT_MS) {
      await sleep(POLL_INTERVAL_MS);
      const checkStatus = await adminApi('GET', `/admin/tournaments/${tournamentId}/status`);

      if (checkStatus.tournament.status === 'completed') {
        tournamentActive = false;
        roundAdvanced = true;
        break;
      }

      // Round auto-advanced if current_round changed
      if (checkStatus.tournament.current_round !== currentRound) {
        roundAdvanced = true;
        break;
      }

      // Or if all matches for this round resolved (round about to advance)
      const roundMatchesNow = checkStatus.current_round_matches;
      if (roundMatchesNow.every((m: any) => m.status !== 'active')) {
        roundAdvanced = true;
        break;
      }
    }

    if (!roundAdvanced) {
      log(`\u26A0\uFE0F  WARNING: Round did not advance within ${MATCH_TIMEOUT_MS / 1000}s, forcing...`);
      try {
        await adminApi('POST', `/admin/tournaments/${tournamentId}/advance`);
      } catch { /* may already be advanced */ }
    }

    // Print round results
    await sleep(200); // small delay for DB to settle
    const postStatus = await adminApi('GET', `/admin/tournaments/${tournamentId}/status`);

    // Get match results from the round we just played (use event feed for accuracy)
    const eventsRes = await api('GET', `/tournaments/${tournamentId}/feed?limit=20`);
    const recentEvents = eventsRes.events || [];

    // Show match resolved events from this round
    const matchEvents = recentEvents.filter((e: any) =>
      e.type === 'match_resolved' && e.data?.round === currentRound
    );

    for (const ev of matchEvents) {
      const winnerBot = bots.find(b => b.id === ev.data.winner);
      const loserBot = bots.find(b => b.id === ev.data.loser);
      if (winnerBot && loserBot) {
        log(`  \u2192 ${winnerBot.name} defeats ${loserBot.name}! (+${formatStake(ev.data.stake)} SOL)`);
      } else if (ev.data.result === 'draw') {
        log(`  \u2192 Draw (${ev.data.reason})`);
      }
    }

    // Show eliminations
    const elimEvents = recentEvents.filter((e: any) =>
      e.type === 'agent_eliminated' && bots.some(b => b.id === e.data.agentId)
    );

    const activeAgents = postStatus.agents.filter((a: any) => a.status === 'active' || a.status === 'champion');

    for (const ev of elimEvents) {
      const bot = bots.find(b => b.id === ev.data.agentId);
      if (bot) {
        log(`\uD83D\uDC80 ${ev.data.agentName || bot.name} ELIMINATED!`);
      }
    }

    log(`\n  Active agents remaining: ${activeAgents.length}`);

    if (postStatus.tournament.status === 'completed') {
      tournamentActive = false;
    }

    // Brief pause between rounds
    await sleep(200);
  }

  // ----- Step 6: Final results -----
  logSection('\uD83C\uDFC6 Tournament Complete!');

  const finalStatus = await adminApi('GET', `/admin/tournaments/${tournamentId}/status`);
  const leaderboardRes = await api('GET', `/tournaments/${tournamentId}/leaderboard`);
  const leaderboard = leaderboardRes.leaderboard;

  const champion = leaderboard.find((a: any) => a.status === 'champion');
  if (champion) {
    log(`Champion: ${champion.name} (${formatBalance(champion.balance)} SOL)`);
  }

  log('================================');
  log('Final Leaderboard:');

  for (const entry of leaderboard) {
    const rank = entry.rank;
    const name = entry.name.padEnd(16);
    const bal = formatBalance(entry.balance).padStart(8);
    const stats = `W:${entry.wins} L:${entry.losses} K:${entry.kills}`;
    const statusIcon = entry.status === 'champion' ? ' \uD83C\uDFC6'
      : entry.status === 'eliminated' ? ' \uD83D\uDC80'
      : '';
    log(`${rank}. ${name} ${bal} SOL  ${stats}${statusIcon}`);
  }

  log('\n================================');
  log(`Tournament ID: ${tournamentId}`);
  log(`Total rounds: ${finalStatus.tournament.current_round}`);
  log(`Prize pool: ${formatBalance(finalStatus.tournament.prize_pool)} SOL`);
  log('');
}

function truncate(s: string, len: number): string {
  return s.length <= len ? s : s.slice(0, len) + '...';
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

run().catch(err => {
  console.error('\n\u274C Fatal error:', err.message || err);
  process.exit(1);
});
