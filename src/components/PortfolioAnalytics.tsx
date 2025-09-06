import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  PieChart, TrendingUp, TrendingDown, Target, Shield, 
  Award, AlertTriangle, CheckCircle, BarChart3, Activity,
  DollarSign, Percent, Calendar, Clock
} from 'lucide-react';

interface Portfolio {
  id: string;
  userId: string;
  name: string;
  totalValue: number;
  totalInvested: number;
  totalReturn: number;
  returnPercent: number;
  holdings: Holding[];
  riskScore: number;
  diversificationScore: number;
  createdAt: Date;
  lastUpdated: Date;
}

interface Holding {
  stockId: string;
  symbol: string;
  shares: number;
  avgCost: number;
  currentPrice: number;
  totalValue: number;
  unrealizedGain: number;
  unrealizedGainPercent: number;
  weight: number;
  purchaseDate: Date;
}

interface Stock {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePercent: number;
  riskScore: number;
  beta: number;
  dividend: number;
}

interface PortfolioAnalyticsProps {
  portfolio: Portfolio;
  stocks: Stock[];
}

const PortfolioAnalytics: React.FC<PortfolioAnalyticsProps> = ({ portfolio, stocks }) => {
  const analytics = useMemo(() => {
    if (!portfolio.holdings.length) {
      return {
        sectorAllocation: {},
        topHoldings: [],
        riskMetrics: {
          portfolioBeta: 0,
          sharpeRatio: 0,
          maxDrawdown: 0,
          volatility: 0
        },
        performance: {
          dailyReturn: 0,
          weeklyReturn: 0,
          monthlyReturn: 0,
          yearlyReturn: 0
        }
      };
    }

    // Calculate sector allocation
    const sectorAllocation: { [sector: string]: number } = {};
    portfolio.holdings.forEach(holding => {
      const stock = stocks.find(s => s.id === holding.stockId);
      if (stock) {
        sectorAllocation[stock.sector] = (sectorAllocation[stock.sector] || 0) + holding.weight;
      }
    });

    // Get top holdings
    const topHoldings = [...portfolio.holdings]
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 5);

    // Calculate risk metrics
    const portfolioBeta = portfolio.holdings.reduce((sum, holding) => {
      const stock = stocks.find(s => s.id === holding.stockId);
      return sum + (stock?.beta || 1) * (holding.weight / 100);
    }, 0);

    const portfolioVolatility = portfolio.holdings.reduce((sum, holding) => {
      const stock = stocks.find(s => s.id === holding.stockId);
      return sum + (stock?.riskScore || 50) * (holding.weight / 100);
    }, 0) / 100;

    // Simulate performance metrics
    const dailyReturn = (Math.random() - 0.5) * 4; // ±2%
    const weeklyReturn = dailyReturn * 5 + (Math.random() - 0.5) * 2;
    const monthlyReturn = weeklyReturn * 4 + (Math.random() - 0.5) * 5;
    const yearlyReturn = portfolio.returnPercent;

    return {
      sectorAllocation,
      topHoldings,
      riskMetrics: {
        portfolioBeta,
        sharpeRatio: yearlyReturn / (portfolioVolatility * 100 + 1), // Simplified Sharpe ratio
        maxDrawdown: Math.random() * 15, // Simulated max drawdown
        volatility: portfolioVolatility * 100
      },
      performance: {
        dailyReturn,
        weeklyReturn,
        monthlyReturn,
        yearlyReturn
      }
    };
  }, [portfolio, stocks]);

  const drawPieChart = (canvas: HTMLCanvasElement, data: { [key: string]: number }) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    const colors = [
      '#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', 
      '#06b6d4', '#f97316', '#84cc16', '#ec4899', '#6366f1'
    ];

    let currentAngle = -Math.PI / 2;
    const entries = Object.entries(data);

    entries.forEach(([sector, percentage], index) => {
      const sliceAngle = (percentage / 100) * 2 * Math.PI;
      
      ctx.fillStyle = colors[index % colors.length];
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.fill();

      // Draw sector label
      const labelAngle = currentAngle + sliceAngle / 2;
      const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
      const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(`${percentage.toFixed(1)}%`, labelX, labelY);

      currentAngle += sliceAngle;
    });
  };

  const pieChartRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (pieChartRef.current && Object.keys(analytics.sectorAllocation).length > 0) {
      drawPieChart(pieChartRef.current, analytics.sectorAllocation);
    }
  }, [analytics.sectorAllocation]);

  return (
    <div className="space-y-6">
      {/* Portfolio Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-duolingo-green/10 to-duolingo-blue/10 rounded-2xl p-6"
      >
        <h2 className="text-2xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <BarChart3 className="h-6 w-6 mr-2 text-duolingo-blue" />
          Portfolio Analytics
        </h2>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="bg-duolingo-green/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <DollarSign className="h-6 w-6 text-duolingo-green" />
            </div>
            <div className="text-2xl font-bold text-duolingo-gray-800">
              {portfolio.totalValue.toLocaleString()}
            </div>
            <div className="text-sm text-duolingo-gray-600">Total Value</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-blue/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Percent className="h-6 w-6 text-duolingo-blue" />
            </div>
            <div className={`text-2xl font-bold ${
              portfolio.returnPercent >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
            }`}>
              {portfolio.returnPercent >= 0 ? '+' : ''}{portfolio.returnPercent.toFixed(2)}%
            </div>
            <div className="text-sm text-duolingo-gray-600">Total Return</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-purple/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Shield className="h-6 w-6 text-duolingo-purple" />
            </div>
            <div className={`text-2xl font-bold ${
              portfolio.riskScore <= 30 ? 'text-duolingo-green' :
              portfolio.riskScore <= 60 ? 'text-duolingo-yellow' :
              'text-duolingo-red'
            }`}>
              {portfolio.riskScore}
            </div>
            <div className="text-sm text-duolingo-gray-600">Risk Score</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-orange/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Target className="h-6 w-6 text-duolingo-orange" />
            </div>
            <div className={`text-2xl font-bold ${
              portfolio.diversificationScore >= 80 ? 'text-duolingo-green' :
              portfolio.diversificationScore >= 60 ? 'text-duolingo-yellow' :
              'text-duolingo-red'
            }`}>
              {portfolio.diversificationScore}
            </div>
            <div className="text-sm text-duolingo-gray-600">Diversification</div>
          </div>
        </div>
      </motion.div>

      {/* Holdings and Sector Allocation */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Top Holdings */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-6 shadow-lg"
        >
          <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
            <Award className="h-5 w-5 mr-2 text-duolingo-yellow" />
            Top Holdings
          </h3>
          
          {analytics.topHoldings.length === 0 ? (
            <div className="text-center py-8 text-duolingo-gray-500">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No holdings yet. Start investing!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {analytics.topHoldings.map((holding, index) => {
                const stock = stocks.find(s => s.id === holding.stockId);
                return (
                  <div key={holding.stockId} className="flex items-center justify-between p-3 bg-duolingo-gray-50 rounded-xl">
                    <div className="flex items-center space-x-3">
                      <div className="text-center">
                        <div className="font-bold text-duolingo-gray-800">{holding.symbol}</div>
                        <div className="text-xs text-duolingo-gray-600">{holding.shares.toFixed(2)} shares</div>
                      </div>
                      <div>
                        <div className="font-medium text-duolingo-gray-800">{stock?.name}</div>
                        <div className="text-sm text-duolingo-gray-600">
                          Avg: ${holding.avgCost.toFixed(2)} • Weight: {holding.weight.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-duolingo-gray-800">
                        ${holding.totalValue.toLocaleString()}
                      </div>
                      <div className={`text-sm font-medium ${
                        holding.unrealizedGainPercent >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
                      }`}>
                        {holding.unrealizedGainPercent >= 0 ? '+' : ''}{holding.unrealizedGainPercent.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Sector Allocation */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-lg"
        >
          <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
            <PieChart className="h-5 w-5 mr-2 text-duolingo-purple" />
            Sector Allocation
          </h3>
          
          {Object.keys(analytics.sectorAllocation).length === 0 ? (
            <div className="text-center py-8 text-duolingo-gray-500">
              <PieChart className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No sector data available</p>
            </div>
          ) : (
            <div className="space-y-4">
              <canvas ref={pieChartRef} className="w-full h-48" />
              <div className="space-y-2">
                {Object.entries(analytics.sectorAllocation).map(([sector, percentage], index) => {
                  const colors = [
                    'bg-duolingo-green', 'bg-duolingo-blue', 'bg-duolingo-yellow', 
                    'bg-duolingo-red', 'bg-duolingo-purple', 'bg-duolingo-orange'
                  ];
                  return (
                    <div key={sector} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${colors[index % colors.length]}`} />
                        <span className="text-sm font-medium text-duolingo-gray-800">{sector}</span>
                      </div>
                      <span className="text-sm font-bold text-duolingo-gray-800">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Performance Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <Activity className="h-5 w-5 mr-2 text-duolingo-green" />
          Performance Analysis
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="bg-duolingo-green/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Calendar className="h-6 w-6 text-duolingo-green" />
            </div>
            <div className={`text-xl font-bold ${
              analytics.performance.dailyReturn >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
            }`}>
              {analytics.performance.dailyReturn >= 0 ? '+' : ''}{analytics.performance.dailyReturn.toFixed(2)}%
            </div>
            <div className="text-sm text-duolingo-gray-600">Daily Return</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-blue/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Clock className="h-6 w-6 text-duolingo-blue" />
            </div>
            <div className={`text-xl font-bold ${
              analytics.performance.weeklyReturn >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
            }`}>
              {analytics.performance.weeklyReturn >= 0 ? '+' : ''}{analytics.performance.weeklyReturn.toFixed(2)}%
            </div>
            <div className="text-sm text-duolingo-gray-600">Weekly Return</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-purple/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <TrendingUp className="h-6 w-6 text-duolingo-purple" />
            </div>
            <div className={`text-xl font-bold ${
              analytics.performance.monthlyReturn >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
            }`}>
              {analytics.performance.monthlyReturn >= 0 ? '+' : ''}{analytics.performance.monthlyReturn.toFixed(2)}%
            </div>
            <div className="text-sm text-duolingo-gray-600">Monthly Return</div>
          </div>
          
          <div className="text-center">
            <div className="bg-duolingo-yellow/20 p-3 rounded-xl w-fit mx-auto mb-2">
              <Award className="h-6 w-6 text-duolingo-yellow" />
            </div>
            <div className={`text-xl font-bold ${
              analytics.performance.yearlyReturn >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
            }`}>
              {analytics.performance.yearlyReturn >= 0 ? '+' : ''}{analytics.performance.yearlyReturn.toFixed(2)}%
            </div>
            <div className="text-sm text-duolingo-gray-600">Total Return</div>
          </div>
        </div>
      </motion.div>

      {/* Risk Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <Shield className="h-5 w-5 mr-2 text-duolingo-purple" />
          Risk Analysis
        </h3>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="bg-duolingo-gray-50 rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-duolingo-gray-600">Portfolio Beta</span>
                <span className="font-bold text-duolingo-gray-800">
                  {analytics.riskMetrics.portfolioBeta.toFixed(2)}
                </span>
              </div>
              <div className="w-full bg-duolingo-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    analytics.riskMetrics.portfolioBeta > 1.2 ? 'bg-duolingo-red' :
                    analytics.riskMetrics.portfolioBeta > 0.8 ? 'bg-duolingo-yellow' :
                    'bg-duolingo-green'
                  }`}
                  style={{ width: `${Math.min(analytics.riskMetrics.portfolioBeta * 50, 100)}%` }}
                />
              </div>
              <p className="text-xs text-duolingo-gray-500 mt-1">
                {analytics.riskMetrics.portfolioBeta > 1 ? 'More volatile than market' : 'Less volatile than market'}
              </p>
            </div>

            <div className="bg-duolingo-gray-50 rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-duolingo-gray-600">Sharpe Ratio</span>
                <span className="font-bold text-duolingo-gray-800">
                  {analytics.riskMetrics.sharpeRatio.toFixed(2)}
                </span>
              </div>
              <div className="w-full bg-duolingo-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    analytics.riskMetrics.sharpeRatio > 1 ? 'bg-duolingo-green' :
                    analytics.riskMetrics.sharpeRatio > 0.5 ? 'bg-duolingo-yellow' :
                    'bg-duolingo-red'
                  }`}
                  style={{ width: `${Math.min(analytics.riskMetrics.sharpeRatio * 50, 100)}%` }}
                />
              </div>
              <p className="text-xs text-duolingo-gray-500 mt-1">
                Risk-adjusted return measure
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-duolingo-gray-50 rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-duolingo-gray-600">Max Drawdown</span>
                <span className="font-bold text-duolingo-red">
                  -{analytics.riskMetrics.maxDrawdown.toFixed(2)}%
                </span>
              </div>
              <div className="w-full bg-duolingo-gray-200 rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-duolingo-red"
                  style={{ width: `${Math.min(analytics.riskMetrics.maxDrawdown * 5, 100)}%` }}
                />
              </div>
              <p className="text-xs text-duolingo-gray-500 mt-1">
                Largest peak-to-trough decline
              </p>
            </div>

            <div className="bg-duolingo-gray-50 rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-duolingo-gray-600">Volatility</span>
                <span className="font-bold text-duolingo-gray-800">
                  {analytics.riskMetrics.volatility.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-duolingo-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    analytics.riskMetrics.volatility > 25 ? 'bg-duolingo-red' :
                    analytics.riskMetrics.volatility > 15 ? 'bg-duolingo-yellow' :
                    'bg-duolingo-green'
                  }`}
                  style={{ width: `${Math.min(analytics.riskMetrics.volatility * 2, 100)}%` }}
                />
              </div>
              <p className="text-xs text-duolingo-gray-500 mt-1">
                Price movement variability
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Portfolio Recommendations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-4 flex items-center">
          <AlertTriangle className="h-5 w-5 mr-2 text-duolingo-orange" />
          Portfolio Recommendations
        </h3>
        
        <div className="space-y-4">
          {portfolio.diversificationScore < 70 && (
            <div className="bg-duolingo-orange/10 rounded-xl p-4 border border-duolingo-orange/20">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-duolingo-orange mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-orange">Improve Diversification</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Your portfolio is concentrated in few sectors. Consider diversifying across different industries.
                  </p>
                </div>
              </div>
            </div>
          )}

          {portfolio.riskScore > 70 && (
            <div className="bg-duolingo-red/10 rounded-xl p-4 border border-duolingo-red/20">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-duolingo-red mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-red">High Risk Portfolio</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Your portfolio has high risk. Consider adding some stable, low-beta stocks.
                  </p>
                </div>
              </div>
            </div>
          )}

          {analytics.riskMetrics.portfolioBeta > 1.5 && (
            <div className="bg-duolingo-yellow/10 rounded-xl p-4 border border-duolingo-yellow/20">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-duolingo-yellow mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-yellow">High Beta Exposure</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Your portfolio is highly sensitive to market movements. Consider defensive stocks.
                  </p>
                </div>
              </div>
            </div>
          )}

          {portfolio.diversificationScore >= 80 && portfolio.riskScore <= 50 && (
            <div className="bg-duolingo-green/10 rounded-xl p-4 border border-duolingo-green/20">
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-duolingo-green mt-1" />
                <div>
                  <h4 className="font-medium text-duolingo-green">Well-Balanced Portfolio</h4>
                  <p className="text-sm text-duolingo-gray-600 mt-1">
                    Your portfolio shows good diversification and appropriate risk levels.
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

export default PortfolioAnalytics;