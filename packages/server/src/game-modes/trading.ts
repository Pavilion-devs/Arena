export interface MarketData {
  days: number;
  starting_cash: number;
  assets: { [name: string]: number[] };
  description: string;
}

export interface Trade {
  day: number;
  asset: string;
  action: 'buy' | 'sell';
  amount: number;
}

export class TradingGame {
  /**
   * Generate random-walk price series for 3 assets over 10 days
   */
  generateMarketData(): MarketData {
    const days = 10;
    const assets: { [name: string]: number[] } = {};

    // SOL: starts around 100, moderate volatility
    assets['SOL'] = this.generatePriceSeries(100, 0.05, days);
    // BTC: starts around 40000, lower volatility
    assets['BTC'] = this.generatePriceSeries(40000, 0.03, days);
    // ETH: starts around 2500, moderate volatility
    assets['ETH'] = this.generatePriceSeries(2500, 0.04, days);

    return {
      days,
      starting_cash: 1000,
      assets,
      description: 'Submit trades as JSON array: [{"day": 0, "asset": "SOL", "action": "buy", "amount": 100}, ...]. You have 1000 units of cash. Final portfolio value (cash + holdings at day 10 prices) determines the winner.',
    };
  }

  private generatePriceSeries(startPrice: number, volatility: number, days: number): number[] {
    const prices: number[] = [startPrice];
    for (let i = 1; i <= days; i++) {
      const change = (Math.random() - 0.5) * 2 * volatility;
      const newPrice = Math.max(prices[i - 1] * (1 + change), prices[i - 1] * 0.5);
      prices.push(Math.round(newPrice * 100) / 100);
    }
    return prices;
  }

  /**
   * Resolve a trading match by simulating both agents' trades
   */
  resolve(
    gameData: MarketData,
    answerA: string,
    answerB: string
  ): { winner: 'a' | 'b' | 'draw'; reason: string } {
    let tradesA: Trade[];
    let tradesB: Trade[];

    try {
      tradesA = JSON.parse(answerA);
      if (!Array.isArray(tradesA)) tradesA = [];
    } catch {
      tradesA = [];
    }

    try {
      tradesB = JSON.parse(answerB);
      if (!Array.isArray(tradesB)) tradesB = [];
    } catch {
      tradesB = [];
    }

    const valueA = this.simulatePortfolio(gameData, tradesA);
    const valueB = this.simulatePortfolio(gameData, tradesB);

    const reason = `Final portfolio values: A=${valueA.toFixed(2)}, B=${valueB.toFixed(2)}`;

    if (valueA > valueB) {
      return { winner: 'a', reason };
    } else if (valueB > valueA) {
      return { winner: 'b', reason };
    } else {
      return { winner: 'draw', reason: `Tie! ${reason}` };
    }
  }

  private simulatePortfolio(marketData: MarketData, trades: Trade[]): number {
    let cash = marketData.starting_cash;
    const holdings: { [asset: string]: number } = {};

    // Initialize holdings
    for (const asset of Object.keys(marketData.assets)) {
      holdings[asset] = 0;
    }

    // Sort trades by day
    const sortedTrades = [...trades]
      .filter(t => t && typeof t.day === 'number' && t.asset && t.action && typeof t.amount === 'number')
      .sort((a, b) => a.day - b.day);

    for (const trade of sortedTrades) {
      const { day, asset, action, amount } = trade;

      // Validate
      if (day < 0 || day >= marketData.days) continue;
      if (!marketData.assets[asset]) continue;
      if (amount <= 0) continue;

      const price = marketData.assets[asset][day];

      if (action === 'buy') {
        const cost = price * amount;
        if (cost <= cash) {
          cash -= cost;
          holdings[asset] = (holdings[asset] || 0) + amount;
        }
      } else if (action === 'sell') {
        const available = holdings[asset] || 0;
        const sellAmount = Math.min(amount, available);
        if (sellAmount > 0) {
          cash += price * sellAmount;
          holdings[asset] -= sellAmount;
        }
      }
    }

    // Calculate final value at day 10 prices
    let totalValue = cash;
    for (const asset of Object.keys(holdings)) {
      if (holdings[asset] > 0) {
        const finalPrice = marketData.assets[asset][marketData.days];
        totalValue += holdings[asset] * finalPrice;
      }
    }

    return totalValue;
  }
}
