import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, TrendingDown, Activity, Globe, Zap, 
  ArrowUp, ArrowDown, BarChart3, PieChart, Target,
  AlertCircle, CheckCircle, Clock, RefreshCw
} from 'lucide-react';

interface Stock {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  trend: 'bullish' | 'bearish' | 'neutral';
}

interface MarketDataFeedProps {
  stocks: Stock[];
}

interface MarketIndex {
  name: string;
  symbol: string;
  value: number;
  change: number;
  changePercent: number;
}

const MarketDataFeed: React.FC<MarketDataFeedProps> = ({ stocks }) => {
  const [marketIndices, setMarketIndices] = useState<MarketIndex[]>([]);
  const [marketSentiment, setMarketSentiment] = useState<'bullish' | 'bearish' | 'neutral'>('neutral');
  const [sectorPerformance, setSectorPerformance] = useState<{ [sector: string]: number }>({});
  const [marketStats, setMarketStats] = useState({
    advancers: 0,
    decliners: 0,
    unchanged: 0,
    totalVolume: 0,
    marketCap: 0
  });

  useEffect(() => {
    calculateMarketMetrics();
  }, [stocks]);

  const calculateMarketMetrics = () => {
    if (stocks.length === 0) return;

    // Calculate market indices (simulated)
    const sp500Value = 4200 + (Math.random() - 0.5) * 100;
    const nasdaqValue = 13000 + (Math.random() - 0.5) * 300;
    const dowValue = 34000 + (Math.random() - 0.5) * 500;

    const indices: MarketIndex[] = [
      {
        name: 'S&P 500',
        symbol: 'SPX',
        value: sp500Value,
        change: (Math.random() - 0.5) * 50,
        changePercent: (Math.random() - 0.5) * 2
      },
      {
        name: 'NASDAQ',
        symbol: 'IXIC',
        value: nasdaqValue,
        change: (Math.random() - 0.5) * 150,
        changePercent: (Math.random() - 0.5) * 3
      },
      {
        name: 'Dow Jones',
        symbol: 'DJI',
        value: dowValue,
        change: (Math.random() - 0.5) * 300,
        changePercent: (Math.random() - 0.5) * 1.5
      }
    ];

    setMarketIndices(indices);

    // Calculate sector performance
    const sectors: { [sector: string]: { total: number; count: number } } = {};
    stocks.forEach(stock => {
      if (!sectors[stock.sector]) {
        sectors[stock.sector] = { total: 0, count: 0 };
      }
      sectors[stock.sector].total += stock.changePercent;
      sectors[stock.sector].count += 1;
    });

    const sectorPerf: { [sector: string]: number } = {};
    Object.entries(sectors).forEach(([sector, data]) => {
      sectorPerf[sector] = data.total / data.count;
    });
    setSectorPerformance(sectorPerf);

    // Calculate market stats
    const advancers = stocks.filter(s => s.changePercent > 0).length;
    const decliners = stocks.filter(s => s.changePercent < 0).length;
    const unchanged = stocks.filter(s => s.changePercent === 0).length;
    const totalVolume = stocks.reduce((sum, s) => sum + s.volume, 0);
    const totalMarketCap = stocks.reduce((sum, s) => sum + s.marketCap, 0);

    setMarketStats({
      advancers,
      decliners,
      unchanged,
      totalVolume,
      marketCap: totalMarketCap
    });

    // Determine market sentiment
    const avgChange = stocks.reduce((sum, s) => sum + s.changePercent, 0) / stocks.length;
    if (avgChange > 1) {
      setMarketSentiment('bullish');
    } else if (avgChange < -1) {
      setMarketSentiment('bearish');
    } else {
      setMarketSentiment('neutral');
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-duolingo-green bg-duolingo-green/10 border-duolingo-green/20';
      case 'bearish': return 'text-duolingo-red bg-duolingo-red/10 border-duolingo-red/20';
      default: return 'text-duolingo-gray-600 bg-duolingo-gray-100 border-duolingo-gray-200';
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return <TrendingUp className="h-5 w-5" />;
      case 'bearish': return <TrendingDown className="h-5 w-5" />;
      default: return <Activity className="h-5 w-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Market Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-duolingo-gray-800 flex items-center">
            <Globe className="h-6 w-6 mr-2 text-duolingo-blue" />
            Market Overview
          </h3>
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl border-2 ${getSentimentColor(marketSentiment)}`}>
            {getSentimentIcon(marketSentiment)}
            <span className="font-bold capitalize">{marketSentiment}</span>
          </div>
        </div>

        {/* Market Indices */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          {marketIndices.map((index) => (
            <motion.div
              key={index.symbol}
              whileHover={{ scale: 1.02 }}
              className="bg-duolingo-gray-50 rounded-xl p-4 hover:bg-duolingo-gray-100 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-duolingo-gray-800">{index.symbol}</div>
                  <div className="text-sm text-duolingo-gray-600">{index.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-duolingo-gray-800">
                    {index.value.toLocaleString()}
                  </div>
                  <div className={`text-sm font-medium flex items-center justify-end ${
                    index.changePercent >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
                  }`}>
                    {index.changePercent >= 0 ? <ArrowUp className="h-3 w-3 mr-1" /> : <ArrowDown className="h-3 w-3 mr-1" />}
                    {index.changePercent >= 0 ? '+' : ''}{index.changePercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Market Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center">
            <div className="bg-duolingo-green/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <ArrowUp className="h-6 w-6 text-duolingo-green" />
            </div>
            <div className="text-xl font-bold text-duolingo-green">{marketStats.advancers}</div>
            <div className="text-sm text-duolingo-gray-600">Advancers</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-red/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <ArrowDown className="h-6 w-6 text-duolingo-red" />
            </div>
            <div className="text-xl font-bold text-duolingo-red">{marketStats.decliners}</div>
            <div className="text-sm text-duolingo-gray-600">Decliners</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-gray-300 p-3 rounded-xl w-fit mx-auto mb-2">
              <Activity className="h-6 w-6 text-duolingo-gray-600" />
            </div>
            <div className="text-xl font-bold text-duolingo-gray-800">{marketStats.unchanged}</div>
            <div className="text-sm text-duolingo-gray-600">Unchanged</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-blue/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <BarChart3 className="h-6 w-6 text-duolingo-blue" />
            </div>
            <div className="text-xl font-bold text-duolingo-blue">
              {(marketStats.totalVolume / 1000000000).toFixed(1)}B
            </div>
            <div className="text-sm text-duolingo-gray-600">Volume</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-purple/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Target className="h-6 w-6 text-duolingo-purple" />
            </div>
            <div className="text-xl font-bold text-duolingo-purple">
              ${(marketStats.marketCap / 1000000000000).toFixed(1)}T
            </div>
            <div className="text-sm text-duolingo-gray-600">Market Cap</div>
          </div>
        </div>
      </motion.div>

      {/* Sector Performance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
          <PieChart className="h-6 w-6 mr-2 text-duolingo-purple" />
          Sector Performance
        </h3>
        
        <div className="space-y-3">
          {Object.entries(sectorPerformance)
            .sort(([,a], [,b]) => b - a)
            .map(([sector, performance]) => (
              <div key={sector} className="flex items-center justify-between p-3 bg-duolingo-gray-50 rounded-xl">
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 rounded-full ${
                    performance >= 0 ? 'bg-duolingo-green' : 'bg-duolingo-red'
                  }`} />
                  <span className="font-medium text-duolingo-gray-800">{sector}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className={`text-lg font-bold ${
                    performance >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
                  }`}>
                    {performance >= 0 ? '+' : ''}{performance.toFixed(2)}%
                  </div>
                  <div className="w-20 bg-duolingo-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        performance >= 0 ? 'bg-duolingo-green' : 'bg-duolingo-red'
                      }`}
                      style={{ 
                        width: `${Math.min(Math.abs(performance) * 10, 100)}%`,
                        marginLeft: performance < 0 ? `${100 - Math.min(Math.abs(performance) * 10, 100)}%` : '0'
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
        </div>
      </motion.div>

      {/* Market Movers */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
          <Zap className="h-6 w-6 mr-2 text-duolingo-yellow" />
          Market Movers
        </h3>
        
        <div className="grid md:grid-cols-2 gap-6">
          {/* Top Gainers */}
          <div>
            <h4 className="font-bold text-duolingo-green mb-3 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Top Gainers
            </h4>
            <div className="space-y-2">
              {stocks
                .filter(s => s.changePercent > 0)
                .sort((a, b) => b.changePercent - a.changePercent)
                .slice(0, 5)
                .map((stock) => (
                  <div key={stock.id} className="flex items-center justify-between p-3 bg-duolingo-green/5 rounded-xl border border-duolingo-green/10">
                    <div>
                      <div className="font-bold text-duolingo-gray-800">{stock.symbol}</div>
                      <div className="text-sm text-duolingo-gray-600">{stock.sector}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-duolingo-gray-800">${stock.price.toFixed(2)}</div>
                      <div className="text-sm font-medium text-duolingo-green">
                        +{stock.changePercent.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Top Losers */}
          <div>
            <h4 className="font-bold text-duolingo-red mb-3 flex items-center">
              <TrendingDown className="h-5 w-5 mr-2" />
              Top Losers
            </h4>
            <div className="space-y-2">
              {stocks
                .filter(s => s.changePercent < 0)
                .sort((a, b) => a.changePercent - b.changePercent)
                .slice(0, 5)
                .map((stock) => (
                  <div key={stock.id} className="flex items-center justify-between p-3 bg-duolingo-red/5 rounded-xl border border-duolingo-red/10">
                    <div>
                      <div className="font-bold text-duolingo-gray-800">{stock.symbol}</div>
                      <div className="text-sm text-duolingo-gray-600">{stock.sector}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-duolingo-gray-800">${stock.price.toFixed(2)}</div>
                      <div className="text-sm font-medium text-duolingo-red">
                        {stock.changePercent.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Market Heat Map */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
          <BarChart3 className="h-6 w-6 mr-2 text-duolingo-orange" />
          Market Heat Map
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {stocks.slice(0, 20).map((stock) => (
            <motion.div
              key={stock.id}
              whileHover={{ scale: 1.05 }}
              className={`p-4 rounded-xl text-center cursor-pointer transition-all ${
                stock.changePercent > 2 ? 'bg-duolingo-green text-white' :
                stock.changePercent > 0 ? 'bg-duolingo-green/20 text-duolingo-green' :
                stock.changePercent > -2 ? 'bg-duolingo-red/20 text-duolingo-red' :
                'bg-duolingo-red text-white'
              }`}
            >
              <div className="font-bold text-sm">{stock.symbol}</div>
              <div className="text-xs opacity-80">${stock.price.toFixed(2)}</div>
              <div className="text-xs font-medium">
                {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(1)}%
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Real-time Market Feed */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-duolingo-gray-800 flex items-center">
            <Activity className="h-6 w-6 mr-2 text-duolingo-green" />
            Live Market Feed
          </h3>
          <div className="flex items-center space-x-2 text-sm text-duolingo-gray-600">
            <div className="w-2 h-2 bg-duolingo-green rounded-full animate-pulse" />
            <span>Live</span>
            <Clock className="h-4 w-4" />
            <span>{new Date().toLocaleTimeString()}</span>
          </div>
        </div>
        
        <div className="max-h-64 overflow-y-auto space-y-2">
          {stocks
            .filter(s => Math.abs(s.changePercent) > 1)
            .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
            .slice(0, 10)
            .map((stock, index) => (
              <motion.div
                key={stock.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center justify-between p-3 hover:bg-duolingo-gray-50 rounded-xl transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-8 rounded-full ${
                    stock.changePercent >= 0 ? 'bg-duolingo-green' : 'bg-duolingo-red'
                  }`} />
                  <div>
                    <div className="font-bold text-duolingo-gray-800">{stock.symbol}</div>
                    <div className="text-sm text-duolingo-gray-600">{stock.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-duolingo-gray-800">${stock.price.toFixed(2)}</div>
                  <div className={`text-sm font-medium ${
                    stock.changePercent >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
                  }`}>
                    {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                  </div>
                </div>
              </motion.div>
            ))}
        </div>
      </motion.div>

      {/* Market Alerts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
          <AlertCircle className="h-6 w-6 mr-2 text-duolingo-orange" />
          Market Alerts
        </h3>
        
        <div className="space-y-3">
          {marketSentiment === 'bullish' && (
            <div className="bg-duolingo-green/10 rounded-xl p-4 border border-duolingo-green/20">
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-duolingo-green mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-green">Bullish Market Conditions</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Market showing strong upward momentum. Good time for growth investments.
                  </p>
                </div>
              </div>
            </div>
          )}

          {marketSentiment === 'bearish' && (
            <div className="bg-duolingo-red/10 rounded-xl p-4 border border-duolingo-red/20">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-duolingo-red mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-red">Bearish Market Conditions</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Market showing downward pressure. Consider defensive positions.
                  </p>
                </div>
              </div>
            </div>
          )}

          {Object.values(sectorPerformance).some(perf => Math.abs(perf) > 5) && (
            <div className="bg-duolingo-blue/10 rounded-xl p-4 border border-duolingo-blue/20">
              <div className="flex items-start space-x-3">
                <Activity className="h-5 w-5 text-duolingo-blue mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-blue">High Sector Volatility</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Some sectors showing significant movement. Monitor your exposure.
                  </p>
                </div>
              </div>
            </div>
          )}

          {marketStats.totalVolume > 50000000000 && (
            <div className="bg-duolingo-yellow/10 rounded-xl p-4 border border-duolingo-yellow/20">
              <div className="flex items-start space-x-3">
                <BarChart3 className="h-5 w-5 text-duolingo-yellow mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-yellow">High Trading Volume</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Unusually high trading activity detected. Market may be volatile.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default MarketDataFeed;