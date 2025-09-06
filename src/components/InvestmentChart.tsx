import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, BarChart3, Activity, Maximize2 } from 'lucide-react';

interface Stock {
  id: string;
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  priceHistory: PricePoint[];
  technicalIndicators: any;
}

interface PricePoint {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface InvestmentChartProps {
  stock: Stock;
  timeframe: '1D' | '1W' | '1M' | '3M' | '1Y';
  onTimeframeChange: (timeframe: '1D' | '1W' | '1M' | '3M' | '1Y') => void;
}

const InvestmentChart: React.FC<InvestmentChartProps> = ({ stock, timeframe, onTimeframeChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [chartType, setChartType] = useState<'line' | 'candlestick' | 'volume'>('line');
  const [showIndicators, setShowIndicators] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    drawChart();
  }, [stock, timeframe, chartType, showIndicators]);

  const getTimeframeData = () => {
    const now = new Date();
    let daysBack = 1;
    
    switch (timeframe) {
      case '1D': daysBack = 1; break;
      case '1W': daysBack = 7; break;
      case '1M': daysBack = 30; break;
      case '3M': daysBack = 90; break;
      case '1Y': daysBack = 365; break;
    }

    const cutoffDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
    return stock.priceHistory.filter(point => point.timestamp >= cutoffDate);
  };

  const drawChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = getTimeframeData();
    if (data.length === 0) return;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const width = rect.width;
    const height = rect.height;
    const padding = 60;

    // Clear canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Calculate price range
    const prices = data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...prices) * 0.99;
    const maxPrice = Math.max(...prices) * 1.01;
    const priceRange = maxPrice - minPrice;

    // Calculate volume range
    const volumes = data.map(d => d.volume);
    const maxVolume = Math.max(...volumes);

    // Draw grid
    ctx.strokeStyle = '#f1f3f4';
    ctx.lineWidth = 1;
    
    // Horizontal grid lines
    for (let i = 0; i <= 10; i++) {
      const y = padding + (height - 2 * padding) * (i / 10);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Vertical grid lines
    const timeStep = Math.max(1, Math.floor(data.length / 10));
    for (let i = 0; i < data.length; i += timeStep) {
      const x = padding + (width - 2 * padding) * (i / (data.length - 1));
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();
    }

    // Draw price labels
    ctx.fillStyle = '#5f6368';
    ctx.font = '12px Inter';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 10; i++) {
      const price = minPrice + (priceRange * (10 - i) / 10);
      const y = padding + (height - 2 * padding) * (i / 10);
      ctx.fillText(`$${price.toFixed(2)}`, padding - 10, y + 4);
    }

    // Draw time labels
    ctx.textAlign = 'center';
    for (let i = 0; i < data.length; i += timeStep) {
      const x = padding + (width - 2 * padding) * (i / (data.length - 1));
      const date = data[i].timestamp;
      const label = timeframe === '1D' 
        ? date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      ctx.fillText(label, x, height - padding + 20);
    }

    if (chartType === 'line') {
      // Draw line chart
      ctx.strokeStyle = stock.changePercent >= 0 ? '#22c55e' : '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();

      data.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (data.length - 1));
        const y = padding + (height - 2 * padding) * (1 - (point.close - minPrice) / priceRange);
        
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });

      ctx.stroke();

      // Fill area under curve
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = stock.changePercent >= 0 ? '#22c55e' : '#ef4444';
      ctx.lineTo(width - padding, height - padding);
      ctx.lineTo(padding, height - padding);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

    } else if (chartType === 'candlestick') {
      // Draw candlestick chart
      const candleWidth = Math.max(2, (width - 2 * padding) / data.length * 0.8);

      data.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (data.length - 1));
        const openY = padding + (height - 2 * padding) * (1 - (point.open - minPrice) / priceRange);
        const closeY = padding + (height - 2 * padding) * (1 - (point.close - minPrice) / priceRange);
        const highY = padding + (height - 2 * padding) * (1 - (point.high - minPrice) / priceRange);
        const lowY = padding + (height - 2 * padding) * (1 - (point.low - minPrice) / priceRange);

        const isGreen = point.close >= point.open;
        ctx.fillStyle = isGreen ? '#22c55e' : '#ef4444';
        ctx.strokeStyle = isGreen ? '#22c55e' : '#ef4444';
        ctx.lineWidth = 1;

        // Draw wick
        ctx.beginPath();
        ctx.moveTo(x, highY);
        ctx.lineTo(x, lowY);
        ctx.stroke();

        // Draw body
        const bodyTop = Math.min(openY, closeY);
        const bodyHeight = Math.abs(closeY - openY);
        ctx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
      });
    }

    // Draw technical indicators if enabled
    if (showIndicators && chartType !== 'volume') {
      // SMA 20
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      
      data.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (data.length - 1));
        const sma20 = stock.technicalIndicators.sma20;
        const y = padding + (height - 2 * padding) * (1 - (sma20 - minPrice) / priceRange);
        
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();

      // SMA 50
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      
      data.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (data.length - 1));
        const sma50 = stock.technicalIndicators.sma50;
        const y = padding + (height - 2 * padding) * (1 - (sma50 - minPrice) / priceRange);
        
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw volume chart at bottom if volume type
    if (chartType === 'volume') {
      const volumeHeight = height * 0.3;
      const volumeY = height - padding - volumeHeight;

      data.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (data.length - 1));
        const barHeight = (point.volume / maxVolume) * volumeHeight;
        
        ctx.fillStyle = point.close >= point.open ? '#22c55e' : '#ef4444';
        ctx.fillRect(x - 2, volumeY + volumeHeight - barHeight, 4, barHeight);
      });
    }
  };

  const timeframes = [
    { id: '1D', label: '1D' },
    { id: '1W', label: '1W' },
    { id: '1M', label: '1M' },
    { id: '3M', label: '3M' },
    { id: '1Y', label: '1Y' }
  ] as const;

  const chartTypes = [
    { id: 'line', label: 'Line', icon: Activity },
    { id: 'candlestick', label: 'Candles', icon: BarChart3 },
    { id: 'volume', label: 'Volume', icon: TrendingUp }
  ] as const;

  return (
    <div className={`bg-white rounded-2xl shadow-lg overflow-hidden ${isFullscreen ? 'fixed inset-4 z-50' : ''}`}>
      {/* Chart Header */}
      <div className="p-6 border-b border-duolingo-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-duolingo-gray-800">{stock.symbol} Chart</h3>
            <div className="flex items-center space-x-4 text-sm text-duolingo-gray-600">
              <span>${stock.price.toFixed(2)}</span>
              <span className={`flex items-center ${
                stock.changePercent >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
              }`}>
                {stock.changePercent >= 0 ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
                {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 text-duolingo-gray-600 hover:text-duolingo-gray-800 hover:bg-duolingo-gray-100 rounded-xl transition-colors"
          >
            <Maximize2 className="h-5 w-5" />
          </button>
        </div>

        {/* Chart Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Timeframe Selector */}
          <div className="flex bg-duolingo-gray-100 rounded-xl p-1">
            {timeframes.map(tf => (
              <button
                key={tf.id}
                onClick={() => onTimeframeChange(tf.id)}
                className={`px-3 py-2 rounded-lg font-medium transition-all ${
                  timeframe === tf.id
                    ? 'bg-white text-duolingo-gray-800 shadow-sm'
                    : 'text-duolingo-gray-600 hover:text-duolingo-gray-800'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {/* Chart Type Selector */}
          <div className="flex bg-duolingo-gray-100 rounded-xl p-1">
            {chartTypes.map(type => (
              <button
                key={type.id}
                onClick={() => setChartType(type.id)}
                className={`flex items-center space-x-1 px-3 py-2 rounded-lg font-medium transition-all ${
                  chartType === type.id
                    ? 'bg-white text-duolingo-gray-800 shadow-sm'
                    : 'text-duolingo-gray-600 hover:text-duolingo-gray-800'
                }`}
              >
                <type.icon className="h-4 w-4" />
                <span>{type.label}</span>
              </button>
            ))}
          </div>

          {/* Indicators Toggle */}
          <button
            onClick={() => setShowIndicators(!showIndicators)}
            className={`px-4 py-2 rounded-xl font-medium transition-all ${
              showIndicators
                ? 'bg-duolingo-blue text-white'
                : 'bg-duolingo-gray-200 text-duolingo-gray-600'
            }`}
          >
            Indicators
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          className={`w-full ${isFullscreen ? 'h-96' : 'h-80'} cursor-crosshair`}
          style={{ display: 'block' }}
        />
        
        {/* Chart Overlay Info */}
        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-xl p-3 shadow-lg">
          <div className="space-y-1 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-duolingo-green rounded-full"></div>
              <span>Current: ${stock.price.toFixed(2)}</span>
            </div>
            {showIndicators && (
              <>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-1 bg-duolingo-blue"></div>
                  <span>SMA20: ${stock.technicalIndicators.sma20.toFixed(2)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-1 bg-duolingo-orange"></div>
                  <span>SMA50: ${stock.technicalIndicators.sma50.toFixed(2)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Volume Chart (if volume type) */}
        {chartType === 'volume' && (
          <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-xl p-3 shadow-lg">
            <div className="text-sm">
              <div className="font-medium text-duolingo-gray-800">Volume Analysis</div>
              <div className="text-duolingo-gray-600">
                Avg: {(getTimeframeData().reduce((sum, d) => sum + d.volume, 0) / getTimeframeData().length / 1000000).toFixed(1)}M
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Chart Statistics */}
      <div className="p-6 border-t border-duolingo-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-lg font-bold text-duolingo-gray-800">
              ${Math.max(...getTimeframeData().map(d => d.high)).toFixed(2)}
            </div>
            <div className="text-sm text-duolingo-gray-600">High</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-duolingo-gray-800">
              ${Math.min(...getTimeframeData().map(d => d.low)).toFixed(2)}
            </div>
            <div className="text-sm text-duolingo-gray-600">Low</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-duolingo-gray-800">
              {(getTimeframeData().reduce((sum, d) => sum + d.volume, 0) / 1000000).toFixed(1)}M
            </div>
            <div className="text-sm text-duolingo-gray-600">Volume</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-duolingo-gray-800">
              {stock.technicalIndicators.rsi.toFixed(1)}
            </div>
            <div className="text-sm text-duolingo-gray-600">RSI</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvestmentChart;