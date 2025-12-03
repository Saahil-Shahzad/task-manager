import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Check, X, Zap, Trophy, Target, Sparkles, Sun, Moon, Gamepad2, Minimize2 } from 'lucide-react';

/**
 * Client-side storage polyfill
 */
const ensureStorage = () => {
  if (typeof window === 'undefined') return;
  if (!window.storage) {
    window.storage = {
      async get(key) {
        const v = localStorage.getItem(key);
        return v ? { value: v } : null;
      },
      async set(key, value) {
        localStorage.setItem(key, value);
      },
    };
  }
};

export default function TaskManager() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [isMinimal, setIsMinimal] = useState(false); // Start with engaging mode
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  
  // Gamification state
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [level, setLevel] = useState(1);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationText, setCelebrationText] = useState('');
  const [celebrationType, setCelebrationType] = useState('normal'); // 'normal', 'big'

  const idCounter = React.useRef(0);

  const loadData = async () => {
    try {
      ensureStorage();
      if (typeof window === 'undefined') return;

      const tasksResult = await window.storage.get('tasks');
      const modeResult = await window.storage.get('isMinimal');
      const pointsResult = await window.storage.get('points');
      const levelResult = await window.storage.get('level');
      const streakResult = await window.storage.get('streak');

      if (tasksResult?.value) {
        const parsedTasks = JSON.parse(tasksResult.value);
        setTasks(Array.isArray(parsedTasks) ? parsedTasks : []);
      }
      if (modeResult?.value) setIsMinimal(modeResult.value === 'true');
      if (pointsResult?.value) setPoints(parseInt(pointsResult.value, 10) || 0);
      if (levelResult?.value) setLevel(parseInt(levelResult.value, 10) || 1);
      if (streakResult?.value) setStreak(parseInt(streakResult.value, 10) || 0);
    } catch (error) {
      console.warn('Load data failed:', error);
    }
  };

  const saveData = async () => {
    try {
      ensureStorage();
      if (typeof window === 'undefined') return;

      await window.storage.set('tasks', JSON.stringify(tasks));
      await window.storage.set('isMinimal', String(isMinimal));
      await window.storage.set('points', String(points));
      await window.storage.set('level', String(level));
      await window.storage.set('streak', String(streak));
    } catch (error) {
      console.log('Storage error:', error);
    }
  };

  useEffect(() => {
    (async () => {
      await loadData();  
    })();
  }, []);

  // Save data whenever state changes
  useEffect(() => {
    saveData();
  }, [tasks, points, level, streak, isMinimal]);

  const addTask = () => {
    if (newTask.trim()) {
      idCounter.current += 1;

      setTasks([...tasks, { id: idCounter.current, text: newTask, completed: false }]);
      setNewTask('');

      if (!isMinimal) {
        triggerCelebration('Task Added! +5 pts', 5, 'normal');
      }
    }
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  const toggleComplete = (id) => {
    const task = tasks.find(t => t.id === id);
    const wasCompleted = task.completed;
    
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ));

    if (!isMinimal && !wasCompleted) {
      const newPoints = points + 10;
      const newStreak = streak + 1;
      setPoints(newPoints);
      setStreak(newStreak);
      
      // Level up every 50 points
      const newLevel = Math.floor(newPoints / 50) + 1;
      if (newLevel > level) {
        setLevel(newLevel);
        triggerCelebration(`🎉 LEVEL ${newLevel} UNLOCKED! 🎉`, 0, 'big');
      } else if (newStreak % 5 === 0) {
        triggerCelebration(`🔥 ${newStreak} STREAK COMBO! 🔥`, 10, 'big');
      } else {
        triggerCelebration('Complete! +10 pts', 0, 'normal');
      }
    }
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setEditText(task.text);
  };

  const saveEdit = () => {
    if (editText.trim()) {
      setTasks(tasks.map(task =>
        task.id === editingId ? { ...task, text: editText } : task
      ));
    }
    setEditingId(null);
    setEditText('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const triggerCelebration = (text, extraPoints, type = 'normal') => {
    setCelebrationText(text);
    setCelebrationType(type);
    setShowCelebration(true);
    if (extraPoints > 0) {
      setPoints(p => p + extraPoints);
    }
    setTimeout(() => setShowCelebration(false), type === 'big' ? 3000 : 2000);
  };

  const toggleMode = () => {
    setIsMinimal(!isMinimal);
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  // Minimal Mode Render (Dark Theme)
  if (isMinimal) {
    return (
      <div className="min-h-screen bg-gray-900 transition-all duration-500 p-4">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8 pt-8">
            <h1 className="text-3xl font-bold text-white">Tasks</h1>
            <button
              onClick={toggleMode}
              className="flex items-center gap-2 p-3 rounded-full bg-gray-800 hover:bg-gray-700 transition-all group"
              aria-label="Switch to engaging mode"
            >
              <Moon className="w-5 h-5 text-blue-400 group-hover:rotate-12 transition-transform" />
              <Gamepad2 className="w-5 h-5 text-purple-400 group-hover:scale-110 transition-transform" />
            </button>
          </div>

          {/* Add Task */}
          <div className="flex gap-2 mb-6">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addTask()}
              placeholder="Add a task..."
              className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors text-white placeholder-gray-500"
            />
            <button
              onClick={addTask}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-all hover:scale-105"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {/* Task List */}
          <div className="space-y-2">
            {tasks.map(task => (
              <div
                key={task.id}
                className="bg-gray-800 border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-all hover:shadow-lg hover:shadow-blue-900/20"
              >
                {editingId === task.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && saveEdit()}
                      className="flex-1 px-3 py-1 bg-gray-700 border border-gray-600 rounded focus:outline-none focus:border-blue-500 text-white"
                      autoFocus
                    />
                    <button onClick={saveEdit} className="p-1 text-green-400 hover:bg-green-900/30 rounded">
                      <Check className="w-5 h-5" />
                    </button>
                    <button onClick={cancelEdit} className="p-1 text-red-400 hover:bg-red-900/30 rounded">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <button
                        onClick={() => toggleComplete(task.id)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                          task.completed
                            ? 'bg-blue-600 border-blue-600'
                            : 'border-gray-600 hover:border-blue-500'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3 text-white" />}
                      </button>
                      <span
                        onClick={() => startEdit(task)}
                        className={`cursor-pointer transition-all ${
                          task.completed ? 'line-through text-gray-500' : 'text-gray-200'
                        }`}
                      >
                        {task.text}
                      </span>
                    </div>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Simple Stats */}
          {totalCount > 0 && (
            <div className="mt-6 text-center text-sm text-gray-400">
              {completedCount} of {totalCount} completed
            </div>
          )}
        </div>
      </div>
    );
  }

  // Engaging Mode Render (Brighter Theme)
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 transition-all duration-500 p-4 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-96 h-96 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob top-0 left-0"></div>
        <div className="absolute w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000 top-0 right-0"></div>
        <div className="absolute w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000 bottom-0 left-1/2"></div>
        
        {/* Floating Icons */}
        <Sparkles className="absolute top-20 right-20 w-8 h-8 text-yellow-300 opacity-50 animate-pulse" style={{animationDelay: '0.5s'}} />
        <Zap className="absolute bottom-32 left-20 w-10 h-10 text-orange-300 opacity-50 animate-bounce" style={{animationDelay: '1s'}} />
        <Trophy className="absolute top-1/3 right-1/4 w-12 h-12 text-pink-300 opacity-40 animate-spin" style={{animationDuration: '10s'}} />
        <Target className="absolute bottom-1/4 right-1/3 w-8 h-8 text-purple-300 opacity-50 animate-pulse" style={{animationDelay: '1.5s'}} />
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes slideUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .slide-up {
          animation: slideUp 0.4s ease-out forwards;
        }
        @keyframes bigCelebration {
          0% { transform: scale(0) rotate(-180deg); opacity: 0; }
          50% { transform: scale(1.2) rotate(0deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        .big-celebration {
          animation: bigCelebration 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        @keyframes normalCelebration {
          0% { transform: scale(0.8); opacity: 0; }
          50% { transform: scale(1.05); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .normal-celebration {
          animation: normalCelebration 0.3s ease-out;
        }
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        .shimmer {
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
          background-size: 1000px 100%;
          animation: shimmer 2s infinite;
        }
      `}</style>

      {/* Celebration Overlay */}
      {showCelebration && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          {celebrationType === 'big' ? (
            <div className="big-celebration">
              <div className="bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-600 text-white px-12 py-8 rounded-3xl text-4xl font-black shadow-2xl border-4 border-white relative overflow-hidden">
                <div className="shimmer absolute inset-0"></div>
                <div className="relative z-10 flex flex-col items-center gap-2">
                  <div className="text-6xl mb-2">🌟</div>
                  {celebrationText}
                  <div className="text-6xl mt-2">🌟</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="normal-celebration">
              <div className="bg-gradient-to-r from-green-400 via-blue-500 to-purple-500 text-white px-8 py-4 rounded-2xl text-xl font-bold shadow-xl">
                {celebrationText}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header with Stats */}
        <div className="mb-8 pt-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <h1 className="text-4xl font-bold text-white flex items-center gap-2 drop-shadow-lg">
                <Sparkles className="w-8 h-8 text-yellow-300 animate-pulse" />
                Epic Tasks
              </h1>
              <button
                onClick={toggleMode}
                className="flex items-center gap-2 p-3 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all hover:scale-110 group"
                aria-label="Switch to minimal mode"
              >
                <Sun className="w-6 h-6 text-yellow-300 group-hover:rotate-90 transition-transform duration-500" />
                <Minimize2 className="w-5 h-5 text-white group-hover:scale-90 transition-transform" />
              </button>
            </div>
            <div className="flex items-center gap-2 bg-yellow-300/30 backdrop-blur-sm px-4 py-2 rounded-full border-2 border-yellow-300 shadow-lg animate-pulse">
              <Trophy className="w-5 h-5 text-yellow-300" />
              <span className="text-white font-bold drop-shadow">Level {level}</span>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white/20 backdrop-blur-md rounded-xl p-4 border border-white/30 shadow-lg hover:scale-105 transition-transform">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-5 h-5 text-yellow-300 animate-pulse" />
                <span className="text-white font-semibold text-sm drop-shadow">Points</span>
              </div>
              <div className="text-2xl font-bold text-white drop-shadow-lg">{points}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-xl p-4 border border-white/30 shadow-lg hover:scale-105 transition-transform">
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-5 h-5 text-orange-300 animate-bounce" />
                <span className="text-white font-semibold text-sm drop-shadow">Streak</span>
              </div>
              <div className="text-2xl font-bold text-white drop-shadow-lg">{streak} 🔥</div>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-xl p-4 border border-white/30 shadow-lg hover:scale-105 transition-transform">
              <div className="flex items-center gap-2 mb-1">
                <Trophy className="w-5 h-5 text-pink-300 animate-pulse" />
                <span className="text-white font-semibold text-sm drop-shadow">Progress</span>
              </div>
              <div className="text-2xl font-bold text-white drop-shadow-lg">{Math.round(progress)}%</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="bg-white/20 backdrop-blur-sm rounded-full h-4 overflow-hidden border-2 border-white/40 shadow-lg">
            <div
              className="h-full bg-gradient-to-r from-yellow-300 via-pink-400 to-purple-500 transition-all duration-500 ease-out relative overflow-hidden"
              style={{ width: `${progress}%` }}
            >
              <div className="shimmer absolute inset-0"></div>
            </div>
          </div>
        </div>

        {/* Add Task */}
        <div className="flex gap-3 mb-6">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addTask()}
            placeholder="What epic quest awaits? ⚔️"
            className="flex-1 px-6 py-4 bg-white/20 backdrop-blur-md border-2 border-white/30 rounded-xl text-white placeholder-white/60 focus:outline-none focus:border-yellow-300 transition-all focus:bg-white/30 shadow-lg font-medium"
          />
          <button
            onClick={addTask}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-xl hover:from-blue-500 hover:to-cyan-400 transition-all hover:scale-105 shadow-lg hover:shadow-cyan-500/50 font-bold active:scale-95"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {/* Task List */}
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-white/20 backdrop-blur-md border border-white/30 rounded-xl p-5 hover:bg-white/30 hover:border-yellow-300/60 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-purple-500/30 shadow-lg"
            >
              {editingId === task.id ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && saveEdit()}
                    className="flex-1 px-4 py-2 bg-white/30 border-2 border-white/40 rounded-lg text-white focus:outline-none focus:border-yellow-300"
                    autoFocus
                  />
                  <button onClick={saveEdit} className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-400 transition-all hover:scale-110">
                    <Check className="w-5 h-5" />
                  </button>
                  <button onClick={cancelEdit} className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-400 transition-all hover:scale-110">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <button
                      onClick={() => toggleComplete(task.id)}
                      className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-all hover:scale-110 active:scale-95 ${
                        task.completed
                          ? 'bg-gradient-to-r from-green-400 to-emerald-500 border-green-300 shadow-lg shadow-green-500/50 animate-pulse'
                          : 'border-white/50 hover:border-yellow-300 hover:bg-white/30'
                      }`}
                    >
                      {task.completed && <Check className="w-5 h-5 text-white font-bold" />}
                    </button>
                    <span
                      onClick={() => startEdit(task)}
                      className={`cursor-pointer text-lg transition-all ${
                        task.completed
                          ? 'line-through text-white/60'
                          : 'text-white font-semibold hover:text-yellow-200 drop-shadow'
                      }`}
                    >
                      {task.text}
                    </span>
                  </div>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-2 text-white/70 hover:text-red-300 hover:bg-red-500/30 rounded-lg transition-all hover:scale-110 active:scale-95"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Motivational Footer */}
        {totalCount > 0 && (
          <div className="mt-8 text-center">
            <p className="text-white text-xl font-bold drop-shadow-lg">
              {completedCount === totalCount && totalCount > 0
                ? "🎉 All quests completed! You're unstoppable! 🎉"
                : `Keep going! ${totalCount - completedCount} quest${totalCount - completedCount !== 1 ? 's' : ''} remaining!`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}