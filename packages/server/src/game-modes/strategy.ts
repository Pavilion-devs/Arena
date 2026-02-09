export class StrategyGame {
  /**
   * Get the game setup for Prisoner's Dilemma
   */
  getGameSetup(): object {
    return {
      type: 'prisoners_dilemma',
      rounds: 5,
      description: 'Submit an array of 5 choices: "cooperate" or "defect" for each round.',
      payoff_matrix: {
        both_cooperate: { a: 3, b: 3 },
        both_defect: { a: 1, b: 1 },
        a_defects_b_cooperates: { a: 5, b: 0 },
        a_cooperates_b_defects: { a: 0, b: 5 },
      },
      example_answer: ['cooperate', 'defect', 'cooperate', 'cooperate', 'defect'],
    };
  }

  /**
   * Resolve a strategy match.
   * Answer format: JSON array of 5 choices: ["cooperate", "defect", ...]
   */
  resolve(
    answerA: string,
    answerB: string
  ): { winner: 'a' | 'b' | 'draw'; reason: string } {
    let movesA: string[];
    let movesB: string[];

    try {
      movesA = JSON.parse(answerA);
      if (!Array.isArray(movesA)) movesA = [];
    } catch {
      movesA = [];
    }

    try {
      movesB = JSON.parse(answerB);
      if (!Array.isArray(movesB)) movesB = [];
    } catch {
      movesB = [];
    }

    // Pad to 5 rounds with 'cooperate' as default
    while (movesA.length < 5) movesA.push('cooperate');
    while (movesB.length < 5) movesB.push('cooperate');

    // Normalize
    movesA = movesA.slice(0, 5).map(m => {
      const lower = String(m).toLowerCase();
      return lower === 'defect' ? 'defect' : 'cooperate';
    });
    movesB = movesB.slice(0, 5).map(m => {
      const lower = String(m).toLowerCase();
      return lower === 'defect' ? 'defect' : 'cooperate';
    });

    let scoreA = 0;
    let scoreB = 0;
    const roundResults: string[] = [];

    for (let i = 0; i < 5; i++) {
      const a = movesA[i];
      const b = movesB[i];

      if (a === 'cooperate' && b === 'cooperate') {
        scoreA += 3;
        scoreB += 3;
        roundResults.push(`R${i + 1}: Both cooperated (3,3)`);
      } else if (a === 'defect' && b === 'defect') {
        scoreA += 1;
        scoreB += 1;
        roundResults.push(`R${i + 1}: Both defected (1,1)`);
      } else if (a === 'defect' && b === 'cooperate') {
        scoreA += 5;
        scoreB += 0;
        roundResults.push(`R${i + 1}: A defected, B cooperated (5,0)`);
      } else {
        scoreA += 0;
        scoreB += 5;
        roundResults.push(`R${i + 1}: A cooperated, B defected (0,5)`);
      }
    }

    const summary = `Score: A=${scoreA}, B=${scoreB}. ${roundResults.join('. ')}`;

    if (scoreA > scoreB) {
      return { winner: 'a', reason: summary };
    } else if (scoreB > scoreA) {
      return { winner: 'b', reason: summary };
    } else {
      return { winner: 'draw', reason: `Tie! ${summary}` };
    }
  }
}
