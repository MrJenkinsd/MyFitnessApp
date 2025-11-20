import { useEffect, useMemo, useState } from 'react';
import CustomerView from './components/CustomerView.jsx';
import AdminView from './components/AdminView.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

function App() {
  const [meals, setMeals] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('customer');

  const fetchMeals = async () => {
    const response = await fetch(`${API_URL}/api/meals`);
    const data = await response.json();
    setMeals(data);
  };

  const fetchOrders = async () => {
    const response = await fetch(`${API_URL}/api/orders`);
    const data = await response.json();
    setOrders(data);
  };

  useEffect(() => {
    Promise.all([fetchMeals(), fetchOrders()]).finally(() => setLoading(false));
  }, []);

  const handleOrderSubmit = async (order) => {
    const response = await fetch(`${API_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    });
    const saved = await response.json();
    setOrders((prev) => [...prev, saved]);
  };

  const handleStatusUpdate = async (id, status) => {
    const response = await fetch(`${API_URL}/api/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    const updated = await response.json();
    setOrders((prev) => prev.map((order) => (order.id === updated.id ? updated : order)));
  };

  const content = useMemo(() => {
    if (loading) return <p>Loading...</p>;
    if (view === 'admin') {
      return <AdminView meals={meals} orders={orders} onStatusChange={handleStatusUpdate} />;
    }
    return <CustomerView meals={meals} onSubmitOrder={handleOrderSubmit} />;
  }, [view, loading, meals, orders]);

  return (
    <div className="app">
      <header>
        <h1>MealPrep</h1>
        <nav>
          <button className={view === 'customer' ? 'active' : ''} onClick={() => setView('customer')}>
            Customer
          </button>
          <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>
            Admin
          </button>
        </nav>
      </header>
      <main>{content}</main>
    </div>
  );
}

export default App;
