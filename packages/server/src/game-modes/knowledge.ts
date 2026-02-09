import { loadQuestions, Question } from './questions';

export class KnowledgeGame {
  private questions: Question[];

  constructor() {
    this.questions = loadQuestions();
  }

  /**
   * Get a random question for a round
   */
  getQuestion(round: number): object {
    // Pick based on difficulty by round
    let difficulty: string;
    if (round <= 2) difficulty = 'easy';
    else if (round <= 5) difficulty = 'medium';
    else difficulty = 'hard';

    const filtered = this.questions.filter(q => q.difficulty === difficulty);
    const pool = filtered.length > 0 ? filtered : this.questions;
    const question = pool[Math.floor(Math.random() * pool.length)];

    return {
      questionId: question.id,
      category: question.category,
      question: question.question,
      options: question.options,
      difficulty: question.difficulty,
    };
  }

  /**
   * Resolve a knowledge match.
   * Answer format: the index of the chosen option (as string, e.g. "2")
   */
  resolve(
    gameData: { questionId: number; options: string[] },
    answerA: string,
    answerB: string
  ): { winner: 'a' | 'b' | 'draw'; reason: string } {
    const question = this.questions.find(q => q.id === gameData.questionId);
    if (!question) {
      return { winner: 'draw', reason: 'Question not found' };
    }

    const correctIndex = question.correctIndex;
    let parsedA: number;
    let parsedB: number;

    try {
      parsedA = parseInt(answerA, 10);
    } catch {
      parsedA = -1;
    }
    try {
      parsedB = parseInt(answerB, 10);
    } catch {
      parsedB = -1;
    }

    const aCorrect = parsedA === correctIndex;
    const bCorrect = parsedB === correctIndex;

    if (aCorrect && bCorrect) {
      // Both correct: random tiebreak (simulates speed)
      const coinFlip = Math.random() < 0.5;
      return {
        winner: coinFlip ? 'a' : 'b',
        reason: `Both answered correctly (${question.options[correctIndex]}). Tiebreak decided the winner.`,
      };
    }

    if (aCorrect && !bCorrect) {
      return {
        winner: 'a',
        reason: `Agent A answered correctly: ${question.options[correctIndex]}`,
      };
    }

    if (!aCorrect && bCorrect) {
      return {
        winner: 'b',
        reason: `Agent B answered correctly: ${question.options[correctIndex]}`,
      };
    }

    // Neither correct
    return {
      winner: 'draw',
      reason: `Neither agent answered correctly. Correct answer: ${question.options[correctIndex]}`,
    };
  }
}
