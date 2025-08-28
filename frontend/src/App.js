import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import axios from "axios";
import { 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Search, 
  Menu,
  Mic,
  MicOff,
  ArrowLeft,
  ArrowRight,
  Wallet,
  Target,
  BarChart3,
  Edit2,
  Trash2,
  Home,
  DollarSign,
  CheckCircle,
  AlertCircle,
  Clock,
  Percent
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Утилита для инициализации Web Speech API
const initSpeechRecognition = () => {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    return null;
  }
  
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'ru-RU';
  
  return recognition;
};

// Парсер речевого ввода
const parseSpeechInput = (text, categories) => {
  const lowerText = text.toLowerCase();
  
  // Извлечение суммы
  const amountMatch = lowerText.match(/(\d+(?:[.,]\d+)?)\s*(?:рубл|₽|руб|долл|доллар|\$)/);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : null;
  
  // Определение типа операции
  const isExpense = /расход|потрат|куп|трат|заплат|потерял|купил|оплат/.test(lowerText);
  const isIncome = /доход|получ|зарплат|заработ|прибыл|доходы|пришл/.test(lowerText);
  const type = isExpense ? 'expense' : isIncome ? 'income' : 'expense';
  
  // Поиск категории по ключевым словам
  let foundCategory = null;
  const categoryKeywords = {
    'продукты': ['продукт', 'магазин', 'еда', 'пища', 'покупк', 'супермаркет'],
    'транспорт': ['транспорт', 'проезд', 'такси', 'автобус', 'метро', 'бензин'],
    'развлечения': ['кафе', 'ресторан', 'кино', 'развлеч', 'отдых', 'бар'],
    'жилье': ['жилье', 'квартплата', 'аренд', 'коммунальн', 'дом'],
    'здоровье': ['здоровь', 'врач', 'лекарств', 'больниц', 'аптек'],
    'одежда': ['одежд', 'магазин одежд', 'шопинг', 'обувь'],
    'зарплата': ['зарплат', 'оклад', 'работ'],
    'фриланс': ['фриланс', 'подработк', 'заказ']
  };
  
  for (const category of categories) {
    const categoryName = category.name.toLowerCase();
    const keywords = categoryKeywords[categoryName] || [categoryName];
    
    if (keywords.some(keyword => lowerText.includes(keyword))) {
      if (category.type === type) {
        foundCategory = category;
        break;
      }
    }
  }
  
  // Извлечение описания (убираем распознанную сумму и категорию)
  let description = text;
  if (amountMatch) {
    description = description.replace(amountMatch[0], '').trim();
  }
  
  return {
    amount,
    type,
    category: foundCategory,
    description: description || ''
  };
};

// Компонент голосового ввода
const VoiceInput = ({ onVoiceResult, categories, isListening, onToggleListening }) => {
  const recognition = useRef(null);
  
  useEffect(() => {
    recognition.current = initSpeechRecognition();
    
    if (recognition.current) {
      recognition.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const parsedResult = parseSpeechInput(transcript, categories);
        onVoiceResult(transcript, parsedResult);
      };
      
      recognition.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        onToggleListening(false);
      };
      
      recognition.current.onend = () => {
        onToggleListening(false);
      };
    }
    
    return () => {
      if (recognition.current) {
        recognition.current.abort();
      }
    };
  }, [categories, onVoiceResult, onToggleListening]);
  
  const toggleListening = () => {
    if (!recognition.current) {
      alert('Голосовой ввод не поддерживается в этом браузере');
      return;
    }
    
    if (isListening) {
      recognition.current.stop();
    } else {
      recognition.current.start();
      onToggleListening(true);
    }
  };
  
  return (
    <button
      onClick={toggleListening}
      className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-colors ${
        isListening 
          ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
          : 'bg-gray-600 hover:bg-gray-700'
      } text-white`}
      title={isListening ? "Остановить запись" : "Голосовой ввод"}
    >
      {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
    </button>
  );
};

// Компонент подтверждения голосового ввода
const VoiceConfirmation = ({ transcript, parsedData, onConfirm, onCancel, categories, accounts }) => {
  const [formData, setFormData] = useState({
    amount: parsedData.amount?.toString() || '',
    type: parsedData.type,
    category_id: parsedData.category?.id || '',
    account_id: accounts[0]?.id || '',
    description: parsedData.description,
    date: new Date().toISOString().slice(0, 16)
  });

  const currentCategories = categories.filter(cat => cat.type === formData.type);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
      <div className="bg-white w-full max-h-[80vh] rounded-t-3xl p-6 space-y-4 overflow-y-auto">
        <h2 className="text-xl font-bold">Подтверждение операции</h2>
        
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <p className="text-sm text-gray-600 mb-2">Распознано:</p>
          <p className="font-medium">"{transcript}"</p>
        </div>

        <div className="space-y-4">
          {/* Тип операции */}
          <div className="flex bg-gray-100 rounded-xl p-1">
            <button
              type="button"
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                formData.type === 'expense' 
                  ? 'bg-red-500 text-white' 
                  : 'text-gray-600'
              }`}
              onClick={() => setFormData({...formData, type: 'expense', category_id: ''})}
            >
              <TrendingDown className="w-4 h-4 inline mr-2" />
              Расход
            </button>
            <button
              type="button"
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                formData.type === 'income' 
                  ? 'bg-green-500 text-white' 
                  : 'text-gray-600'
              }`}
              onClick={() => setFormData({...formData, type: 'income', category_id: ''})}
            >
              <TrendingUp className="w-4 h-4 inline mr-2" />
              Доход
            </button>
          </div>

          {/* Сумма */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Сумма *</label>
            <input
              type="number"
              step="0.01"
              placeholder="0"
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              value={formData.amount}
              onChange={(e) => setFormData({...formData, amount: e.target.value})}
              required
            />
          </div>

          {/* Категория */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Категория *</label>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
              {currentCategories.map(category => (
                <button
                  key={category.id}
                  type="button"
                  className={`p-3 border rounded-xl flex items-center space-x-2 transition-colors ${
                    formData.category_id === category.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                  onClick={() => setFormData({...formData, category_id: category.id})}
                >
                  <span className="text-lg">{category.icon}</span>
                  <span className="text-sm truncate">{category.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Счет */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Счет *</label>
            <select
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              value={formData.account_id}
              onChange={(e) => setFormData({...formData, account_id: e.target.value})}
            >
              {accounts.map(account => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.balance.toLocaleString('ru-RU')} {account.currency})
                </option>
              ))}
            </select>
          </div>

          {/* Описание */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Описание</label>
            <input
              type="text"
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>
        </div>

        <div className="flex space-x-3 pt-4">
          <button
            onClick={onCancel}
            className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
          >
            Отмена
          </button>
          <button
            onClick={() => onConfirm(formData)}
            className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
            disabled={!formData.amount || !formData.category_id || !formData.account_id}
          >
            Добавить
          </button>
        </div>
      </div>
    </div>
  );
};

// Компонент элемента транзакции со свайпом
const SwipeableTransactionItem = ({ transaction, categories, onDelete }) => {
  const [swipeX, setSwipeX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const itemRef = useRef(null);
  
  const category = categories.find(cat => cat.id === transaction.category_id);
  const isExpense = transaction.type === 'expense';

  const handleTouchStart = (e) => {
    startX.current = e.touches[0].clientX;
    setIsDragging(true);
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    
    const currentX = e.touches[0].clientX;
    const diffX = currentX - startX.current;
    
    // Ограничиваем свайп только влево для удаления
    if (diffX < 0) {
      setSwipeX(Math.max(diffX, -120));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    
    // Если свайп больше половины пути - удаляем
    if (swipeX < -60) {
      setSwipeX(-120);
      setTimeout(() => {
        onDelete(transaction.id);
      }, 200);
    } else {
      // Возвращаем на место
      setSwipeX(0);
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Фон для кнопки удаления */}
      <div className="absolute right-0 top-0 bottom-0 w-20 bg-red-500 flex items-center justify-center">
        <Trash2 className="w-5 h-5 text-white" />
      </div>
      
      {/* Основная карточка */}
      <div
        ref={itemRef}
        className="transaction-item bg-white relative z-10"
        style={{
          transform: `translateX(${swipeX}px)`,
          transition: isDragging ? 'none' : 'transform 0.3s ease'
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center space-x-3">
          <div 
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: category?.color + '20' }}
          >
            <span className="text-lg">{category?.icon || '💰'}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {category?.name || 'Категория'}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {transaction.description || new Date(transaction.date).toLocaleDateString('ru-RU')}
            </p>
          </div>
          <div className="text-right">
            <p className={`font-semibold ${isExpense ? 'text-red-600' : 'text-green-600'}`}>
              {isExpense ? '-' : '+'}{transaction.amount.toLocaleString('ru-RU')} ₽
            </p>
            <p className="text-xs text-gray-500">
              {new Date(transaction.date).toLocaleTimeString('ru-RU', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Компонент карточки статистики
const StatCard = ({ title, value, subtitle, icon: Icon, color = "blue" }) => (
  <div className={`stat-card bg-gradient-to-br from-${color}-50 to-${color}-100 border border-${color}-200`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
      <Icon className={`w-8 h-8 text-${color}-600`} />
    </div>
  </div>
);

// Форма добавления транзакции
const AddTransactionForm = ({ onClose, onAdd, categories, accounts }) => {
  const [formData, setFormData] = useState({
    amount: '',
    type: 'expense',
    category_id: '',
    account_id: '',
    description: '',
    date: new Date().toISOString().slice(0, 16)
  });

  const expenseCategories = categories.filter(cat => cat.type === 'expense');
  const incomeCategories = categories.filter(cat => cat.type === 'income');
  const currentCategories = formData.type === 'expense' ? expenseCategories : incomeCategories;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.category_id || !formData.account_id) {
      alert('Заполните все обязательные поля');
      return;
    }

    try {
      const transactionData = {
        ...formData,
        amount: parseFloat(formData.amount),
        date: new Date(formData.date).toISOString()
      };
      
      await onAdd(transactionData);
      onClose();
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert('Ошибка при добавлении операции');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
      <div className="bg-white w-full max-h-[80vh] rounded-t-3xl p-6 space-y-4 overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Новая операция</h2>
          <button onClick={onClose} className="text-gray-500">
            <ArrowLeft className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Тип операции */}
          <div className="flex bg-gray-100 rounded-xl p-1">
            <button
              type="button"
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                formData.type === 'expense' 
                  ? 'bg-red-500 text-white' 
                  : 'text-gray-600'
              }`}
              onClick={() => setFormData({...formData, type: 'expense', category_id: ''})}
            >
              <TrendingDown className="w-4 h-4 inline mr-2" />
              Расход
            </button>
            <button
              type="button"
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                formData.type === 'income' 
                  ? 'bg-green-500 text-white' 
                  : 'text-gray-600'
              }`}
              onClick={() => setFormData({...formData, type: 'income', category_id: ''})}
            >
              <TrendingUp className="w-4 h-4 inline mr-2" />
              Доход
            </button>
          </div>

          {/* Сумма */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Сумма *
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="0"
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
              value={formData.amount}
              onChange={(e) => setFormData({...formData, amount: e.target.value})}
              required
            />
          </div>

          {/* Категория */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Категория *
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
              {currentCategories.map(category => (
                <button
                  key={category.id}
                  type="button"
                  className={`p-3 border rounded-xl flex items-center space-x-2 transition-colors ${
                    formData.category_id === category.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                  onClick={() => setFormData({...formData, category_id: category.id})}
                >
                  <span className="text-lg">{category.icon}</span>
                  <span className="text-sm truncate">{category.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Счет */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Счет *
            </label>
            <select
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              value={formData.account_id}
              onChange={(e) => setFormData({...formData, account_id: e.target.value})}
              required
            >
              <option value="">Выберите счет</option>
              {accounts.map(account => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.balance.toLocaleString('ru-RU')} {account.currency})
                </option>
              ))}
            </select>
          </div>

          {/* Описание */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Описание
            </label>
            <input
              type="text"
              placeholder="Комментарий к операции"
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>

          {/* Дата и время */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Дата и время
            </label>
            <input
              type="datetime-local"
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
            />
          </div>

          {/* Кнопки */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
            >
              Добавить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Компонент главной страницы
const HomePage = ({ 
  transactions, 
  categories, 
  accounts, 
  monthlyStats, 
  categoryStats, 
  onDeleteTransaction,
  onAddTransaction,
  showAddForm,
  setShowAddForm,
  isListening,
  onToggleListening,
  showVoiceConfirmation,
  voiceData,
  onVoiceConfirm,
  onVoiceCancel,
  onVoiceResult
}) => {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="px-6 py-6 space-y-6">
      {/* Monthly Statistics */}
      {monthlyStats && (
        <div className="grid grid-cols-2 gap-4">
          <StatCard
            title="Доходы"
            value={formatCurrency(monthlyStats.total_income)}
            icon={TrendingUp}
            color="green"
          />
          <StatCard
            title="Расходы"
            value={formatCurrency(monthlyStats.total_expenses)}
            icon={TrendingDown}
            color="red"
          />
          <StatCard
            title="Баланс"
            value={formatCurrency(monthlyStats.balance)}
            subtitle={monthlyStats.balance >= 0 ? "Профицит" : "Дефицит"}
            icon={Wallet}
            color={monthlyStats.balance >= 0 ? "green" : "red"}
          />
          <StatCard
            title="Среднедневной"
            value={formatCurrency(monthlyStats.daily_average)}
            subtitle="расход"
            icon={BarChart3}
            color="blue"
          />
        </div>
      )}

      {/* Top Categories */}
      {categoryStats.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Топ категории</h2>
          <div className="space-y-3">
            {categoryStats.slice(0, 5).map(category => (
              <div key={category.category_id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: category.category_color + '20' }}
                  >
                    <span className="text-sm">{category.category_icon}</span>
                  </div>
                  <span className="font-medium text-gray-900">{category.category_name}</span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">
                    {formatCurrency(category.total)}
                  </div>
                  <div className="text-xs text-gray-500">
                    {category.percentage}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Последние операции</h2>
          <button className="text-blue-600 text-sm font-medium">
            Все
          </button>
        </div>
        
        {transactions.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 mb-2">Нет операций</p>
            <p className="text-sm text-gray-400">Добавьте первую операцию</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-gray-500 mb-3">← Смахните влево для удаления</p>
            {transactions.map(transaction => (
              <SwipeableTransactionItem
                key={transaction.id}
                transaction={transaction}
                categories={categories}
                onDelete={onDeleteTransaction}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col space-y-3">
        <VoiceInput
          onVoiceResult={onVoiceResult}
          categories={categories}
          isListening={isListening}
          onToggleListening={onToggleListening}
        />
        <button
          onClick={() => setShowAddForm(true)}
          className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors"
          title="Добавить операцию"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Modals */}
      {showAddForm && (
        <AddTransactionForm
          onClose={() => setShowAddForm(false)}
          onAdd={onAddTransaction}
          categories={categories}
          accounts={accounts}
        />
      )}

      {showVoiceConfirmation && (
        <VoiceConfirmation
          transcript={voiceData.transcript}
          parsedData={voiceData.parsed}
          categories={categories}
          accounts={accounts}
          onConfirm={onVoiceConfirm}
          onCancel={onVoiceCancel}
        />
      )}
    </div>
  );
};

// Компонент страницы целей
const GoalsPage = () => {
  const [goals, setGoals] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showAddGoalForm, setShowAddGoalForm] = useState(false);
  const [showDepositForm, setShowDepositForm] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGoalsData();
  }, []);

  const loadGoalsData = async () => {
    try {
      setLoading(true);
      const [goalsRes, accountsRes] = await Promise.all([
        axios.get(`${API}/goals`),
        axios.get(`${API}/accounts`)
      ]);

      // Для каждой цели загружаем прогресс
      const goalsWithProgress = await Promise.all(
        goalsRes.data.map(async (goal) => {
          try {
            const progressRes = await axios.get(`${API}/goals/${goal.id}/progress`);
            return { ...goal, progress: progressRes.data };
          } catch (error) {
            return { ...goal, progress: null };
          }
        })
      );

      setGoals(goalsWithProgress);
      setAccounts(accountsRes.data);
    } catch (error) {
      console.error('Error loading goals data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount, currency = 'RUB') => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'behind':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-blue-600" />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Достигнута';
      case 'behind':
        return 'Отстаём';
      default:
        return 'В процессе';
    }
  };

  // Компонент карточки цели
  const GoalCard = ({ goal }) => (
    <div className="bg-white rounded-2xl p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{goal.name}</h3>
          {goal.description && (
            <p className="text-sm text-gray-600">{goal.description}</p>
          )}
        </div>
        <div className="flex items-center space-x-2 ml-4">
          {goal.progress && getStatusIcon(goal.progress.status)}
          <span className="text-sm font-medium">
            {goal.progress && getStatusText(goal.progress.status)}
          </span>
        </div>
      </div>

      {goal.progress && (
        <>
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">
                {formatCurrency(goal.progress.current_amount, goal.currency)} из {formatCurrency(goal.target_amount, goal.currency)}
              </span>
              <span className="text-sm font-semibold text-blue-600">
                {goal.progress.progress_percentage}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(goal.progress.progress_percentage, 100)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500 mb-1">Осталось</p>
              <p className="font-semibold text-gray-900">
                {formatCurrency(goal.progress.remaining_amount, goal.currency)}
              </p>
            </div>
            {goal.deadline && goal.progress.days_remaining !== null && (
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500 mb-1">Дней осталось</p>
                <p className="font-semibold text-gray-900">{goal.progress.days_remaining}</p>
              </div>
            )}
          </div>

          {goal.progress.recommended_monthly > 0 && (
            <div className="bg-blue-50 p-3 rounded-xl border border-blue-200 mb-4">
              <p className="text-sm text-blue-800">
                <strong>Совет:</strong> Откладывайте по {formatCurrency(goal.progress.recommended_monthly, goal.currency)} в месяц
              </p>
            </div>
          )}
        </>
      )}

      <button
        onClick={() => {
          setSelectedGoal(goal);
          setShowDepositForm(true);
        }}
        className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
      >
        Пополнить
      </button>
    </div>
  );

  // Форма добавления новой цели
  const AddGoalForm = ({ onClose, onAdd }) => {
    const [formData, setFormData] = useState({
      name: '',
      target_amount: '',
      currency: 'RUB',
      deadline: '',
      description: ''
    });

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!formData.name || !formData.target_amount) {
        alert('Заполните название и целевую сумму');
        return;
      }

      try {
        const goalData = {
          ...formData,
          target_amount: parseFloat(formData.target_amount),
          deadline: formData.deadline ? new Date(formData.deadline).toISOString() : null
        };
        
        await onAdd(goalData);
        onClose();
      } catch (error) {
        console.error('Error creating goal:', error);
        alert('Ошибка при создании цели');
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
        <div className="bg-white w-full max-h-[80vh] rounded-t-3xl p-6 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Новая цель</h2>
            <button onClick={onClose} className="text-gray-500">
              <ArrowLeft className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Название цели *
              </label>
              <input
                type="text"
                placeholder="Например: Отпуск в Европе"
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Целевая сумма *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.target_amount}
                onChange={(e) => setFormData({...formData, target_amount: e.target.value})}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Валюта
              </label>
              <select
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.currency}
                onChange={(e) => setFormData({...formData, currency: e.target.value})}
              >
                <option value="RUB">₽ Рубли</option>
                <option value="USD">$ Доллары</option>
                <option value="EUR">€ Евро</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Срок достижения
              </label>
              <input
                type="date"
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.deadline}
                onChange={(e) => setFormData({...formData, deadline: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Описание
              </label>
              <textarea
                placeholder="Описание цели..."
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 h-20"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
              >
                Создать
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Форма пополнения цели
  const DepositForm = ({ goal, accounts, onClose, onAdd }) => {
    const [formData, setFormData] = useState({
      amount: '',
      account_id: accounts[0]?.id || '',
      description: ''
    });

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!formData.amount || !formData.account_id) {
        alert('Заполните сумму и выберите счет');
        return;
      }

      const selectedAccount = accounts.find(acc => acc.id === formData.account_id);
      if (selectedAccount && selectedAccount.balance < parseFloat(formData.amount)) {
        alert('Недостаточно средств на счете');
        return;
      }

      try {
        const depositData = {
          amount: parseFloat(formData.amount),
          account_id: formData.account_id,
          description: formData.description
        };
        
        await onAdd(goal.id, depositData);
        onClose();
      } catch (error) {
        console.error('Error creating deposit:', error);
        alert('Ошибка при пополнении цели');
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
        <div className="bg-white w-full max-h-[80vh] rounded-t-3xl p-6 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Пополнить цель</h2>
            <button onClick={onClose} className="text-gray-500">
              <ArrowLeft className="w-6 h-6" />
            </button>
          </div>

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
            <h3 className="font-semibold text-blue-900">{goal.name}</h3>
            <p className="text-sm text-blue-700">
              {formatCurrency(goal.progress?.current_amount || 0, goal.currency)} из {formatCurrency(goal.target_amount, goal.currency)}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Сумма пополнения *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Счет для списания *
              </label>
              <select
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.account_id}
                onChange={(e) => setFormData({...formData, account_id: e.target.value})}
                required
              >
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({formatCurrency(account.balance)} {account.currency})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Комментарий
              </label>
              <input
                type="text"
                placeholder="Пополнение цели"
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
              >
                Пополнить
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const handleAddGoal = async (goalData) => {
    try {
      await axios.post(`${API}/goals`, goalData);
      await loadGoalsData();
    } catch (error) {
      console.error('Error adding goal:', error);
      throw error;
    }
  };

  const handleAddDeposit = async (goalId, depositData) => {
    try {
      await axios.post(`${API}/goals/${goalId}/deposits`, depositData);
      await loadGoalsData();
    } catch (error) {
      console.error('Error adding deposit:', error);
      throw error;
    }
  };

  if (loading) {
    return (
      <div className="px-6 py-6 flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Мои цели</h1>
        <button
          onClick={() => setShowAddGoalForm(true)}
          className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Goals List */}
      {goals.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Target className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Нет целей</h3>
          <p className="text-gray-600 mb-6">Создайте свою первую финансовую цель</p>
          <button
            onClick={() => setShowAddGoalForm(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
          >
            Создать цель
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map(goal => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}

      {/* Modals */}
      {showAddGoalForm && (
        <AddGoalForm
          onClose={() => setShowAddGoalForm(false)}
          onAdd={handleAddGoal}
        />
      )}

      {showDepositForm && selectedGoal && (
        <DepositForm
          goal={selectedGoal}
          accounts={accounts}
          onClose={() => {
            setShowDepositForm(false);
            setSelectedGoal(null);
          }}
          onAdd={handleAddDeposit}
        />
      )}
    </div>
  );
};

// Главный компонент приложения
function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [monthlyStats, setMonthlyStats] = useState(null);
  const [categoryStats, setCategoryStats] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [showVoiceConfirmation, setShowVoiceConfirmation] = useState(false);
  const [voiceData, setVoiceData] = useState({ transcript: '', parsed: {} });

  // Загрузка данных при монтировании компонента
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [categoriesRes, accountsRes, transactionsRes, statsRes, categoryStatsRes] = await Promise.all([
        axios.get(`${API}/categories`),
        axios.get(`${API}/accounts`),
        axios.get(`${API}/transactions?limit=20`),
        axios.get(`${API}/analytics/monthly`),
        axios.get(`${API}/analytics/categories`)
      ]);

      setCategories(categoriesRes.data);
      setAccounts(accountsRes.data);
      setTransactions(transactionsRes.data);
      setMonthlyStats(statsRes.data);
      setCategoryStats(categoryStatsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async (transactionData) => {
    try {
      await axios.post(`${API}/transactions`, transactionData);
      await loadData(); // Перезагружаем все данные
    } catch (error) {
      console.error('Error adding transaction:', error);
      throw error;
    }
  };

  const handleDeleteTransaction = async (transactionId) => {
    try {
      await axios.delete(`${API}/transactions/${transactionId}`);
      await loadData(); // Перезагружаем все данные
    } catch (error) {
      console.error('Error deleting transaction:', error);
    }
  };

  // Voice input handlers
  const handleVoiceResult = (transcript, parsedData) => {
    setVoiceData({ transcript, parsed: parsedData });
    setShowVoiceConfirmation(true);
    setIsListening(false);
  };

  const handleVoiceConfirm = async (formData) => {
    try {
      const transactionData = {
        ...formData,
        amount: parseFloat(formData.amount),
        date: new Date(formData.date).toISOString()
      };
      
      await handleAddTransaction(transactionData);
      setShowVoiceConfirmation(false);
    } catch (error) {
      console.error('Error creating transaction from voice:', error);
      alert('Ошибка при добавлении операции');
    }
  };

  const handleVoiceCancel = () => {
    setShowVoiceConfirmation(false);
  };

  const handleToggleListening = (listening) => {
    setIsListening(listening);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">FinFlow</h1>
              <p className="text-sm text-gray-500">
                {currentPage === 'home' ? 
                  new Date().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }) :
                  'Финансовые цели'
                }
              </p>
            </div>
            <div className="flex space-x-2">
              <button className="p-2 hover:bg-gray-100 rounded-lg">
                <Search className="w-5 h-5 text-gray-600" />
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-lg">
                <Menu className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {currentPage === 'home' ? (
        <HomePage
          transactions={transactions}
          categories={categories}
          accounts={accounts}
          monthlyStats={monthlyStats}
          categoryStats={categoryStats}
          onDeleteTransaction={handleDeleteTransaction}
          onAddTransaction={handleAddTransaction}
          showAddForm={showAddForm}
          setShowAddForm={setShowAddForm}
          isListening={isListening}
          onToggleListening={handleToggleListening}
          showVoiceConfirmation={showVoiceConfirmation}
          voiceData={voiceData}
          onVoiceConfirm={handleVoiceConfirm}
          onVoiceCancel={handleVoiceCancel}
          onVoiceResult={handleVoiceResult}
        />
      ) : (
        <GoalsPage />
      )}

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200">
        <div className="flex">
          <button
            onClick={() => setCurrentPage('home')}
            className={`flex-1 py-3 px-4 flex flex-col items-center space-y-1 ${
              currentPage === 'home' 
                ? 'text-blue-600 bg-blue-50' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-xs font-medium">Главная</span>
          </button>
          <button
            onClick={() => setCurrentPage('goals')}
            className={`flex-1 py-3 px-4 flex flex-col items-center space-y-1 ${
              currentPage === 'goals' 
                ? 'text-blue-600 bg-blue-50' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Target className="w-5 h-5" />
            <span className="text-xs font-medium">Цели</span>
          </button>
        </div>
      </div>

      {/* Bottom padding for fixed navigation */}
      <div className="h-16"></div>
    </div>
  );
}

export default App;