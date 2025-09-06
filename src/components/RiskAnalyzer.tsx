import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, AlertTriangle, TrendingUp, TrendingDown, Target,
  BarChart3, PieChart, Activity, Zap, Brain, Award,
  CheckCircle, XCircle, Info, ArrowRight, Calculator
} from 'lucide-react';
import { User } from '../types';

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
  volatility: number;
  dividend: number;
  fundamentals: any;
}

interface RiskAnalyzerProps {
  portfolio: Portfolio;
  stocks: Stock[];
  user: User;
}

interface RiskScenario {
  name: string;
  description: string;
  probability: number;
  impact: number;
  portfolioEffect: number;
  recommendations: string[];
}

const RiskAnalyzer: React.FC<RiskAnalyzerProps> = ({ portfolio, stocks, user }) => {
  const [selectedScenario, setSelectedScenario] = useState<RiskScenario | null>(null);
  const [showStressTest, setShowStressTest] = useState(false);

  const riskAnalysis = useMemo(() => {
    if (!portfolio.holdings.length) {
      return {
        overallRisk: 'Low',
        riskScore: 0,
        concentrationRisk: 0,
        sectorRisk: {},
        correlationRisk: 0,
        liquidityRisk: 0,
        scenarios: []
      };
    }

    // Calculate concentration risk
    const maxWeight = Math.max(...portfolio.holdings.map(h => h.weight));
    const concentrationRisk = maxWeight > 25 ? 'High' : maxWeight > 15 ? 'Medium' : 'Low';

    // Calculate sector risk
    const sectorWeights: { [sector: string]: number } = {};
    portfolio.holdings.forEach(holding => {
      const stock = stocks.find(s => s.id === holding.stockId);
      if (stock) {
        sectorWeights[stock.sector] = (sectorWeights[stock.sector] || 0) + holding.weight;
      }
    });

    const maxSectorWeight = Math.max(...Object.values(sectorWeights));
    const sectorRisk = maxSectorWeight > 40 ? 'High' : maxSectorWeight > 25 ? 'Medium' : 'Low';

    // Calculate correlation risk (simplified)
    const techWeight = sectorWeights['Technology'] || 0;
    const correlationRisk = techWeight > 50 ? 'High' : techWeight > 30 ? 'Medium' : 'Low';

    // Calculate liquidity risk
    const avgVolume = portfolio.holdings.reduce((sum, holding) => {
      const stock = stocks.find(s => s.id === holding.stockId);
      return sum + (stock?.volume || 0) * (holding.weight / 100);
    }, 0);
    const liquidityRisk = avgVolume < 1000000 ? 'High' : avgVolume < 5000000 ? 'Medium' : 'Low';

    // Generate risk scenarios
    const scenarios: RiskScenario[] = [
      {
        name: 'Market Crash (-20%)',
        description: 'Broad market decline of 20% across all sectors',
        probability: 15,
        impact: 85,
        portfolioEffect: -20 * (portfolio.riskScore / 100),
        recommendations: [
          'Increase cash position',
          'Add defensive stocks',
          'Consider hedging strategies',
          'Reduce high-beta positions'
        ]
      },
      {
        name: 'Tech Sector Correction (-30%)',
        description: 'Technology sector experiences significant correction',
        probability: 25,
        impact: techWeight,
        portfolioEffect: -(techWeight / 100) * 30,
        recommendations: [
          'Diversify away from tech',
          'Add value stocks',
          'Consider utilities sector',
          'Reduce growth exposure'
        ]
      },
      {
        name: 'Interest Rate Spike',
        description: 'Federal Reserve raises rates aggressively',
        probability: 30,
        impact: 60,
        portfolioEffect: -portfolio.riskScore * 0.15,
        recommendations: [
          'Reduce duration risk',
          'Add financial sector exposure',
          'Consider floating rate assets',
          'Reduce growth stocks'
        ]
      },
      {
        name: 'Inflation Surge',
        description: 'Inflation exceeds 6% annually',
        probability: 20,
        impact: 70,
        portfolioEffect: -portfolio.riskScore * 0.12,
        recommendations: [
          'Add commodity exposure',
          'Consider REIT investments',
          'Reduce fixed income',
          'Add inflation-protected securities'
        ]
      }
    ];

    const overallRiskScore = (
      (maxWeight > 25 ? 30 : maxWeight > 15 ? 15 : 5) +
      (maxSectorWeight > 40 ? 25 : maxSectorWeight > 25 ? 15 : 5) +
      (techWeight > 50 ? 20 : techWeight > 30 ? 10 : 0) +
      (avgVolume < 1000000 ? 20 : avgVolume < 5000000 ? 10 : 0)
    );

    const overallRisk = overallRiskScore > 60 ? 'High' : overallRiskScore > 30 ? 'Medium' : 'Low';

    return {
      overallRisk,
      riskScore: overallRiskScore,
      concentrationRisk,
      sectorRisk,
      correlationRisk,
      liquidityRisk,
      scenarios,
      sectorWeights
    };
  }, [portfolio, stocks]);

  const runStressTest = () => {
    setShowStressTest(true);
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'High': return 'text-duolingo-red bg-duolingo-red/10 border-duolingo-red/20';
      case 'Medium': return 'text-duolingo-yellow bg-duolingo-yellow/10 border-duolingo-yellow/20';
      case 'Low': return 'text-duolingo-green bg-duolingo-green/10 border-duolingo-green/20';
      default: return 'text-duolingo-gray-600 bg-duolingo-gray-100 border-duolingo-gray-200';
    }
  };

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'High': return <AlertTriangle className="h-5 w-5" />;
      case 'Medium': return <Info className="h-5 w-5" />;
      case 'Low': return <CheckCircle className="h-5 w-5" />;
      default: return <Shield className="h-5 w-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Risk Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-duolingo-purple/10 to-duolingo-red/10 rounded-2xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-duolingo-gray-800 flex items-center">
            <Shield className="h-6 w-6 mr-2 text-duolingo-purple" />
            Risk Analysis
          </h2>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={runStressTest}
            className="bg-gradient-to-r from-duolingo-purple to-duolingo-purple-dark text-white px-4 py-2 rounded-xl font-bold shadow-duolingo hover:shadow-duolingo-hover transition-all flex items-center space-x-2"
          >
            <Calculator className="h-5 w-5" />
            <span>Stress Test</span>
          </motion.button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className={`p-4 rounded-xl border-2 ${getRiskColor(riskAnalysis.overallRisk)}`}>
            <div className="flex items-center space-x-2 mb-2">
              {getRiskIcon(riskAnalysis.overallRisk)}
              <span className="font-bold">Overall Risk</span>
            </div>
            <div className="text-2xl font-bold">{riskAnalysis.overallRisk}</div>
            <div className="text-sm opacity-80">Score: {riskAnalysis.riskScore}/100</div>
          </div>

          <div className={`p-4 rounded-xl border-2 ${getRiskColor(riskAnalysis.concentrationRisk)}`}>
            <div className="flex items-center space-x-2 mb-2">
              {getRiskIcon(riskAnalysis.concentrationRisk)}
              <span className="font-bold">Concentration</span>
            </div>
            <div className="text-2xl font-bold">{riskAnalysis.concentrationRisk}</div>
            <div className="text-sm opacity-80">Position size risk</div>
          </div>

          <div className={`p-4 rounded-xl border-2 ${getRiskColor(riskAnalysis.sectorRisk)}`}>
            <div className="flex items-center space-x-2 mb-2">
              {getRiskIcon(riskAnalysis.sectorRisk)}
              <span className="font-bold">Sector Risk</span>
            </div>
            <div className="text-2xl font-bold">{riskAnalysis.sectorRisk}</div>
            <div className="text-sm opacity-80">Sector concentration</div>
          </div>

          <div className={`p-4 rounded-xl border-2 ${getRiskColor(riskAnalysis.liquidityRisk)}`}>
            <div className="flex items-center space-x-2 mb-2">
              {getRiskIcon(riskAnalysis.liquidityRisk)}
              <span className="font-bold">Liquidity</span>
            </div>
            <div className="text-2xl font-bold">{riskAnalysis.liquidityRisk}</div>
            <div className="text-sm opacity-80">Exit difficulty</div>
          </div>
        </div>
      </motion.div>

      {/* Risk Scenarios */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <Brain className="h-6 w-6 mr-2 text-duolingo-blue" />
          Risk Scenarios
        </h3>
        
        <div className="grid md:grid-cols-2 gap-4">
          {riskAnalysis.scenarios.map((scenario, index) => (
            <motion.div
              key={scenario.name}
              whileHover={{ scale: 1.02 }}
              onClick={() => setSelectedScenario(scenario)}
              className="bg-duolingo-gray-50 rounded-xl p-4 cursor-pointer hover:bg-duolingo-gray-100 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-duolingo-gray-800">{scenario.name}</h4>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                  scenario.probability > 25 ? 'bg-duolingo-red text-white' :
                  scenario.probability > 15 ? 'bg-duolingo-yellow text-white' :
                  'bg-duolingo-green text-white'
                }`}>
                  {scenario.probability}% chance
                </div>
              </div>
              
              <p className="text-sm text-duolingo-gray-600 mb-3">{scenario.description}</p>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-duolingo-gray-600">Portfolio Impact:</span>
                  <span className={`font-bold ${
                    scenario.portfolioEffect >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
                  }`}>
                    {scenario.portfolioEffect >= 0 ? '+' : ''}{scenario.portfolioEffect.toFixed(1)}%
                  </span>
                </div>
                
                <div className="w-full bg-duolingo-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${
                      scenario.portfolioEffect >= 0 ? 'bg-duolingo-green' : 'bg-duolingo-red'
                    }`}
                    style={{ 
                      width: `${Math.min(Math.abs(scenario.portfolioEffect) * 2, 100)}%`,
                      marginLeft: scenario.portfolioEffect < 0 ? `${100 - Math.min(Math.abs(scenario.portfolioEffect) * 2, 100)}%` : '0'
                    }}
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Portfolio Optimization Suggestions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <Target className="h-6 w-6 mr-2 text-duolingo-green" />
          Optimization Suggestions
        </h3>
        
        <div className="space-y-4">
          {/* Risk-based suggestions */}
          {riskAnalysis.overallRisk === 'High' && (
            <div className="bg-duolingo-red/10 rounded-xl p-4 border border-duolingo-red/20">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-duolingo-red mt-1" />
                <div className="flex-1">
                  <h4 className="font-medium text-duolingo-red mb-2">Reduce Portfolio Risk</h4>
                  <ul className="text-sm text-duolingo-gray-600 space-y-1">
                    <li>• Add defensive stocks (utilities, consumer staples)</li>
                    <li>• Reduce position sizes in volatile stocks</li>
                    <li>• Consider bonds or cash allocation</li>
                    <li>• Implement stop-loss orders</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {riskAnalysis.concentrationRisk === 'High' && (
            <div className="bg-duolingo-orange/10 rounded-xl p-4 border border-duolingo-orange/20">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-duolingo-orange mt-1" />
                <div className="flex-1">
                  <h4 className="font-medium text-duolingo-orange mb-2">Reduce Concentration Risk</h4>
                  <ul className="text-sm text-duolingo-gray-600 space-y-1">
                    <li>• Limit individual positions to 10-15% of portfolio</li>
                    <li>• Diversify across more stocks</li>
                    <li>• Consider index funds for broad exposure</li>
                    <li>• Rebalance oversized positions</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {portfolio.diversificationScore < 70 && (
            <div className="bg-duolingo-yellow/10 rounded-xl p-4 border border-duolingo-yellow/20">
              <div className="flex items-start space-x-3">
                <PieChart className="h-5 w-5 text-duolingo-yellow mt-1" />
                <div className="flex-1">
                  <h4 className="font-medium text-duolingo-yellow mb-2">Improve Diversification</h4>
                  <ul className="text-sm text-duolingo-gray-600 space-y-1">
                    <li>• Add exposure to underrepresented sectors</li>
                    <li>• Consider international stocks</li>
                    <li>• Add different asset classes (REITs, commodities)</li>
                    <li>• Balance growth and value stocks</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Positive feedback */}
          {riskAnalysis.overallRisk === 'Low' && portfolio.diversificationScore >= 80 && (
            <div className="bg-duolingo-green/10 rounded-xl p-4 border border-duolingo-green/20">
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-duolingo-green mt-1" />
                <div className="flex-1">
                  <h4 className="font-medium text-duolingo-green mb-2">Excellent Risk Management</h4>
                  <p className="text-sm text-duolingo-gray-600">
                    Your portfolio demonstrates strong risk management with good diversification 
                    and appropriate risk levels for your investment profile.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Advanced Risk Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <BarChart3 className="h-6 w-6 mr-2 text-duolingo-blue" />
          Advanced Risk Metrics
        </h3>
        
        <div className="grid md:grid-cols-3 gap-6">
          {/* Value at Risk */}
          <div className="bg-duolingo-gray-50 rounded-xl p-4">
            <h4 className="font-bold text-duolingo-gray-800 mb-3">Value at Risk (95%)</h4>
            <div className="text-center">
              <div className="text-2xl font-bold text-duolingo-red mb-1">
                ${(portfolio.totalValue * 0.05).toLocaleString()}
              </div>
              <div className="text-sm text-duolingo-gray-600">
                Maximum expected loss (1 day)
              </div>
            </div>
            <div className="mt-3 w-full bg-duolingo-gray-200 rounded-full h-2">
              <div className="bg-duolingo-red h-2 rounded-full" style={{ width: '5%' }} />
            </div>
          </div>

          {/* Expected Shortfall */}
          <div className="bg-duolingo-gray-50 rounded-xl p-4">
            <h4 className="font-bold text-duolingo-gray-800 mb-3">Expected Shortfall</h4>
            <div className="text-center">
              <div className="text-2xl font-bold text-duolingo-orange mb-1">
                ${(portfolio.totalValue * 0.08).toLocaleString()}
              </div>
              <div className="text-sm text-duolingo-gray-600">
                Average loss beyond VaR
              </div>
            </div>
            <div className="mt-3 w-full bg-duolingo-gray-200 rounded-full h-2">
              <div className="bg-duolingo-orange h-2 rounded-full" style={{ width: '8%' }} />
            </div>
          </div>

          {/* Maximum Drawdown */}
          <div className="bg-duolingo-gray-50 rounded-xl p-4">
            <h4 className="font-bold text-duolingo-gray-800 mb-3">Max Drawdown Risk</h4>
            <div className="text-center">
              <div className="text-2xl font-bold text-duolingo-purple mb-1">
                {(riskAnalysis.riskScore * 0.3).toFixed(1)}%
              </div>
              <div className="text-sm text-duolingo-gray-600">
                Potential peak-to-trough loss
              </div>
            </div>
            <div className="mt-3 w-full bg-duolingo-gray-200 rounded-full h-2">
              <div 
                className="bg-duolingo-purple h-2 rounded-full" 
                style={{ width: `${Math.min(riskAnalysis.riskScore * 0.3, 100)}%` }} 
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Sector Risk Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-duolingo-gray-800 mb-6 flex items-center">
          <PieChart className="h-6 w-6 mr-2 text-duolingo-purple" />
          Sector Risk Analysis
        </h3>
        
        <div className="space-y-4">
          {Object.entries(riskAnalysis.sectorWeights).map(([sector, weight]) => {
            const sectorStocks = stocks.filter(s => s.sector === sector);
            const avgRisk = sectorStocks.reduce((sum, s) => sum + s.riskScore, 0) / sectorStocks.length;
            const avgVolatility = sectorStocks.reduce((sum, s) => sum + s.volatility, 0) / sectorStocks.length;
            
            return (
              <div key={sector} className="bg-duolingo-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-duolingo-gray-800">{sector}</h4>
                  <div className="text-right">
                    <div className="text-lg font-bold text-duolingo-gray-800">{weight.toFixed(1)}%</div>
                    <div className="text-sm text-duolingo-gray-600">Portfolio weight</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="flex justify-between">
                      <span className="text-duolingo-gray-600">Avg Risk Score:</span>
                      <span className={`font-medium ${
                        avgRisk > 70 ? 'text-duolingo-red' :
                        avgRisk > 40 ? 'text-duolingo-yellow' :
                        'text-duolingo-green'
                      }`}>
                        {avgRisk.toFixed(0)}/100
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span className="text-duolingo-gray-600">Volatility:</span>
                      <span className="font-medium">{(avgVolatility * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
                
                <div className="mt-3 w-full bg-duolingo-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${
                      avgRisk > 70 ? 'bg-duolingo-red' :
                      avgRisk > 40 ? 'bg-duolingo-yellow' :
                      'bg-duolingo-green'
                    }`}
                    style={{ width: `${weight}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Scenario Detail Modal */}
      {selectedScenario && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedScenario(null)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-3xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-duolingo-gray-800">{selectedScenario.name}</h3>
              <button
                onClick={() => setSelectedScenario(null)}
                className="p-2 text-duolingo-gray-500 hover:text-duolingo-gray-700 rounded-xl hover:bg-duolingo-gray-100 transition-colors"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-duolingo-gray-50 rounded-xl p-4">
                <p className="text-duolingo-gray-700">{selectedScenario.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-duolingo-blue/10 rounded-xl p-4 text-center">
                  <div className="text-2xl font-bold text-duolingo-blue">{selectedScenario.probability}%</div>
                  <div className="text-sm text-duolingo-gray-600">Probability</div>
                </div>
                <div className="bg-duolingo-red/10 rounded-xl p-4 text-center">
                  <div className="text-2xl font-bold text-duolingo-red">
                    {selectedScenario.portfolioEffect.toFixed(1)}%
                  </div>
                  <div className="text-sm text-duolingo-gray-600">Portfolio Impact</div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-duolingo-gray-800 mb-3">Recommended Actions</h4>
                <div className="space-y-2">
                  {selectedScenario.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-center space-x-3 p-3 bg-duolingo-green/5 rounded-xl">
                      <CheckCircle className="h-5 w-5 text-duolingo-green" />
                      <span className="text-sm text-duolingo-gray-700">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-duolingo-yellow/10 rounded-xl p-4">
                <h4 className="font-bold text-duolingo-yellow mb-2">Estimated Portfolio Value</h4>
                <div className="text-center">
                  <div className="text-3xl font-bold text-duolingo-gray-800">
                    ${(portfolio.totalValue * (1 + selectedScenario.portfolioEffect / 100)).toLocaleString()}
                  </div>
                  <div className="text-sm text-duolingo-gray-600">
                    Change: {selectedScenario.portfolioEffect >= 0 ? '+' : ''}
                    ${(portfolio.totalValue * selectedScenario.portfolioEffect / 100).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Stress Test Modal */}
      {showStressTest && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowStressTest(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-3xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-duolingo-gray-800 flex items-center">
                <Calculator className="h-6 w-6 mr-2 text-duolingo-purple" />
                Portfolio Stress Test
              </h3>
              <button
                onClick={() => setShowStressTest(false)}
                className="p-2 text-duolingo-gray-500 hover:text-duolingo-gray-700 rounded-xl hover:bg-duolingo-gray-100 transition-colors"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-duolingo-gray-50 rounded-xl p-4">
                <h4 className="font-bold text-duolingo-gray-800 mb-3">Stress Test Results</h4>
                <p className="text-sm text-duolingo-gray-600 mb-4">
                  Analysis of how your portfolio would perform under various market conditions.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {riskAnalysis.scenarios.map((scenario, index) => (
                  <div key={scenario.name} className="bg-duolingo-gray-50 rounded-xl p-4">
                    <h5 className="font-bold text-duolingo-gray-800 mb-2">{scenario.name}</h5>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-duolingo-gray-600">Current Value:</span>
                        <span className="font-medium">${portfolio.totalValue.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-duolingo-gray-600">Stressed Value:</span>
                        <span className={`font-bold ${
                          scenario.portfolioEffect >= 0 ? 'text-duolingo-green' : 'text-duolingo-red'
                        }`}>
                          ${(portfolio.totalValue * (1 + scenario.portfolioEffect / 100)).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-duolingo-gray-600">Loss Amount:</span>
                        <span className="font-bold text-duolingo-red">
                          ${Math.abs(portfolio.totalValue * scenario.portfolioEffect / 100).toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full bg-duolingo-gray-200 rounded-full h-3">
                        <div 
                          className="bg-duolingo-red h-3 rounded-full transition-all duration-1000"
                          style={{ width: `${Math.min(Math.abs(scenario.portfolioEffect) * 2, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-duolingo-blue/10 rounded-xl p-6">
                <h4 className="font-bold text-duolingo-blue mb-3">Stress Test Summary</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-duolingo-gray-600">Worst Case Scenario:</span>
                    <div className="font-bold text-duolingo-red">
                      {Math.min(...riskAnalysis.scenarios.map(s => s.portfolioEffect)).toFixed(1)}% loss
                    </div>
                  </div>
                  <div>
                    <span className="text-duolingo-gray-600">Average Scenario:</span>
                    <div className="font-bold text-duolingo-gray-800">
                      {(riskAnalysis.scenarios.reduce((sum, s) => sum + s.portfolioEffect, 0) / riskAnalysis.scenarios.length).toFixed(1)}% impact
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default RiskAnalyzer;