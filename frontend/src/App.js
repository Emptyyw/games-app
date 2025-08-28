import React, { useState, useEffect } from "react";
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
  ArrowLeft,
  ArrowRight,
  Wallet,
  Target,
  BarChart3,
  Edit2,
  Trash2
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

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

// Компонент элемента транзакции
const TransactionItem = ({ transaction, categories, onDelete }) => {
  const category = categories.find(cat => cat.id === transaction.category_id);
  const isExpense = transaction.type === 'expense';
  
  return (
    <div className="transaction-item">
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
      <button 
        onClick={() => onDelete(transaction.id)}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
      >
        <Trash2 className="w-4 h-4 text-red-500" />
      </button>
    </div>
  );
};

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

// Главный компонент приложения
function App() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [monthlyStats, setMonthlyStats] = useState(null);
  const [categoryStats, setCategoryStats] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);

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

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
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
                {new Date().toLocaleDateString('ru-RU', { 
                  month: 'long', 
                  year: 'numeric' 
                })}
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
              {transactions.map(transaction => (
                <div key={transaction.id} className="group relative">
                  <TransactionItem
                    transaction={transaction}
                    categories={categories}
                    onDelete={handleDeleteTransaction}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col space-y-3">
        <button
          className="w-12 h-12 bg-gray-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-700 transition-colors"
          title="Голосовой ввод"
        >
          <Mic className="w-5 h-5" />
        </button>
        <button
          onClick={() => setShowAddForm(true)}
          className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors"
          title="Добавить операцию"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Add Transaction Modal */}
      {showAddForm && (
        <AddTransactionForm
          onClose={() => setShowAddForm(false)}
          onAdd={handleAddTransaction}
          categories={categories}
          accounts={accounts}
        />
      )}
    </div>
  );
}

export default App;