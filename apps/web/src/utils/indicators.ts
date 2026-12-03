export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LinePoint {
  time: any;
  value: number;
}

/**
 * Calculates Simple Moving Average (SMA)
 */
export function calculateSMA(data: CandleData[], period: number): LinePoint[] {
  const result: LinePoint[] = [];
  if (data.length < period) return result;

  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i].close;
  }
  result.push({ time: data[period - 1].time, value: roundNumber(sum / period, 5) });

  for (let i = period; i < data.length; i++) {
    sum += data[i].close - data[i - period].close;
    result.push({ time: data[i].time, value: roundNumber(sum / period, 5) });
  }

  return result;
}

/**
 * Calculates Exponential Moving Average (EMA)
 */
export function calculateEMA(data: CandleData[], period: number): LinePoint[] {
  const result: LinePoint[] = [];
  if (data.length < period) return result;

  const k = 2 / (period + 1);
  let ema = 0;

  // First EMA is SMA
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i].close;
  }
  ema = sum / period;
  result.push({ time: data[period - 1].time, value: roundNumber(ema, 5) });

  for (let i = period; i < data.length; i++) {
    ema = (data[i].close * k) + (ema * (1 - k));
    result.push({ time: data[i].time, value: roundNumber(ema, 5) });
  }

  return result;
}

/**
 * Calculates Bollinger Bands (Upper, Middle, Lower)
 */
export function calculateBollingerBands(
  data: CandleData[],
  period: number = 20,
  stdDevMultiplier: number = 2
): {
  upper: LinePoint[];
  middle: LinePoint[];
  lower: LinePoint[];
} {
  const upper: LinePoint[] = [];
  const middle: LinePoint[] = [];
  const lower: LinePoint[] = [];

  if (data.length < period) return { upper, middle, lower };

  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1);
    const mean = slice.reduce((acc, c) => acc + c.close, 0) / period;
    const variance = slice.reduce((acc, c) => acc + Math.pow(c.close - mean, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    const time = data[i].time;
    middle.push({ time, value: roundNumber(mean, 5) });
    upper.push({ time, value: roundNumber(mean + stdDevMultiplier * stdDev, 5) });
    lower.push({ time, value: roundNumber(mean - stdDevMultiplier * stdDev, 5) });
  }

  return { upper, middle, lower };
}

/**
 * Calculates Relative Strength Index (RSI)
 */
export function calculateRSI(data: CandleData[], period: number = 14): LinePoint[] {
  const result: LinePoint[] = [];
  if (data.length <= period) return result;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = data[i].close - data[i - 1].close;
    if (change >= 0) gains += change;
    else losses += Math.abs(change);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  let rsi = 100 - (100 / (1 + rs));
  result.push({ time: data[period].time, value: roundNumber(rsi, 2) });

  for (let i = period + 1; i < data.length; i++) {
    const change = data[i].close - data[i - 1].close;
    const gain = change >= 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi = 100 - (100 / (1 + rs));
    result.push({ time: data[i].time, value: roundNumber(rsi, 2) });
  }

  return result;
}

/**
 * Calculates Moving Average Convergence Divergence (MACD)
 */
export function calculateMACD(
  data: CandleData[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): {
  macdLine: LinePoint[];
  signalLine: LinePoint[];
  histogram: Array<{ time: any; value: number; color: string }>;
} {
  const macdLine: LinePoint[] = [];
  const signalLine: LinePoint[] = [];
  const histogram: Array<{ time: any; value: number; color: string }> = [];

  if (data.length < slowPeriod + signalPeriod) return { macdLine, signalLine, histogram };

  const fastEMA = calculateEMA(data, fastPeriod);
  const slowEMA = calculateEMA(data, slowPeriod);

  // Align slow and fast EMA by timestamp
  const slowMap = new Map<number, number>(slowEMA.map((p) => [p.time, p.value]));
  const macdValues: Array<{ time: number; value: number }> = [];

  for (const fast of fastEMA) {
    if (slowMap.has(fast.time)) {
      const slowVal = slowMap.get(fast.time)!;
      const val = fast.value - slowVal;
      macdValues.push({ time: fast.time, value: val });
      macdLine.push({ time: fast.time, value: roundNumber(val, 5) });
    }
  }

  // Signal line is EMA(signalPeriod) of MACD values
  if (macdValues.length < signalPeriod) return { macdLine, signalLine, histogram };

  const k = 2 / (signalPeriod + 1);
  let sum = 0;
  for (let i = 0; i < signalPeriod; i++) {
    sum += macdValues[i].value;
  }
  let signalEMA = sum / signalPeriod;
  signalLine.push({ time: macdValues[signalPeriod - 1].time, value: roundNumber(signalEMA, 5) });

  for (let i = signalPeriod; i < macdValues.length; i++) {
    signalEMA = (macdValues[i].value * k) + (signalEMA * (1 - k));
    const time = macdValues[i].time;
    const roundedSignal = roundNumber(signalEMA, 5);
    const hist = roundNumber(macdValues[i].value - roundedSignal, 5);

    signalLine.push({ time, value: roundedSignal });
    histogram.push({
      time,
      value: hist,
      color: hist >= 0 ? '#22c55e' : '#ef4444'
    });
  }

  return { macdLine, signalLine, histogram };
}

function roundNumber(num: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}

