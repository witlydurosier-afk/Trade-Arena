import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  IChartApi,
  ISeriesApi,
  IPriceLine
} from 'lightweight-charts';
import { api } from '@/services/api';
import {
  CandleData,
  calculateSMA,
  calculateEMA,
  calculateBollingerBands,
  calculateRSI,
  calculateMACD
} from '@/utils/indicators';
import {
  TrendingUp,
  Activity,
  Layers,
  Maximize2,
  Trash2,
  RotateCcw,
  Sliders,
  Eye,
  EyeOff,
  PenTool,
  Minus,
  Check,
  ChevronDown
} from 'lucide-react';
import { Position } from '@/types';

interface TradingViewChartProps {
  symbol: string;
  currentQuote?: { bid: number; ask: number; spread: number };
  openPositions?: Position[];
  onSelectPrice?: (price: number) => void;
}

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1D';
export type ChartType = 'candlestick' | 'line' | 'area';
export type DrawingMode = 'none' | 'trendline' | 'horizontal';

interface HorizontalLine {
  id: string;
  price: number;
  label: string;
  color: string;
  priceLineRef?: IPriceLine;
}

interface Trendline {
  id: string;
  p1: { time: number; price: number };
  p2: { time: number; price: number };
  color: string;
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  symbol,
  currentQuote,
  openPositions = [],
  onSelectPrice
}) => {
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const emaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbUpperRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbMiddleRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbLowerRef = useRef<ISeriesApi<'Line'> | null>(null);

  // Position lines
  const positionLinesRef = useRef<IPriceLine[]>([]);
  // User horizontal lines refs
  const userHLineMapRef = useRef<Map<string, IPriceLine>>(new Map());

  const [timeframe, setTimeframe] = useState<Timeframe>('1m');
  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [candles, setCandles] = useState<CandleData[]>([]);
  const [loadingCandles, setLoadingCandles] = useState<boolean>(true);

  // Indicator toggles
  const [indicators, setIndicators] = useState({
    sma: true,
    ema: false,
    bollinger: false,
    rsi: true,
    macd: false,
    volume: true
  });
  const [indicatorMenuOpen, setIndicatorMenuOpen] = useState(false);

  // Drawing tools state
  const [drawingMode, setDrawingMode] = useState<DrawingMode>('none');
  const [horizontalLines, setHorizontalLines] = useState<HorizontalLine[]>([]);
  const [trendlines, setTrendlines] = useState<Trendline[]>([]);
  const [trendlineDraft, setTrendlineDraft] = useState<{
    p1: { time: number; price: number };
    currentCoord?: { x: number; y: number };
  } | null>(null);

  // SVG Trendline rendering coordinates
  const [renderedTrendlines, setRenderedTrendlines] = useState<
    Array<{ id: string; x1: number; y1: number; x2: number; y2: number; color: string }>
  >([]);

  // RSI and MACD latest values for mini-panels
  const [latestRsi, setLatestRsi] = useState<number | null>(null);
  const [latestMacd, setLatestMacd] = useState<{ macd: number; signal: number; hist: number } | null>(null);

  // Timeframe duration in seconds
  const getTfSeconds = (tf: Timeframe): number => {
    switch (tf) {
      case '1m': return 60;
      case '5m': return 300;
      case '15m': return 900;
      case '1h': return 3600;
      case '4h': return 14400;
      case '1D': return 86400;
      default: return 60;
    }
  };

  // 1. Fetch historical candles whenever symbol or timeframe changes
  useEffect(() => {
    let isCancelled = false;
    setLoadingCandles(true);

    api.getCandles(symbol, timeframe, 160)
      .then((data) => {
        if (!isCancelled && data && data.length > 0) {
          setCandles(data);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch candles:', err);
      })
      .finally(() => {
        if (!isCancelled) setLoadingCandles(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [symbol, timeframe]);

  // 2. Initialize Lightweight Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Clean up existing chart if any
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const container = chartContainerRef.current;
    const precision = symbol.includes('BTC') || symbol.includes('US100') || symbol.includes('ETH') || symbol.includes('XAU') ? 2 : 5;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#090d16' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: 'rgba(30, 41, 59, 0.4)' },
        horzLines: { color: 'rgba(30, 41, 59, 0.4)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: '#64748b',
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: '#1e293b',
        },
        horzLine: {
          color: '#64748b',
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: '#1e293b',
        },
      },
      timeScale: {
        borderColor: '#1e293b',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: '#1e293b',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2, // space for volume
        },
      },
      handleScale: {
        mouseWheel: true,
        pinch: true,
        axisPressedMouseMove: true,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
      },
    });

    chartRef.current = chart;

    // Volume Series (overlay at bottom)
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '', // overlay
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.82,
        bottom: 0,
      },
    });
    volumeSeriesRef.current = volumeSeries;

    // Main Price Series
    let mainSeries: ISeriesApi<any>;
    if (chartType === 'line') {
      mainSeries = chart.addSeries(LineSeries, {
        color: '#38bdf8',
        lineWidth: 2,
        priceFormat: { type: 'price', precision, minMove: 1 / Math.pow(10, precision) },
      });
    } else if (chartType === 'area') {
      mainSeries = chart.addSeries(AreaSeries, {
        topColor: 'rgba(56, 189, 248, 0.4)',
        bottomColor: 'rgba(56, 189, 248, 0.02)',
        lineColor: '#38bdf8',
        lineWidth: 2,
        priceFormat: { type: 'price', precision, minMove: 1 / Math.pow(10, precision) },
      });
    } else {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
        priceFormat: { type: 'price', precision, minMove: 1 / Math.pow(10, precision) },
      });
    }
    mainSeriesRef.current = mainSeries;

    // Overlay Indicator Series
    // SMA 20
    const smaSeries = chart.addSeries(LineSeries, {
      color: '#eab308',
      lineWidth: 2,
      priceLineVisible: false,
      title: 'SMA 20',
    });
    smaSeriesRef.current = smaSeries;

    // EMA 50
    const emaSeries = chart.addSeries(LineSeries, {
      color: '#06b6d4',
      lineWidth: 2,
      priceLineVisible: false,
      title: 'EMA 50',
    });
    emaSeriesRef.current = emaSeries;

    // Bollinger Bands
    const bbUpper = chart.addSeries(LineSeries, {
      color: 'rgba(56, 189, 248, 0.7)',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      title: 'BB Haut',
    });
    const bbMiddle = chart.addSeries(LineSeries, {
      color: 'rgba(129, 140, 248, 0.7)',
      lineWidth: 1,
      lineStyle: LineStyle.Solid,
      priceLineVisible: false,
      title: 'BB Base',
    });
    const bbLower = chart.addSeries(LineSeries, {
      color: 'rgba(56, 189, 248, 0.7)',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      title: 'BB Bas',
    });
    bbUpperRef.current = bbUpper;
    bbMiddleRef.current = bbMiddle;
    bbLowerRef.current = bbLower;

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0 || !entries[0].contentRect) return;
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
      updateTrendlineCoordinates();
    });
    resizeObserver.observe(container);

    // Subscribe to chart visible range change to update trendlines
    chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
      updateTrendlineCoordinates();
    });

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [symbol, chartType]);

  // 3. Populate series when candles or indicators change
  useEffect(() => {
    if (!mainSeriesRef.current || candles.length === 0) return;

    // Set Main Series Data
    if (chartType === 'candlestick') {
      const candleData = candles.map((c) => ({
        time: c.time as any,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }));
      mainSeriesRef.current.setData(candleData);
    } else {
      const lineData = candles.map((c) => ({
        time: c.time as any,
        value: c.close,
      }));
      mainSeriesRef.current.setData(lineData);
    }

    // Set Volume Data
    if (volumeSeriesRef.current && indicators.volume) {
      const volData = candles.map((c) => ({
        time: c.time as any,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)',
      }));
      volumeSeriesRef.current.setData(volData);
    } else if (volumeSeriesRef.current) {
      volumeSeriesRef.current.setData([]);
    }

    // SMA 20
    if (smaSeriesRef.current && indicators.sma) {
      const smaData = calculateSMA(candles, 20);
      smaSeriesRef.current.setData(smaData as any);
    } else if (smaSeriesRef.current) {
      smaSeriesRef.current.setData([]);
    }

    // EMA 50
    if (emaSeriesRef.current && indicators.ema) {
      const emaData = calculateEMA(candles, 50);
      emaSeriesRef.current.setData(emaData as any);
    } else if (emaSeriesRef.current) {
      emaSeriesRef.current.setData([]);
    }

    // Bollinger Bands
    if (bbUpperRef.current && bbMiddleRef.current && bbLowerRef.current && indicators.bollinger) {
      const { upper, middle, lower } = calculateBollingerBands(candles, 20, 2);
      bbUpperRef.current.setData(upper as any);
      bbMiddleRef.current.setData(middle as any);
      bbLowerRef.current.setData(lower as any);
    } else if (bbUpperRef.current && bbMiddleRef.current && bbLowerRef.current) {
      bbUpperRef.current.setData([]);
      bbMiddleRef.current.setData([]);
      bbLowerRef.current.setData([]);
    }

    // RSI calculation
    const rsiData = calculateRSI(candles, 14);
    if (rsiData.length > 0) {
      setLatestRsi(rsiData[rsiData.length - 1].value);
    }

    // MACD calculation
    const { macdLine, signalLine, histogram } = calculateMACD(candles, 12, 26, 9);
    if (histogram.length > 0 && macdLine.length > 0 && signalLine.length > 0) {
      setLatestMacd({
        macd: macdLine[macdLine.length - 1].value,
        signal: signalLine[signalLine.length - 1].value,
        hist: histogram[histogram.length - 1].value,
      });
    }

    // Fit content smoothly on initial load
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  }, [candles, indicators, chartType]);

  // 4. Real-time tick update (from currentQuote prop)
  useEffect(() => {
    if (!currentQuote || !mainSeriesRef.current || candles.length === 0) return;

    const price = currentQuote.bid;
    const now = Math.floor(Date.now() / 1000);
    const tfSec = getTfSeconds(timeframe);
    const barTime = Math.floor(now / tfSec) * tfSec;

    setCandles((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];

      let updatedList = [...prev];
      if (barTime > last.time) {
        // New candle bar
        const newBar: CandleData = {
          time: barTime,
          open: last.close,
          high: Math.max(last.close, price),
          low: Math.min(last.close, price),
          close: price,
          volume: 25,
        };
        updatedList.push(newBar);

        if (mainSeriesRef.current) {
          if (chartType === 'candlestick') {
            mainSeriesRef.current.update({
              time: barTime as any,
              open: newBar.open,
              high: newBar.high,
              low: newBar.low,
              close: newBar.close,
            });
          } else {
            mainSeriesRef.current.update({
              time: barTime as any,
              value: price,
            });
          }
        }
        if (volumeSeriesRef.current && indicators.volume) {
          volumeSeriesRef.current.update({
            time: barTime as any,
            value: newBar.volume,
            color: newBar.close >= newBar.open ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)',
          });
        }
      } else {
        // Update current candle
        const updatedBar: CandleData = {
          ...last,
          high: Math.max(last.high, price),
          low: Math.min(last.low, price),
          close: price,
          volume: last.volume + 1,
        };
        updatedList[updatedList.length - 1] = updatedBar;

        if (mainSeriesRef.current) {
          if (chartType === 'candlestick') {
            mainSeriesRef.current.update({
              time: last.time as any,
              open: updatedBar.open,
              high: updatedBar.high,
              low: updatedBar.low,
              close: updatedBar.close,
            });
          } else {
            mainSeriesRef.current.update({
              time: last.time as any,
              value: price,
            });
          }
        }
        if (volumeSeriesRef.current && indicators.volume) {
          volumeSeriesRef.current.update({
            time: last.time as any,
            value: updatedBar.volume,
            color: updatedBar.close >= updatedBar.open ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)',
          });
        }
      }
      return updatedList;
    });
  }, [currentQuote, timeframe, chartType, indicators.volume]);

  // 5. Render Open Positions as Price Lines
  useEffect(() => {
    if (!mainSeriesRef.current) return;
    const series = mainSeriesRef.current;

    // Clear previous position lines
    positionLinesRef.current.forEach((line) => {
      try {
        series.removePriceLine(line);
      } catch {}
    });
    positionLinesRef.current = [];

    // Filter positions for active symbol
    const activeForSymbol = openPositions.filter((p) => p.symbol === symbol && p.status === 'OPEN');

    activeForSymbol.forEach((pos) => {
      const isBuy = pos.direction === 'BUY';
      // Entry Line
      const entryLine = series.createPriceLine({
        price: pos.entry_price,
        color: isBuy ? '#10b981' : '#f43f5e',
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
        title: `${pos.direction} ${pos.volume_lot}L @ ${pos.entry_price}`,
      });
      positionLinesRef.current.push(entryLine);

      // Stop Loss Line
      if (pos.stop_loss) {
        const slLine = series.createPriceLine({
          price: pos.stop_loss,
          color: '#ef4444',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `SL: ${pos.stop_loss}`,
        });
        positionLinesRef.current.push(slLine);
      }

      // Take Profit Line
      if (pos.take_profit) {
        const tpLine = series.createPriceLine({
          price: pos.take_profit,
          color: '#10b981',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `TP: ${pos.take_profit}`,
        });
        positionLinesRef.current.push(tpLine);
      }
    });

    return () => {
      positionLinesRef.current.forEach((line) => {
        try {
          series.removePriceLine(line);
        } catch {}
      });
      positionLinesRef.current = [];
    };
  }, [symbol, openPositions, chartType]);

  // 6. Synchronize User Horizontal Lines
  useEffect(() => {
    if (!mainSeriesRef.current) return;
    const series = mainSeriesRef.current;

    // Synchronize price lines
    horizontalLines.forEach((hline) => {
      if (!userHLineMapRef.current.has(hline.id)) {
        const pl = series.createPriceLine({
          price: hline.price,
          color: hline.color,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: hline.label,
        });
        userHLineMapRef.current.set(hline.id, pl);
      }
    });

    // Remove deleted lines
    const activeIds = new Set(horizontalLines.map((h) => h.id));
    userHLineMapRef.current.forEach((pl, id) => {
      if (!activeIds.has(id)) {
        try {
          series.removePriceLine(pl);
        } catch {}
        userHLineMapRef.current.delete(id);
      }
    });
  }, [horizontalLines, chartType]);

  // 7. Update trendlines SVG pixel coordinates
  const updateTrendlineCoordinates = useCallback(() => {
    if (!chartRef.current || !mainSeriesRef.current) return;
    const timeScale = chartRef.current.timeScale();
    const series = mainSeriesRef.current;

    const coords: Array<{ id: string; x1: number; y1: number; x2: number; y2: number; color: string }> = [];

    trendlines.forEach((tl) => {
      const x1 = timeScale.timeToCoordinate(tl.p1.time as any);
      const y1 = series.priceToCoordinate(tl.p1.price);
      const x2 = timeScale.timeToCoordinate(tl.p2.time as any);
      const y2 = series.priceToCoordinate(tl.p2.price);

      if (x1 !== null && y1 !== null && x2 !== null && y2 !== null) {
        coords.push({ id: tl.id, x1, y1, x2, y2, color: tl.color });
      }
    });

    setRenderedTrendlines(coords);
  }, [trendlines]);

  useEffect(() => {
    updateTrendlineCoordinates();
  }, [trendlines, updateTrendlineCoordinates]);

  // 8. Handle Chart Clicks for Drawing Tools
  const handleChartClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chartRef.current || !mainSeriesRef.current) return;
    const rect = chartContainerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const price = mainSeriesRef.current.coordinateToPrice(y);
    const time = chartRef.current.timeScale().coordinateToTime(x);

    if (price === null) return;

    // Trigger price selection callback if provided
    if (onSelectPrice) {
      onSelectPrice(Number(price.toFixed(symbol.includes('BTC') ? 2 : 5)));
    }

    if (drawingMode === 'horizontal') {
      const precision = symbol.includes('BTC') || symbol.includes('US100') ? 2 : 5;
      const formatted = price.toFixed(precision);
      const isSupport = currentQuote ? price <= currentQuote.bid : true;
      const newHLine: HorizontalLine = {
        id: `h-${Date.now()}`,
        price: Number(formatted),
        label: `${isSupport ? 'Support' : 'Résistance'} ${formatted}`,
        color: isSupport ? '#10b981' : '#f43f5e',
      };
      setHorizontalLines((prev) => [...prev, newHLine]);
      setDrawingMode('none');
    } else if (drawingMode === 'trendline') {
      if (!trendlineDraft) {
        // Point 1
        const resolvedTime = time || (candles.length > 0 ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000));
        setTrendlineDraft({
          p1: { time: Number(resolvedTime), price: Number(price) },
          currentCoord: { x, y }
        });
      } else {
        // Point 2 - Complete
        const resolvedTime = time || Math.floor(Date.now() / 1000);
        const newTl: Trendline = {
          id: `tl-${Date.now()}`,
          p1: trendlineDraft.p1,
          p2: { time: Number(resolvedTime), price: Number(price) },
          color: '#38bdf8',
        };
        setTrendlines((prev) => [...prev, newTl]);
        setTrendlineDraft(null);
        setDrawingMode('none');
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (drawingMode === 'trendline' && trendlineDraft && chartContainerRef.current) {
      const rect = chartContainerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setTrendlineDraft((prev) => prev ? { ...prev, currentCoord: { x, y } } : null);
    }
  };

  // Clear all drawings
  const handleClearDrawings = () => {
    // Remove user price lines
    if (mainSeriesRef.current) {
      userHLineMapRef.current.forEach((pl) => {
        try {
          mainSeriesRef.current?.removePriceLine(pl);
        } catch {}
      });
      userHLineMapRef.current.clear();
    }
    setHorizontalLines([]);
    setTrendlines([]);
    setTrendlineDraft(null);
    setDrawingMode('none');
  };

  const removeHorizontalLine = (id: string) => {
    setHorizontalLines((prev) => prev.filter((h) => h.id !== id));
  };

  return (
    <div className="flex flex-col h-full bg-[#090d16] border border-slate-800 rounded-xl overflow-hidden shadow-2xl select-none">
      {/* ── TradingView Top Command Toolbar ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0c121e] border-b border-slate-800/80 text-xs">
        {/* Left: Timeframe pills + Chart style */}
        <div className="flex items-center gap-1 overflow-x-auto py-0.5 no-scrollbar">
          <span className="text-[10px] uppercase font-bold text-slate-500 mr-1 hidden sm:inline">Période:</span>
          {(['1m', '5m', '15m', '1h', '4h', '1D'] as Timeframe[]).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-2 py-1 font-mono font-bold rounded text-xs transition ${
                timeframe === tf
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {tf}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-800 mx-1.5" />

          {/* Chart Type Selector */}
          <div className="flex items-center gap-0.5 bg-slate-900/80 p-0.5 rounded border border-slate-800">
            <button
              onClick={() => setChartType('candlestick')}
              title="Chandeliers Japonais"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                chartType === 'candlestick' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              🕯️ Bougies
            </button>
            <button
              onClick={() => setChartType('line')}
              title="Ligne de Prix"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                chartType === 'line' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              📈 Ligne
            </button>
            <button
              onClick={() => setChartType('area')}
              title="Graphique en Zone"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                chartType === 'area' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              🌊 Zone
            </button>
          </div>
        </div>

        {/* Right: Indicators & Drawing Tools */}
        <div className="flex items-center gap-1.5">
          {/* Indicators Toggle Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIndicatorMenuOpen(!indicatorMenuOpen)}
              className={`px-2.5 py-1 rounded border flex items-center gap-1.5 font-bold transition text-xs ${
                indicatorMenuOpen
                  ? 'bg-slate-800 text-white border-slate-600'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>Indicateurs ({Object.values(indicators).filter(Boolean).length})</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {indicatorMenuOpen && (
              <div
                className="absolute right-0 top-full mt-1.5 w-56 bg-slate-900 border border-slate-800 rounded-lg shadow-2xl p-2 z-50 text-xs divide-y divide-slate-800/60"
                onMouseLeave={() => setIndicatorMenuOpen(false)}
              >
                <div className="pb-1.5 space-y-1">
                  <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/70 cursor-pointer">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                      SMA (20)
                    </span>
                    <input
                      type="checkbox"
                      checked={indicators.sma}
                      onChange={(e) => setIndicators((prev) => ({ ...prev, sma: e.target.checked }))}
                      className="rounded border-slate-700 text-red-600 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/70 cursor-pointer">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                      EMA (50)
                    </span>
                    <input
                      type="checkbox"
                      checked={indicators.ema}
                      onChange={(e) => setIndicators((prev) => ({ ...prev, ema: e.target.checked }))}
                      className="rounded border-slate-700 text-red-600 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/70 cursor-pointer">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                      Bandes de Bollinger (20, 2)
                    </span>
                    <input
                      type="checkbox"
                      checked={indicators.bollinger}
                      onChange={(e) => setIndicators((prev) => ({ ...prev, bollinger: e.target.checked }))}
                      className="rounded border-slate-700 text-red-600 focus:ring-0"
                    />
                  </label>
                </div>

                <div className="py-1.5 space-y-1">
                  <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/70 cursor-pointer">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                      RSI Oscillator (14)
                    </span>
                    <input
                      type="checkbox"
                      checked={indicators.rsi}
                      onChange={(e) => setIndicators((prev) => ({ ...prev, rsi: e.target.checked }))}
                      className="rounded border-slate-700 text-red-600 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/70 cursor-pointer">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
                      MACD (12, 26, 9)
                    </span>
                    <input
                      type="checkbox"
                      checked={indicators.macd}
                      onChange={(e) => setIndicators((prev) => ({ ...prev, macd: e.target.checked }))}
                      className="rounded border-slate-700 text-red-600 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/70 cursor-pointer">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      Volume Histogram
                    </span>
                    <input
                      type="checkbox"
                      checked={indicators.volume}
                      onChange={(e) => setIndicators((prev) => ({ ...prev, volume: e.target.checked }))}
                      className="rounded border-slate-700 text-red-600 focus:ring-0"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

          {/* Drawing Tools Selector */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-0.5 rounded border border-slate-800">
            <button
              onClick={() => {
                setDrawingMode(drawingMode === 'horizontal' ? 'none' : 'horizontal');
                setTrendlineDraft(null);
              }}
              title="Ligne Horizontale (Support / Résistance)"
              className={`px-2 py-1 rounded flex items-center gap-1 font-medium transition text-[11px] ${
                drawingMode === 'horizontal'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Support/Résist.</span>
            </button>

            <button
              onClick={() => {
                setDrawingMode(drawingMode === 'trendline' ? 'none' : 'trendline');
                setTrendlineDraft(null);
              }}
              title="Ligne de Tendance"
              className={`px-2 py-1 rounded flex items-center gap-1 font-medium transition text-[11px] ${
                drawingMode === 'trendline'
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tendance</span>
            </button>

            {(horizontalLines.length > 0 || trendlines.length > 0) && (
              <button
                onClick={handleClearDrawings}
                title="Effacer tous les tracés"
                className="px-2 py-1 rounded text-red-400 hover:bg-red-950/40 hover:text-red-300 transition text-[11px] flex items-center gap-0.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Effacer</span>
              </button>
            )}

            <button
              onClick={() => chartRef.current?.timeScale().fitContent()}
              title="Recentrer le Graphique"
              className="px-2 py-1 rounded text-slate-400 hover:text-white transition text-[11px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Active Drawing Helper Banner ── */}
      {drawingMode !== 'none' && (
        <div className="bg-slate-800/90 border-b border-slate-700/80 px-3 py-1 flex items-center justify-between text-xs text-amber-300 animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>
              {drawingMode === 'horizontal'
                ? 'Mode Support / Résistance : Cliquez sur le graphique pour placer votre ligne de niveau.'
                : trendlineDraft
                ? 'Ligne de Tendance : Cliquez pour ancrer le second point (Point B).'
                : 'Ligne de Tendance : Cliquez sur le graphique pour définir le point de départ (Point A).'}
            </span>
          </div>
          <button
            onClick={() => {
              setDrawingMode('none');
              setTrendlineDraft(null);
            }}
            className="text-[10px] uppercase font-bold text-slate-400 hover:text-white bg-slate-900 px-2 py-0.5 rounded"
          >
            Annuler (Échap)
          </button>
        </div>
      )}

      {/* ── Main Chart Canvas Container ── */}
      <div className="relative flex-1 w-full min-h-[380px] lg:min-h-[460px] overflow-hidden">
        {/* Loading Overlay */}
        {loadingCandles && (
          <div className="absolute inset-0 bg-[#090d16]/80 flex items-center justify-center z-20 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2 text-slate-400 text-xs font-mono">
              <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
              <span>Chargement du flux {symbol}...</span>
            </div>
          </div>
        )}

        {/* Lightweight Charts Mount */}
        <div
          ref={chartContainerRef}
          onClick={handleChartClick}
          onMouseMove={handleMouseMove}
          className={`w-full h-full ${
            drawingMode !== 'none' ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />

        {/* SVG Drawing Overlay for Trendlines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {/* Confirmed Trendlines */}
          {renderedTrendlines.map((tl) => (
            <g key={tl.id}>
              <line
                x1={tl.x1}
                y1={tl.y1}
                x2={tl.x2}
                y2={tl.y2}
                stroke={tl.color}
                strokeWidth={2}
                strokeDasharray="4 2"
              />
              <circle cx={tl.x1} cy={tl.y1} r={3.5} fill={tl.color} />
              <circle cx={tl.x2} cy={tl.y2} r={3.5} fill={tl.color} />
            </g>
          ))}

          {/* Draft Trendline Preview */}
          {trendlineDraft && trendlineDraft.currentCoord && chartRef.current && mainSeriesRef.current && (
            (() => {
              const startX = chartRef.current.timeScale().timeToCoordinate(trendlineDraft.p1.time as any);
              const startY = mainSeriesRef.current.priceToCoordinate(trendlineDraft.p1.price);
              if (startX !== null && startY !== null) {
                return (
                  <g>
                    <line
                      x1={startX}
                      y1={startY}
                      x2={trendlineDraft.currentCoord.x}
                      y2={trendlineDraft.currentCoord.y}
                      stroke="#38bdf8"
                      strokeWidth={2}
                    />
                    <circle cx={startX} cy={startY} r={4} fill="#38bdf8" />
                  </g>
                );
              }
              return null;
            })()
          )}
        </svg>

        {/* Watermark */}
        <div className="absolute top-4 left-4 pointer-events-none z-0 opacity-20 text-slate-400 font-extrabold text-2xl tracking-widest font-mono">
          VANTEX • {symbol} • {timeframe}
        </div>
      </div>

      {/* ── Active Horizontal Lines Pills (User Support / Resistance) ── */}
      {horizontalLines.length > 0 && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0a0f1d] border-t border-slate-800/80 overflow-x-auto text-[11px] font-mono">
          <span className="text-slate-500 font-bold uppercase text-[10px]">Tracés :</span>
          {horizontalLines.map((h) => (
            <span
              key={h.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: h.color }} />
              <span>{h.label}</span>
              <button
                onClick={() => removeHorizontalLine(h.id)}
                className="text-slate-400 hover:text-red-400 transition ml-0.5"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* ── Lower Indicators Dock (RSI & MACD Status Bar) ── */}
      {(indicators.rsi || indicators.macd) && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-3 py-2 bg-[#0c121e] border-t border-slate-800 text-xs font-mono">
          {indicators.rsi && latestRsi !== null && (
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-bold">RSI (14):</span>
              <span
                className={`font-extrabold ${
                  latestRsi >= 70
                    ? 'text-red-500'
                    : latestRsi <= 30
                    ? 'text-emerald-500'
                    : 'text-purple-400'
                }`}
              >
                {latestRsi.toFixed(2)}
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-sans uppercase font-bold ${
                  latestRsi >= 70
                    ? 'bg-red-950 text-red-300 border border-red-800'
                    : latestRsi <= 30
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {latestRsi >= 70 ? 'Surachat (>70)' : latestRsi <= 30 ? 'Survente (<30)' : 'Neutre'}
              </span>
            </div>
          )}

          {indicators.macd && latestMacd !== null && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-bold">MACD (12, 26, 9):</span>
                <span className="text-cyan-400 font-bold">{latestMacd.macd.toFixed(5)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Signal:</span>
                <span className="text-orange-400 font-bold">{latestMacd.signal.toFixed(5)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Histo:</span>
                <span
                  className={`font-bold ${
                    latestMacd.hist >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {latestMacd.hist >= 0 ? '+' : ''}{latestMacd.hist.toFixed(5)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

