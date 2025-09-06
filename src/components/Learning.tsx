import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Play, CheckCircle, Star, Trophy, Target, Lightbulb, Users, TrendingUp, Award, ArrowRight, ArrowLeft, X, Volume2, VolumeX, Check, AlertCircle } from 'lucide-react';
import { User, LearningModule, Lesson, Quiz, QuizQuestion, InteractiveElement } from '../types';
import { learningModules } from '../data/learningModules';

interface LearningProps {
  user: User;
  onLearningComplete: (pointsEarned: number) => void;
  onUserUpdate: (user: User) => void;
}

const Learning: React.FC<LearningProps> = ({ user, onLearningComplete, onUserUpdate }) => {
  const [selectedModule, setSelectedModule] = useState<LearningModule | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<{ [key: string]: number }>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [isLessonComplete, setIsLessonComplete] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [interactiveState, setInteractiveState] = useState<{[key: string]: any}>({});
  const [interactiveResults, setInteractiveResults] = useState<{[key: string]: boolean}>({});
  const [userLevel, setUserLevel] = useState(user.level || 1);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [economyPoints, setEconomyPoints] = useState(1000); // CS2-like economy for "buying" hints or power-ups
  const [activeAgents, setActiveAgents] = useState<string[]>([]); // Valorant agents for abilities in lessons
  const [roundNumber, setRoundNumber] = useState(1); // CS2 rounds for quizzes
  const [timeLeft, setTimeLeft] = useState(30);
  const [shake, setShake] = useState(false);
  const [playerHealth, setPlayerHealth] = useState(100); // Add health for competitive feel
  const [flash, setFlash] = useState(false); // Muzzle flash effect

  useEffect(() => {
    if (!(selectedLesson?.quiz && !showResults) || showFeedback) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleAnswerSelect(-1); // invalid answer, wrong
          setEconomyPoints(prev => Math.max(0, prev - 200)); // time out penalty
          setPlayerHealth(prev => Math.max(0, prev - 20)); // Lose health on timeout
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showFeedback, currentQuestionIndex, selectedLesson]);

  useEffect(() => {
    if (!(selectedLesson?.quiz && !showResults)) return;
    setTimeLeft(30);
    setShake(false);
  }, [currentQuestionIndex, selectedLesson]);

  useEffect(() => {
    if (playerHealth <= 0) {
      setShowResults(true); // Game over if health reaches 0
      setQuizScore(0); // Fail the quiz
    }
  }, [playerHealth]);

  const handleModuleSelect = (module: LearningModule) => {
    if (module.requiredLevel > userLevel) {
      alert(`You need to reach level ${module.requiredLevel} to access this module. Current level: ${userLevel}`);
      return;
    }
    setSelectedModule(module);
    setSelectedLesson(null);
    setShowQuiz(false);
    setEconomyPoints(1600); // Reset economy like CS2 round start
    setActiveAgents(['Jett', 'Phoenix']); // Default Valorant agents
  };

  const getModuleProgress = (moduleId: string) => {
    const completedLessons = user.learningProgress.completedLessons.filter(
      lessonId => learningModules.find(m => m.lessons.some(l => l.id === lessonId))?.id === moduleId
    );
    const totalLessons = learningModules.find(m => m.id === moduleId)?.lessons.length || 0;
    return totalLessons > 0 ? (completedLessons.length / totalLessons) * 100 : 0;
  };

  const isLessonCompleted = (lessonId: string) => {
    return user.learningProgress.completedLessons.includes(lessonId);
  };

  const handleStartLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setCurrentQuestionIndex(0);
    setSelectedAnswers([]);
    setShowResults(false);
    setQuizScore(0);
    setIsLessonComplete(false);
    setShowFeedback(false);
    setIsCorrect(false);
    setRoundNumber(1); // Start at round 1 like CS2
    setPlayerHealth(100); // Reset health
  };

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQuestionIndex] = answerIndex;
    setSelectedAnswers(newAnswers);

    const correct = answerIndex === selectedLesson?.quiz?.questions[currentQuestionIndex].correctAnswer;
    setIsCorrect(correct);
    setShowFeedback(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 100); // Muzzle flash duration

    if (soundEnabled) {
      // Play Valorant-style hit/miss sounds from online
      // const sound = new Audio(correct ? 'https://example.com/valorant-hit.mp3' : 'https://example.com/valorant-miss.mp3');
      // sound.play();
    }

    // CS2 economy: Reward points on correct, deduct on wrong
    if (correct) {
      setEconomyPoints(prev => prev + 300); // Kill reward
    } else {
      setEconomyPoints(prev => Math.max(0, prev - 100)); // Penalty
      setPlayerHealth(prev => Math.max(0, prev - 10)); // Lose health on miss
    }
  };

  const handleNextQuestion = () => {
    if (showFeedback) {
      setShowFeedback(false);
      setRoundNumber(prev => prev + 1); // Next round
      if (selectedLesson?.quiz && currentQuestionIndex < selectedLesson.quiz.questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      } else {
        handleQuizComplete();
      }
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setShowFeedback(false);
      setRoundNumber(prev => Math.max(1, prev - 1));
    }
  };

  const handleQuizComplete = () => {
    if (!selectedLesson?.quiz) return;

    let score = 0;
    selectedLesson.quiz.questions.forEach((question, index) => {
      if (selectedAnswers[index] === question.correctAnswer) {
        score += question.points;
      }
    });

    const totalPossiblePoints = selectedLesson.quiz.questions.reduce((sum, q) => sum + q.points, 0);
    const percentage = (score / totalPossiblePoints) * 100;
    
    setQuizScore(percentage);
    setShowResults(true);

    if (percentage >= selectedLesson.quiz.passingScore) {
      setIsLessonComplete(true);
      
      if (!isLessonCompleted(selectedLesson.id)) {
        const updatedProgress = {
          ...user.learningProgress,
          completedLessons: [...user.learningProgress.completedLessons, selectedLesson.id],
          totalLessonsCompleted: user.learningProgress.totalLessonsCompleted + 1,
          pointsFromLearning: user.learningProgress.pointsFromLearning + selectedLesson.pointsReward + economyPoints, // Add economy bonus
          quizScores: {
            ...user.learningProgress.quizScores,
            [selectedLesson.id]: percentage
          }
        };

        if (percentage === 100) {
          updatedProgress.perfectQuizzes = user.learningProgress.perfectQuizzes + 1;
        }

        const updatedUser = {
          ...user,
          learningProgress: updatedProgress,
          totalScore: user.totalScore + selectedLesson.pointsReward + economyPoints
        };

        onUserUpdate(updatedUser);
        onLearningComplete(selectedLesson.pointsReward + economyPoints);
      }
        
      setTimeout(() => {
        setSelectedLesson(null);
      }, 2000);
    }
  };

  const handleRetakeQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswers([]);
    setShowResults(false);
    setQuizScore(0);
    setIsLessonComplete(false);
    setShowFeedback(false);
    setEconomyPoints(800); // Eco round on retake
    setRoundNumber(1);
    setPlayerHealth(100);
  };

  const handleBackToModules = () => {
    setSelectedModule(null);
    setSelectedLesson(null);
  };

  const handleBackToLessons = () => {
    setSelectedLesson(null);
  };

  // Enhanced interactive with Valorant abilities
  const handleItemClick = (itemId: string, elementId: string, element: InteractiveElement) => {
    const currentState = interactiveState[elementId] || {};
    
    // Valorant agent ability integration (e.g., use 'Phoenix' for flash/reveal)
    if (activeAgents.includes('Phoenix') && element.type === 'click-reveal') {
      // Flash to reveal all for a cost
      if (economyPoints >= 200) {
        setEconomyPoints(prev => prev - 200);
        const newState = {};
        element.data.items.forEach(item => {
          newState[item.id] = true;
        });
        setInteractiveState({
          ...interactiveState,
          [elementId]: newState
        });
        return;
      }
    }

    // Rest of the logic...
    if (element.type === 'drag-drop' || element.type === 'dnd' || element.type === 'click-sort') {
      if (currentState[itemId]) {
        const newState = { ...currentState };
        delete newState[itemId];
        setInteractiveState({
          ...interactiveState,
          [elementId]: newState
        });
        return;
      }
      
      let targetCategory = null;
      
      if (element.correctAnswer && typeof element.correctAnswer === 'object') {
        for (const [categoryId, items] of Object.entries(element.correctAnswer)) {
          if (Array.isArray(items) && items.includes(itemId)) {
            targetCategory = categoryId;
            break;
          }
        }
      } else if (Array.isArray(element.correctAnswer)) {
        targetCategory = 'correct';
      }
      
      if (targetCategory) {
        const newState = {
          ...currentState,
          [itemId]: targetCategory
        };
        
        setInteractiveState({
          ...interactiveState,
          [elementId]: newState
        });
      } else {
        if (element.data.categories && element.data.categories.length > 0) {
          const firstCategory = element.data.categories[0];
          const newState = {
            ...currentState,
            [itemId]: firstCategory.id
          };
          
          setInteractiveState({
            ...interactiveState,
            [elementId]: newState
          });
        } else {
          const newState = {
            ...currentState,
            [itemId]: 'placed'
          };
          
          setInteractiveState({
            ...interactiveState,
            [elementId]: newState
          });
        }
      }
    } else if (element.type === 'click-reveal') {
      const newState = {
        ...currentState,
        [itemId]: !currentState[itemId]
      };
      
      setInteractiveState({
        ...interactiveState,
        [elementId]: newState
      });
    } else if (element.type === 'matching') {
      const selectedItems = currentState.selected || [];
      
      if (selectedItems.includes(itemId)) {
        const newSelected = selectedItems.filter(id => id !== itemId);
        setInteractiveState({
          ...interactiveState,
          [elementId]: { ...currentState, selected: newSelected }
        });
      } else if (selectedItems.length < 2) {
        const newSelected = [...selectedItems, itemId];
        setInteractiveState({
          ...interactiveState,
          [elementId]: { ...currentState, selected: newSelected }
        });
        
        if (newSelected.length === 2) {
          setTimeout(() => {
            const [item1, item2] = newSelected;
            const isMatch = checkMatchingPair(item1, item2, element);
            
            if (isMatch) {
              const matched = currentState.matched || [];
              setInteractiveState({
                ...interactiveState,
                [elementId]: { 
                  ...currentState, 
                  selected: [], 
                  matched: [...matched, item1, item2] 
                }
              });
            } else {
              setInteractiveState({
                ...interactiveState,
                [elementId]: { ...currentState, selected: [] }
              });
            }
          }, 1000);
        }
      }
    } else if (element.type === 'slider') {
      const value = parseInt(itemId) || 0;
      setInteractiveState({
        ...interactiveState,
        [elementId]: { ...currentState, value }
      });
    } else if (element.type === 'shooting') {
      const newState = { ...currentState, selected: itemId };
      setInteractiveState({
        ...interactiveState,
        [elementId]: newState
      });
      setTimeout(() => {
        checkInteractiveAnswer(elementId, element);
      }, 500);
    } else if (element.type === 'strategy') {
      const choices = currentState.choices || [];
      const newState = { ...currentState, choices: [...choices, itemId] };
      setInteractiveState({
        ...interactiveState,
        [elementId]: newState
      });
    } else if (element.type === 'bomb-defuse') { // New CS2-inspired interactive
      // Defuse logic: Select correct wire
      if (economyPoints >= 300) {
        setEconomyPoints(prev => prev - 300); // Kit cost
      }
      const isCorrectWire = itemId === element.correctAnswer;
      setInteractiveResults({
        ...interactiveResults,
        [elementId]: isCorrectWire
      });
      if (isCorrectWire) {
        setEconomyPoints(prev => prev + 800); // Defuse reward
      }
    }
  };
  
  const checkMatchingPair = (item1: string, item2: string, element: InteractiveElement) => {
    if (element.correctAnswer && typeof element.correctAnswer === 'object') {
      for (const [key, value] of Object.entries(element.correctAnswer)) {
        if ((key === item1 && value === item2) || (key === item2 && value === item1)) {
          return true;
        }
      }
    }
    return false;
  };
  
  const checkInteractiveAnswer = (elementId: string, element: InteractiveElement) => {
    const currentState = interactiveState[elementId] || {};
    let isCorrect = false;
    
    if (element.type === 'drag-drop' || element.type === 'dnd' || element.type === 'click-sort') {
      if (Array.isArray(element.correctAnswer)) {
        isCorrect = element.correctAnswer.every(id => currentState[id] !== undefined);
      } else if (typeof element.correctAnswer === 'object') {
        const allItems = (element.data.items || []);
        let correctPlacements = 0;
        let totalItems = allItems.length;
        
        for (const item of allItems) {
          const itemPlacement = currentState[item.id];
          if (itemPlacement) {
            for (const [categoryId, correctItems] of Object.entries(element.correctAnswer)) {
              if (Array.isArray(correctItems) && correctItems.includes(item.id)) {
                if (itemPlacement === categoryId) {
                  correctPlacements++;
                }
                break;
              }
            }
          }
        }
        
        isCorrect = correctPlacements === totalItems;
      }
    } else if (element.type === 'click-reveal') {
      if (Array.isArray(element.correctAnswer)) {
        isCorrect = element.correctAnswer.every(id => currentState[id] === true);
      }
    } else if (element.type === 'matching') {
      const matched = currentState.matched || [];
      const totalItems = element.data.items ? element.data.items.length : 0;
      isCorrect = matched.length === totalItems;
    } else if (element.type === 'slider') {
      const currentValue = currentState.value || 0;
      isCorrect = currentValue === element.correctAnswer;
    } else if (element.type === 'fill-blank') {
      if (typeof element.correctAnswer === 'object') {
        isCorrect = Object.entries(element.correctAnswer).every(([key, value]) => 
          currentState[key] && currentState[key].toLowerCase().trim() === value.toLowerCase().trim()
        );
      }
    } else if (element.type === 'shooting') {
      isCorrect = currentState.selected === element.correctAnswer;
    } else if (element.type === 'strategy') {
      isCorrect = JSON.stringify(currentState.choices) === JSON.stringify(element.correctAnswer);
    }
    
    setInteractiveResults({
      ...interactiveResults,
      [elementId]: isCorrect
    });
    
    // Economy reward for correct interactive
    if (isCorrect) {
      setEconomyPoints(prev => prev + 500); // Objective complete reward
    }
    
    return isCorrect;
  };
  
  const resetInteractiveElement = (elementId: string) => {
    const newState = { ...interactiveState };
    delete newState[elementId];
    setInteractiveState(newState);
    
    const newResults = { ...interactiveResults };
    delete newResults[elementId];
    setInteractiveResults(newResults);
  };
  
  const areAllInteractiveElementsCorrect = () => {
    if (!selectedLesson?.interactiveElements) return false;
    
    return selectedLesson.interactiveElements.every(element => 
      interactiveResults[element.id] === true
    );
  };

  const getFunFacts = (lessonId: string) => {
    const facts = [
      { emoji: '💰', title: 'Teen Millionaires', description: 'Over 1,000 teenagers become millionaires every year through business!' },
      { emoji: '🚀', title: 'Young Founders', description: 'Facebook was started by a 19-year-old, Snapchat by 21-year-olds!' },
      { emoji: '📱', title: 'App Success', description: 'The average successful app makes $10,000+ per month!' },
      { emoji: '🎯', title: 'Business Ideas', description: 'Most successful businesses solve simple, everyday problems!' },
      { emoji: '💡', title: 'Innovation Speed', description: 'New businesses are created every 2 minutes in the US!' },
      { emoji: '🌟', title: 'Teen Power', description: 'Teens spend over $143 billion annually - huge market power!' }
    ];
    return facts.slice(0, 4);
  };

  const getSuccessStories = (lessonId: string) => {
    const stories = [
      {
        name: 'Emma Chen',
        age: 17,
        achievement: 'Made $50K with eco-friendly phone cases',
        story: 'Started selling biodegradable phone cases at school, now ships worldwide!',
        lesson: 'Start small, think big - solve problems you see daily',
        image: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        name: 'Marcus Johnson',
        age: 16,
        achievement: 'Built tutoring app with 10K+ users',
        story: 'Created an app to connect students for peer tutoring after struggling in math.',
        lesson: 'Your biggest problems can become your biggest opportunities',
        image: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ];
    return stories;
  };

  const getVisualCards = (lessonId: string) => {
    const cards = [
      { icon: '💼', title: 'Business Model', description: 'How you make money', category: 'Strategy' },
      { icon: '🎯', title: 'Target Market', description: 'Who buys your product', category: 'Marketing' },
      { icon: '💰', title: 'Revenue Streams', description: 'Different ways to earn', category: 'Finance' },
      { icon: '🚀', title: 'Growth Hacking', description: 'Smart ways to grow fast', category: 'Growth' },
      { icon: '🤝', title: 'Partnerships', description: 'Team up for success', category: 'Strategy' },
      { icon: '📊', title: 'Analytics', description: 'Measure what matters', category: 'Data' }
    ];
    return cards;
  };

  const getProTips = (lessonId: string) => {
    const tips = [
      {
        emoji: '🎯',
        title: 'Start with ONE problem',
        description: 'Focus on solving one specific problem really well before expanding.',
        actionable: 'Write down 3 problems you face daily, pick the most annoying one'
      },
      {
        emoji: '💬',
        title: 'Talk to customers FIRST',
        description: 'Validate your idea by talking to potential customers before building anything.',
        actionable: 'Interview 10 people about the problem you want to solve'
      },
      {
        emoji: '📱',
        title: 'Use social media smartly',
        description: 'Build your audience while developing your product - document the journey!',
        actionable: 'Post daily updates about your business journey on TikTok/Instagram'
      }
    ];
    return tips;
  };

  const getChallenge = (lessonId: string) => {
    const challenges = [
      {
        title: 'Find 3 Business Problems Today',
        description: 'Look around your school, home, or community. What problems do you notice that could be solved with a business?',
        points: 50,
        timeEstimate: '30 minutes'
      },
      {
        title: 'Interview 5 Potential Customers',
        description: 'Pick one problem and ask 5 people about it. Do they have this problem? How do they currently solve it?',
        points: 100,
        timeEstimate: '1 hour'
      }
    ];
    return challenges[Math.floor(Math.random() * challenges.length)];
  };

  // Render interactive element with online images
  const renderInteractiveElement = (element: InteractiveElement) => {
    const currentState = interactiveState[element.id] || {};
    
    const valorantStyle = {
      backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', // Online Valorant map bg
      backgroundSize: 'cover',
      border: '2px solid #ff4655' // Valorant red
    };
    
    if (element.type === 'drag-drop' || element.type === 'dnd' || element.type === 'click-sort') {
      
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl">
            {/* Source items */}
            <div className="mb-6">
              <h4 className="font-bold text-lg mb-3 text-center text-white">Click items to sort them:</h4>
              <div className="flex flex-wrap gap-3 p-4 bg-black/50 rounded-lg min-h-[100px] justify-center">
                {(element.data.items || []).map((item: any) => {
                  // Only show items that haven't been moved to categories
                  if (currentState[item.id]) return null;
                  
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(item.id, element.id, element)}
                      className="bg-[#ff4655] p-3 rounded-lg text-center shadow-sm hover:bg-[#ffd700] hover:text-black transition-all cursor-pointer transform hover:scale-105"
                      title="Click to sort this item"
                    >
                      <div className="text-2xl mb-1">{item.emoji}</div>
                      <p className="text-sm font-medium text-white">{item.text}</p>
                      {item.price && <p className="text-xs text-white">${item.price}</p>}
                    </button>
                  );
                })}
              </div>
            </div>
            
            {/* Categories/slots */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {element.data.categories && element.data.categories.length > 0 ? (
                element.data.categories.map((category: any) => (
                  <div key={category.id} className="flex flex-col">
                    <h4 className="font-bold text-lg mb-2 text-center text-white">{category.name}</h4>
                    <div className="bg-black/50 p-4 rounded-lg border-2 border-dashed border-[#ff4655] min-h-[150px]">
                      <div className="flex flex-wrap gap-2">
                        {(element.data.items || []).map((item: any) => {
                          if (currentState[item.id] !== category.id) return null;
                          
                          return (
                            <button
                              key={item.id}
                              onClick={() => handleItemClick(item.id, element.id, element)}
                              className="bg-[#ff4655] p-3 rounded-lg text-center shadow-sm hover:bg-red-700 hover:text-white transition-all cursor-pointer"
                              title="Click to remove"
                            >
                              <div className="text-2xl mb-1">{item.emoji}</div>
                              <p className="text-sm font-medium text-white">{item.text}</p>
                              {item.price && <p className="text-xs text-white">${item.price}</p>}
                            </button>
                          );
                        })}
                      </div>
                      {Object.entries(currentState).filter(([_, cat]) => cat === category.id).length === 0 && (
                        <p className="text-gray-300 text-center text-sm mt-8">
                          {category.name === 'NEEDS (Survival Items)' ? 'Click survival items to place them here' : 'Click luxury items to place them here'}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col col-span-2">
                  <h4 className="font-bold text-lg mb-2 text-center text-white">Your Answer</h4>
                  <div className="bg-black/50 p-4 rounded-lg border-2 border-dashed border-[#ff4655] min-h-[150px]">
                    <div className="flex flex-wrap gap-2">
                      {(element.data.items || []).map((item: any) => {
                        if (currentState[item.id] !== 'correct') return null;
                        
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleItemClick(item.id, element.id, element)}
                            className="bg-[#ff4655] p-3 rounded-lg text-center shadow-sm hover:bg-red-700 hover:text-white transition-all cursor-pointer"
                            title="Click to remove this item"
                          >
                            <div className="text-2xl mb-1">{item.emoji}</div>
                            <p className="text-sm font-medium text-white">{item.text}</p>
                            {item.price && <p className="text-xs text-white">${item.price}</p>}
                          </button>
                        );
                      })}
                    </div>
                    {Object.keys(currentState).length === 0 && (
                      <p className="text-gray-300 text-center text-sm mt-8">Click items above to place them here</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={() => resetInteractiveElement(element.id)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
              >
                <X size={16} />
                <span>Reset</span>
              </button>
              
              <button
                onClick={() => checkInteractiveAnswer(element.id, element)}
                className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
              >
                <Check size={16} />
                <span>Check Answer</span>
              </button>
            </div>
            
            {/* Feedback message */}
            {interactiveResults[element.id] !== undefined && (
              <div className={`mt-4 p-4 rounded-lg ${
                interactiveResults[element.id] 
                  ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                  : 'bg-red-900/50 text-red-300 border border-red-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {interactiveResults[element.id] 
                    ? <CheckCircle size={20} /> 
                    : <AlertCircle size={20} />
                  }
                  <p className="font-medium">
                    {interactiveResults[element.id] 
                      ? 'Great job! That\'s correct!' 
                      : 'Not quite right. Try again!'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    } else if (element.type === 'click-reveal') {
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {(element.data.items || []).map((item: any) => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id, element.id, element)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    currentState[item.id] 
                      ? 'border-[#ff4655] bg-[#ff4655]/10 text-[#ff4655]' 
                      : 'border-gray-300 hover:border-[#ff4655]/50'
                  }`}
                >
                  <div className="text-3xl mb-2">{item.emoji}</div>
                  <p className="font-medium text-white">{item.text}</p>
                  {currentState[item.id] && (
                    <p className="text-sm mt-2 text-[#ff4655]">✓ Revealed</p>
                  )}
                </button>
              ))}
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={() => resetInteractiveElement(element.id)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
              >
                <X size={16} />
                <span>Reset</span>
              </button>
              
              <button
                onClick={() => checkInteractiveAnswer(element.id, element)}
                className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
              >
                <Check size={16} />
                <span>Check Answer</span>
              </button>
            </div>
            
            {/* Feedback message */}
            {interactiveResults[element.id] !== undefined && (
              <div className={`mt-4 p-4 rounded-lg ${
                interactiveResults[element.id] 
                  ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                  : 'bg-red-900/50 text-red-300 border border-red-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {interactiveResults[element.id] 
                    ? <CheckCircle size={20} /> 
                    : <AlertCircle size={20} />
                  }
                  <p className="font-medium">
                    {interactiveResults[element.id] 
                      ? 'Perfect! You found all the correct items!' 
                      : 'Keep looking! You need to reveal all the correct items.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    } else if (element.type === 'matching') {
      const selected = currentState.selected || [];
      const matched = currentState.matched || [];
      
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(element.data.items || []).map((item: any) => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id, element.id, element)}
                  disabled={matched.includes(item.id)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    matched.includes(item.id)
                      ? 'border-[#ff4655] bg-[#ff4655]/20 text-[#ff4655] cursor-not-allowed'
                      : selected.includes(item.id)
                      ? 'border-[#ffd700] bg-[#ffd700]/10 text-[#ffd700]'
                      : 'border-gray-300 hover:border-[#ffd700]/50'
                  }`}
                >
                  <div className="text-3xl mb-2">{item.emoji}</div>
                  <p className="font-medium text-sm text-white">{item.text}</p>
                  {matched.includes(item.id) && (
                    <p className="text-xs mt-1 text-[#ff4655]">✓ Matched</p>
                  )}
                </button>
              ))}
            </div>
            
            <div className="mt-4 text-center text-sm text-gray-300">
              Click two items to match them. Selected: {selected.length}/2
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={() => resetInteractiveElement(element.id)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
              >
                <X size={16} />
                <span>Reset</span>
              </button>
              
              <button
                onClick={() => checkInteractiveAnswer(element.id, element)}
                className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
              >
                <Check size={16} />
                <span>Check Answer</span>
              </button>
            </div>
            
            {/* Feedback message */}
            {interactiveResults[element.id] !== undefined && (
              <div className={`mt-4 p-4 rounded-lg ${
                interactiveResults[element.id] 
                  ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                  : 'bg-red-900/50 text-red-300 border border-red-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {interactiveResults[element.id] 
                    ? <CheckCircle size={20} /> 
                    : <AlertCircle size={20} />
                  }
                  <p className="font-medium">
                    {interactiveResults[element.id] 
                      ? 'Excellent! All pairs matched correctly!' 
                      : 'Keep trying! Match all the pairs correctly.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    } else if (element.type === 'slider') {
      const currentValue = currentState.value || element.data.min || 0;
      
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl">
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-[#ff4655] mb-2">
                  {currentValue}{element.data.unit || ''}
                </div>
                <p className="text-gray-300">{element.data.label || 'Value'}</p>
              </div>
              
              <div className="px-4">
                <input
                  type="range"
                  min={element.data.min || 0}
                  max={element.data.max || 100}
                  step={element.data.step || 1}
                  value={currentValue}
                  onChange={(e) => handleItemClick(e.target.value, element.id, element)}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-sm text-gray-300 mt-2">
                  <span>{element.data.min || 0}{element.data.unit || ''}</span>
                  <span>{element.data.max || 100}{element.data.unit || ''}</span>
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={() => resetInteractiveElement(element.id)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
              >
                <X size={16} />
                <span>Reset</span>
              </button>
              
              <button
                onClick={() => checkInteractiveAnswer(element.id, element)}
                className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
              >
                <Check size={16} />
                <span>Check Answer</span>
              </button>
            </div>
            
            {/* Feedback message */}
            {interactiveResults[element.id] !== undefined && (
              <div className={`mt-4 p-4 rounded-lg ${
                interactiveResults[element.id] 
                  ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                  : 'bg-red-900/50 text-red-300 border border-red-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {interactiveResults[element.id] 
                    ? <CheckCircle size={20} /> 
                    : <AlertCircle size={20} />
                  }
                  <p className="font-medium">
                    {interactiveResults[element.id] 
                      ? 'Perfect! You found the correct value!' 
                      : `Try again! The correct answer is ${element.correctAnswer}${element.data.unit || ''}.`}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    } else if (element.type === 'fill-blank') {
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl">
            <div className="space-y-4">
              {element.data.blanks && element.data.blanks.map((blank: any, index: number) => (
                <div key={blank.id} className="space-y-2">
                  <label className="block font-medium text-white">
                    {blank.question}
                  </label>
                  <input
                    type="text"
                    value={currentState[blank.id] || ''}
                    onChange={(e) => {
                      setInteractiveState({
                        ...interactiveState,
                        [element.id]: {
                          ...currentState,
                          [blank.id]: e.target.value
                        }
                      });
                    }}
                    placeholder={blank.placeholder || 'Enter your answer...'}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-[#ff4655] focus:outline-none transition-colors"
                  />
                </div>
              ))}
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={() => resetInteractiveElement(element.id)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
              >
                <X size={16} />
                <span>Reset</span>
              </button>
              
              <button
                onClick={() => checkInteractiveAnswer(element.id, element)}
                className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
              >
                <Check size={16} />
                <span>Check Answer</span>
              </button>
            </div>
            
            {/* Feedback message */}
            {interactiveResults[element.id] !== undefined && (
              <div className={`mt-4 p-4 rounded-lg ${
                interactiveResults[element.id] 
                  ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                  : 'bg-red-900/50 text-red-300 border border-red-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {interactiveResults[element.id] 
                    ? <CheckCircle size={20} /> 
                    : <AlertCircle size={20} />
                  }
                  <p className="font-medium">
                    {interactiveResults[element.id] 
                      ? 'Excellent! All answers are correct!' 
                      : 'Some answers need correction. Check your responses and try again.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    } else if (element.type === 'shooting') {
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl relative h-96 overflow-hidden cursor-crosshair" style={{ backgroundImage: 'ur[](https://i.ytimg.com/vi/zyxgPPtVOks/maxresdefault.jpg)', backgroundSize: 'cover' }}>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="w-4 h-0.5 bg-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rotate-90"></div>
              <div className="w-4 h-0.5 bg-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
              <div className="w-1 h-1 bg-red-500 rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
            </div>
            {(element.data.targets || []).map((target: any, index: number) => (
              <motion.button
                key={target.id}
                animate={{ left: ['10%', '90%', '10%'] }}
                transition={{ duration: 4 + index, repeat: Infinity, repeatType: "reverse", ease: "linear" }}
                style={{ position: 'absolute', top: `${20 + index * 20}%`, left: '10%' }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => handleItemClick(target.id, element.id, element)}
                className={`p-4 rounded-full bg-red-600 text-white font-bold transition-all ${
                  currentState.selected === target.id ? 'opacity-50' : ''
                }`}
              >
                {target.text}
              </motion.button>
            ))}
          </div>
          
          <div className="mt-6 flex justify-between">
            <button
              onClick={() => resetInteractiveElement(element.id)}
              className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
            >
              <X size={16} />
              <span>Reset</span>
            </button>
            
            <button
              onClick={() => checkInteractiveAnswer(element.id, element)}
              className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
            >
              <Check size={16} />
              <span>Check Answer</span>
            </button>
          </div>
          
          {/* Feedback message */}
          {interactiveResults[element.id] !== undefined && (
            <div className={`mt-4 p-4 rounded-lg ${
              interactiveResults[element.id] 
                ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                : 'bg-red-900/50 text-red-300 border border-red-500/20'
            }`}>
              <div className="flex items-center gap-2">
                {interactiveResults[element.id] 
                  ? <CheckCircle size={20} /> 
                  : <AlertCircle size={20} />
                }
                <p className="font-medium">
                  {interactiveResults[element.id] 
                    ? 'Direct hit! Correct!' 
                    : 'Missed the target. Try again!'}
                </p>
              </div>
            </div>
          )}
        </div>
      );
    } else if (element.type === 'strategy') {
      const choices = currentState.choices || [];
      
      return (
        <div key={element.id} className="mb-8" style={valorantStyle}>
          <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
          <p className="text-white mb-4">{element.description}</p>
          
          <div className="bg-black/70 p-6 rounded-xl">
            <div className="space-y-4">
              <p className="text-center font-medium text-white">Your Strategy Path: {choices.join(' -> ')}</p>
              <div className="grid grid-cols-2 gap-4">
                {(element.data.choices || []).map((choice: any) => (
                  <button
                    key={choice.id}
                    onClick={() => handleItemClick(choice.id, element.id, element)}
                    className="p-4 rounded-lg border-2 border-[#ffd700] hover:bg-[#ffd700]/10 transition-all"
                  >
                    {choice.text}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={() => resetInteractiveElement(element.id)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-medium"
              >
                <X size={16} />
                <span>Reset</span>
              </button>
              
              <button
                onClick={() => checkInteractiveAnswer(element.id, element)}
                className="px-4 py-2 bg-[#ff4655] text-white rounded-lg hover:bg-[#ffd700] transition-colors flex items-center gap-2 font-medium"
              >
                <Check size={16} />
                <span>Check Strategy</span>
              </button>
            </div>
            
            {/* Feedback message */}
            {interactiveResults[element.id] !== undefined && (
              <div className={`mt-4 p-4 rounded-lg ${
                interactiveResults[element.id] 
                  ? 'bg-green-900/50 text-green-300 border border-green-500/20' 
                  : 'bg-red-900/50 text-red-300 border border-red-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {interactiveResults[element.id] 
                    ? <CheckCircle size={20} /> 
                    : <AlertCircle size={20} />
                  }
                  <p className="font-medium">
                    {interactiveResults[element.id] 
                      ? 'Winning strategy! Correct!' 
                      : 'Strategy needs adjustment. Try a different path!'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
    
    return (
      <div key={element.id} className="mb-8" style={valorantStyle}>
        <h3 className="text-xl font-bold text-white mb-3">{element.title}</h3>
        <p className="text-white mb-4">{element.description}</p>
        <div className="bg-black/70 p-4 rounded-lg">
          <p className="text-white">Interactive element type "{element.type}" not implemented yet.</p>
        </div>
      </div>
    );
  };

  // Check if next lesson is available
  const getNextAvailableLesson = (currentLessonId: string) => {
    if (!selectedModule) return null;
    
    const currentIndex = selectedModule.lessons.findIndex(lesson => lesson.id === currentLessonId);
    if (currentIndex === -1 || currentIndex === selectedModule.lessons.length - 1) return null;
    
    const nextLesson = selectedModule.lessons[currentIndex + 1];
    const isNextLessonUnlocked = currentIndex === 0 || isLessonCompleted(selectedModule.lessons[currentIndex].id);
    
    return isNextLessonUnlocked ? nextLesson : null;
  };
  // Quiz View
  if (selectedLesson?.quiz && !showResults) {
    const currentQuestion = selectedLesson.quiz.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / selectedLesson.quiz.questions.length) * 100;

    return (
      <div className="max-w-4xl mx-auto space-y-6" style={{ backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', backgroundSize: 'cover' }}>
        {/* Quiz Header - Mobile optimized */}
        <div className="bg-black/70 rounded-2xl p-4 shadow-card border-2 border-[#ff4655]">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={handleBackToLessons}
              className="p-2 text-white hover:text-gray-300 rounded-xl hover:bg-black/50 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-white text-center flex-1 px-2">
              {selectedLesson.title}
            </h2>
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 text-white hover:text-gray-300 rounded-xl hover:bg-black/50 transition-colors"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-800 rounded-full h-3 mb-2">
            <motion.div
              className="bg-gradient-to-r from-[#ff4655] to-[#ffd700] h-3 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <p className="text-sm text-gray-300 text-center">
            Question {currentQuestionIndex + 1} of {selectedLesson.quiz.questions.length}
          </p>
          <p className="text-sm text-gray-300 text-center">
            Time left: {timeLeft}s
          </p>
          <p className="text-sm text-gray-300 text-center">
            Health: {playerHealth}/100
          </p>
        </div>

        {/* Question Card - Mobile optimized */}
        <motion.div
          key={currentQuestionIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={shake ? 'shake' : { opacity: 1, x: 0 }}
          variants={{
            shake: { x: [0, -10, 10, -10, 10, 0] },
          }}
          className="bg-black/70 rounded-2xl p-6 shadow-card-hover border-2 border-[#ff4655] relative h-96 overflow-hidden cursor-crosshair"
          style={{ backgroundImage: 'ur[](https://i.ytimg.com/vi/zyxgPPtVOks/maxresdefault.jpg)', backgroundSize: 'cover' }}
        >
          {flash && <div className="absolute inset-0 bg-yellow-300 opacity-50 z-20 pointer-events-none animate-flash"></div>}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="w-4 h-0.5 bg-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rotate-90"></div>
            <div className="w-4 h-0.5 bg-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
            <div className="w-1 h-1 bg-red-500 rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
          </div>
          <div className="space-y-6">
            {/* Question */}
            <div className="text-center">
              <h3 className="text-xl font-bold text-white mb-4">
                {currentQuestion.question}
              </h3>
              <p className="text-gray-300 mb-4">Shoot the correct target!</p>
              {currentQuestion.image && (
                <img
                  src={currentQuestion.image}
                  alt="Question illustration"
                  className="w-full max-w-md mx-auto rounded-xl mb-4"
                />
              )}
            </div>

            {/* Answer Options - FPS style targets */}
            <div className="relative mt-8 h-64">
              {currentQuestion.options.map((option, index) => (
                <motion.button
                  key={index}
                  animate={{ left: ['10%', '90%', '10%'] }}
                  transition={{ duration: 5 + index, repeat: Infinity, repeatType: "reverse", ease: "linear" }}
                  style={{ position: 'absolute', top: `${20 + index * 20}%`, left: '10%' }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    handleAnswerSelect(index);
                    if (!(index === currentQuestion.correctAnswer)) {
                      setShake(true);
                      setTimeout(() => setShake(false), 500);
                    }
                  }}
                  disabled={showFeedback}
                  className={`p-6 rounded-full font-bold text-center transition-all duration-300 shadow-md ${
                    showFeedback ? (
                      index === currentQuestion.correctAnswer 
                        ? 'bg-[#ff4655] text-white scale-110 shadow-xl' 
                        : selectedAnswers[currentQuestionIndex] === index 
                        ? 'bg-gray-800 text-white opacity-70' 
                        : 'bg-gray-700 text-gray-300'
                    ) : 'bg-[#ffd700] text-black hover:bg-[#ff4655] cursor-pointer'
                  }`}
                >
                  {option}
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Navigation - Mobile optimized */}
        <div className="flex justify-between items-center bg-black/70 rounded-2xl p-4 shadow-card border-2 border-[#ff4655]">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-all ${
              currentQuestionIndex === 0
                ? 'bg-gray-800 text-gray-400 cursor-not-allowed'
                : 'bg-gray-700 text-white hover:bg-gray-600'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Previous</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleNextQuestion}
            disabled={!showFeedback}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-bold transition-all ${
              showFeedback
                ? 'bg-gradient-to-r from-[#ff4655] to-[#ffd700] text-black shadow-lg hover:shadow-xl'
                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
            }`}
          >
            <span>
              {showFeedback ? (currentQuestionIndex === selectedLesson.quiz.questions.length - 1 ? 'Finish' : 'Continue') : 'Select a target'}
            </span>
            {showFeedback && <ArrowRight className="h-4 w-4" />}
          </motion.button>
        </div>
      </div>
    );
  }

  // Quiz Results View
  if (showResults && selectedLesson) {
    const passed = quizScore >= (selectedLesson.quiz?.passingScore || 70);
    const nextLesson = getNextAvailableLesson(selectedLesson.id);
    
    return (
      <div className="max-w-2xl mx-auto space-y-6" style={{ backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', backgroundSize: 'cover' }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-black/70 rounded-2xl p-8 shadow-card-hover text-center border-4 border-[#ff4655]"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring' }}
            className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-6 ${
              passed ? 'bg-[#ff4655]' : 'bg-gray-700'
            }`}
          >
            {passed ? (
              <Trophy className="h-10 w-10 text-white" />
            ) : (
              <Target className="h-10 w-10 text-white" />
            )}
          </motion.div>

          <h2 className="text-3xl font-bold text-white mb-4">
            {passed ? '🎉 Congratulations!' : '📚 Keep Learning!'}
          </h2>
          
          <div className="bg-gray-800 rounded-2xl p-6 mb-6">
            <div className="text-4xl font-bold text-[#ff4655] mb-2">
              {Math.round(quizScore)}%
            </div>
            <p className="text-gray-300">
              {passed 
                ? `You passed! You earned ${selectedLesson.pointsReward} points!`
                : `You need ${selectedLesson.quiz?.passingScore || 70}% to pass. Try again!`
              }
            </p>
          </div>

          {/* Action Buttons - Mobile optimized */}
          <div className="space-y-3">
            {!passed && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleRetakeQuiz}
                className="w-full bg-[#ffd700] text-black px-6 py-3 rounded-2xl font-bold hover:bg-[#ff4655] transition-colors shadow-lg"
              >
                Try Again
              </motion.button>
            )}
            
            {passed && nextLesson && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedLesson(null);
                  setTimeout(() => {
                    handleStartLesson(nextLesson);
                  }, 500);
                }}
                className="w-full bg-gradient-to-r from-[#ff4655] to-[#ffd700] text-black px-6 py-3 rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all flex items-center justify-center space-x-2"
              >
                <span>Continue to Next Lesson</span>
                <ArrowRight className="h-5 w-5" />
              </motion.button>
            )}
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleBackToLessons}
              className="w-full bg-gray-700 text-white px-6 py-3 rounded-2xl font-bold hover:bg-gray-600 transition-colors"
            >
              {passed && nextLesson ? 'Back to Lesson Menu' : 'Back to Lessons'}
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }
  
  // Interactive Lesson View
  if (selectedLesson?.type === 'interactive') {
    return (
      <div className="max-w-4xl mx-auto space-y-6" style={{ backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', backgroundSize: 'cover' }}>
        {/* Lesson Header - Mobile optimized */}
        <div className="bg-black/70 rounded-2xl p-4 shadow-card border-2 border-[#ff4655]">
          <div className="flex items-center justify-between">
            <button
              onClick={handleBackToLessons}
              className="p-2 text-white hover:text-gray-300 rounded-xl hover:bg-black/50 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-white text-center flex-1 px-2">
              {selectedLesson.title}
            </h2>
            <div className="w-9" /> {/* Spacer for centering */}
          </div>
        </div>

        {/* Lesson Content - Mobile optimized */}
        <div className="bg-black/70 rounded-2xl p-6 shadow-card-hover border-2 border-[#ff4655]">
          {selectedLesson.image && (
            <img
              src={selectedLesson.image}
              alt={selectedLesson.title}
              className="w-full h-48 object-cover rounded-xl mb-6"
            />
          )}
          
          <div className="prose prose-lg max-w-none">
            <div 
              className="text-white leading-relaxed"
              dangerouslySetInnerHTML={{ __html: selectedLesson.content }}
            />
          </div>
          
          {/* Interactive Elements */}
          {selectedLesson.interactiveElements && (
            <div className="mt-8 space-y-8">
              <h3 className="text-2xl font-bold text-white mb-4">Interactive Activities</h3>
              {selectedLesson.interactiveElements.map(element => renderInteractiveElement(element))}
            </div>
          )}

          {/* Complete Lesson Button - Mobile optimized */}
          <div className="mt-8 space-y-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                // Only allow completion if all interactive elements are correct
                if (selectedLesson.interactiveElements && selectedLesson.interactiveElements.length > 0) {
                  if (!areAllInteractiveElementsCorrect()) {
                    alert("Complete all interactive activities correctly before finishing the lesson!");
                    return;
                  }
                }
                
                if (!isLessonCompleted(selectedLesson.id)) {
                  const updatedProgress = {
                    ...user.learningProgress,
                    completedLessons: [...user.learningProgress.completedLessons, selectedLesson.id],
                    totalLessonsCompleted: user.learningProgress.totalLessonsCompleted + 1,
                    pointsFromLearning: user.learningProgress.pointsFromLearning + selectedLesson.pointsReward
                  };

                  const updatedUser = {
                    ...user,
                    learningProgress: updatedProgress,
                    totalScore: user.totalScore + selectedLesson.pointsReward
                  };

                  onUserUpdate(updatedUser);
                  onLearningComplete(selectedLesson.pointsReward);
                  setIsLessonComplete(true);
                  
                  // Auto-exit after completion
                  setTimeout(() => {
                    setSelectedLesson(null);
                  }, 2000);
                } else {
                  // If already completed, just exit
                  setTimeout(() => {
                    setSelectedLesson(null);
                  }, 500);
                }
              }}
              className="w-full bg-gradient-to-r from-[#ff4655] to-[#ffd700] text-black px-8 py-4 rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all"
              disabled={selectedLesson.interactiveElements && selectedLesson.interactiveElements.length > 0 && !areAllInteractiveElementsCorrect()}
            >
              {isLessonCompleted(selectedLesson.id) ? 'Lesson Complete ✓' : `Complete Lesson (+${selectedLesson.pointsReward} points)`}
            </motion.button>
            
            {isLessonComplete && (
              <div className="bg-[#ff4655]/10 text-[#ff4655] border border-[#ff4655]/20 p-4 rounded-xl text-center">
                <p className="font-bold">🎉 Great job! Lesson completed!</p>
              </div>
            )}
            
            {isLessonCompleted(selectedLesson.id) && getNextAvailableLesson(selectedLesson.id) && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedLesson(null);
                  setTimeout(() => {
                    handleStartLesson(getNextAvailableLesson(selectedLesson.id)!);
                  }, 500);
                }}
                className="w-full bg-[#ffd700] text-black px-8 py-4 rounded-2xl font-bold hover:bg-[#ff4655] transition-all flex items-center justify-center space-x-2"
              >
                <span>Continue to Next Lesson</span>
                <ArrowRight className="h-5 w-5" />
              </motion.button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Lesson Content View
  if (selectedLesson && !selectedLesson.quiz) {
    const nextLesson = getNextAvailableLesson(selectedLesson.id);
    
    return (
      <div className="max-w-4xl mx-auto space-y-6" style={{ backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', backgroundSize: 'cover' }}>
        {/* Lesson Header - Mobile optimized */}
        <div className="bg-black/70 rounded-2xl p-4 shadow-card border-2 border-[#ff4655]">
          <div className="flex items-center justify-between">
            <button
              onClick={handleBackToLessons}
              className="p-2 text-white hover:text-gray-300 rounded-xl hover:bg-black/50 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-white text-center flex-1 px-2">
              {selectedLesson.title}
            </h2>
            <div className="w-9" /> {/* Spacer for centering */}
          </div>
        </div>

        {/* Lesson Content - Mobile optimized */}
        <div className="bg-black/70 rounded-2xl p-6 shadow-card-hover border-2 border-[#ff4655]">
          {selectedLesson.image && (
            <img
              src={selectedLesson.image}
              alt={selectedLesson.title}
              className="w-full h-48 object-cover rounded-xl mb-6"
            />
          )}
          
          <div className="prose prose-lg max-w-none">
            <div 
              className="text-white leading-relaxed"
              dangerouslySetInnerHTML={{ __html: selectedLesson.content }}
            />
          </div>

          {/* Complete Lesson Button - Mobile optimized */}
          <div className="mt-8 space-y-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (!isLessonCompleted(selectedLesson.id)) {
                  const updatedProgress = {
                    ...user.learningProgress,
                    completedLessons: [...user.learningProgress.completedLessons, selectedLesson.id],
                    totalLessonsCompleted: user.learningProgress.totalLessonsCompleted + 1,
                    pointsFromLearning: user.learningProgress.pointsFromLearning + selectedLesson.pointsReward
                  };

                  const updatedUser = {
                    ...user,
                    learningProgress: updatedProgress,
                    totalScore: user.totalScore + selectedLesson.pointsReward
                  };

                  onUserUpdate(updatedUser);
                  onLearningComplete(selectedLesson.pointsReward);
                } else {
                  // If already completed, just exit
                  setTimeout(() => {
                    setSelectedLesson(null);
                  }, 500);
                }
              }}
              className="w-full bg-gradient-to-r from-[#ff4655] to-[#ffd700] text-black px-8 py-4 rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all"
            >
              {isLessonCompleted(selectedLesson.id) ? 'Lesson Complete ✓' : `Complete Lesson (+${selectedLesson.pointsReward} points)`}
            </motion.button>
            
            {isLessonCompleted(selectedLesson.id) && nextLesson && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedLesson(null);
                  setTimeout(() => {
                    handleStartLesson(nextLesson);
                  }, 500);
                }}
                className="w-full bg-[#ffd700] text-black px-8 py-4 rounded-2xl font-bold hover:bg-[#ff4655] transition-all flex items-center justify-center space-x-2"
              >
                <span>Continue to Next Lesson</span>
                <ArrowRight className="h-5 w-5" />
              </motion.button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Module Lessons View
  if (selectedModule) {
    return (
      <div className="max-w-6xl mx-auto space-y-6" style={{ backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', backgroundSize: 'cover' }}>
        {/* Module Header - Mobile optimized */}
        <div className="bg-black/70 rounded-2xl p-6 shadow-card border-2 border-[#ff4655]">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={handleBackToModules}
              className="p-2 text-white hover:text-gray-300 rounded-xl hover:bg-black/50 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold text-white text-center flex-1 px-2">
              {selectedModule.title}
            </h2>
            <div className="w-9" /> {/* Spacer for centering */}
          </div>
          
          <p className="text-gray-300 text-center mb-4">{selectedModule.description}</p>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-800 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-[#ff4655] to-[#ffd700] h-3 rounded-full transition-all duration-500"
              style={{ width: `${getModuleProgress(selectedModule.id)}%` }}
            />
          </div>
          <p className="text-sm text-gray-300 text-center mt-2">
            {Math.round(getModuleProgress(selectedModule.id))}% Complete
          </p>
        </div>

        {/* Lessons Grid - Mobile optimized */}
        <div className="grid gap-4">
          {selectedModule.lessons.map((lesson, index) => {
            const isCompleted = isLessonCompleted(lesson.id);
            const isLocked = index > 0 && !isLessonCompleted(selectedModule.lessons[index - 1].id);
            
            return (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={!isLocked ? { scale: 1.02, y: -2 } : {}}
                whileTap={!isLocked ? { scale: 0.98 } : {}}
                onClick={() => !isLocked && handleStartLesson(lesson)}
                className={`bg-black/70 rounded-2xl p-6 shadow-card border-2 transition-all cursor-pointer ${
                  isLocked 
                    ? 'border-gray-500 opacity-60 cursor-not-allowed' 
                    : isCompleted
                    ? 'border-[#ff4655] hover:shadow-card-hover hover:border-[#ffd700]'
                    : 'border-gray-300 hover:shadow-card-hover hover:border-[#ffd700]'
                }`}
              >
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-xl flex-shrink-0 ${
                    isLocked 
                      ? 'bg-gray-700' 
                      : isCompleted
                      ? 'bg-[#ff4655]'
                      : 'bg-[#ffd700]'
                  }`}>
                    {isLocked ? (
                      <div className="h-6 w-6 text-gray-300 flex items-center justify-center text-sm">🔒</div>
                    ) : isCompleted ? (
                      <CheckCircle className="h-6 w-6 text-white" />
                    ) : lesson.type === 'quiz' ? (
                      <Target className="h-6 w-6 text-black" />
                    ) : (
                      <BookOpen className="h-6 w-6 text-black" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white text-lg mb-1">
                      {lesson.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-300">
                      <span className="flex items-center space-x-1">
                        <Star className="h-4 w-4" />
                        <span>{lesson.pointsReward} points</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <BookOpen className="h-4 w-4" />
                        <span>{lesson.duration} min</span>
                      </span>
                      <span className="capitalize">{lesson.type}</span>
                    </div>
                    {isCompleted && user.learningProgress.quizScores[lesson.id] && (
                      <div className="mt-1">
                        <span className="text-[#ff4655] font-medium text-sm">
                          Score: {Math.round(user.learningProgress.quizScores[lesson.id])}%
                        </span>
                      </div>
                    )}
                    {isLocked && (
                      <div className="mt-1">
                        <span className="text-gray-500 text-sm">
                          Complete previous lesson to unlock
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Status Indicator */}
                  <div className="flex-shrink-0">
                    {!isLocked && (
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                        isCompleted
                          ? 'bg-[#ff4655]/10 text-[#ff4655]'
                          : 'bg-[#ffd700]/10 text-[#ffd700]'
                      }`}>
                        {isCompleted ? 'Completed' : 'Start'}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  // Main Learning Modules View
  return (
    <div className="max-w-6xl mx-auto space-y-8" style={{ backgroundImage: 'ur[](https://wallpapercave.com/wp/wp6759162.jpg)', backgroundSize: 'cover' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-4"
      >
        <div className="text-6xl mb-4">📚</div>
        <h1 className="text-4xl font-bold text-white font-display">
          Learning Center - Trung tâm học tập
        </h1>
        <p className="text-gray-300 text-lg">
          Master business and financial skills through fun lessons! 
          <br />
          Học kỹ năng kinh doanh và tài chính qua các bài học thú vị!
        </p>
        <div className="bg-[#ff4655]/10 rounded-2xl p-4 inline-block">
          <p className="text-[#ff4655] font-bold">
            Current Level: {userLevel} | Cấp độ hiện tại: {userLevel}
          </p>
        </div>
      </motion.div>

      {/* Progress Overview - Mobile optimized */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-gradient-to-r from-[#ff4655]/10 to-[#ffd700]/10 rounded-2xl p-6 border-2 border-[#ff4655]/20"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="bg-[#ff4655] p-3 rounded-xl mb-2 inline-block">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <p className="text-2xl font-bold text-white">{user.learningProgress.totalLessonsCompleted}</p>
            <p className="text-sm text-gray-300">Lessons</p>
          </div>
          <div className="text-center">
            <div className="bg-[#ffd700] p-3 rounded-xl mb-2 inline-block">
              <Star className="h-6 w-6 text-black" />
            </div>
            <p className="text-2xl font-bold text-white">{user.learningProgress.pointsFromLearning}</p>
            <p className="text-sm text-gray-300">Points</p>
          </div>
          <div className="text-center">
            <div className="bg-[#ff4655] p-3 rounded-xl mb-2 inline-block">
              <Trophy className="h-6 w-6 text-white" />
            </div>
            <p className="text-2xl font-bold text-white">{user.learningProgress.perfectQuizzes}</p>
            <p className="text-sm text-gray-300">Perfect</p>
          </div>
          <div className="text-center">
            <div className="bg-[#ffd700] p-3 rounded-xl mb-2 inline-block">
              <Target className="h-6 w-6 text-black" />
            </div>
            <p className="text-2xl font-bold text-white">{user.streakDays}</p>
            <p className="text-sm text-gray-300">Streak</p>
          </div>
        </div>
      </motion.div>

      {/* Learning Modules Grid - Mobile optimized */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {learningModules.map((module, index) => {
          const progress = getModuleProgress(module.id);
          const isLocked = module.requiredLevel > userLevel;
          
          return (
            <motion.div
              key={module.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className={`bg-black/70 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 cursor-pointer border-2 ${
                isLocked 
                  ? 'border-gray-500 opacity-60' 
                  : 'border-gray-300'
              }`}
              onClick={() => handleModuleSelect(module)}
            >
              {isLocked && (
                <div className="absolute top-4 right-4 bg-gray-500 text-white p-2 rounded-full">
                  🔒
                </div>
              )}
              <div className="relative overflow-hidden rounded-t-2xl">
                <img
                  src={module.image}
                  alt={module.title}
                  className="w-full h-48 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-4 left-4 text-white">
                  <h3 className="text-lg font-bold">{module.title}</h3>
                  <p className="text-sm opacity-90">{module.lessons.length} lessons</p>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-3xl">{module.icon}</span>
                  <div className="flex items-center space-x-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      isLocked 
                        ? 'bg-gray-700 text-gray-300' 
                        : 'bg-[#ff4655]/10 text-[#ff4655]'
                    }`}>
                      {module.difficulty}
                    </span>
                    <span className="bg-[#ffd700]/10 text-[#ffd700] px-2 py-1 rounded-full text-xs font-bold">
                      Level {module.requiredLevel}
                    </span>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-white mb-2 font-display">
                  {module.title}
                </h3>
                <p className="text-gray-300 mb-4 text-sm">
                  {module.description}
                </p>
                {isLocked && (
                  <div className="bg-gray-700 rounded-lg p-3 mb-4">
                    <p className="text-gray-300 text-sm font-medium">
                      🔒 Unlock at Level {module.requiredLevel}
                      <br />
                      Mở khóa ở cấp độ {module.requiredLevel}
                    </p>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 text-sm">
                    {module.lessons.length} lessons
                  </span>
                  <span className="text-[#ff4655] font-bold text-sm">
                    +{module.pointsReward} points
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Learning;