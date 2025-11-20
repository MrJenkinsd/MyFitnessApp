function AdminView({ meals, orders, onStatusChange }) {
  const mealLookup = meals.reduce((acc, meal) => {
    acc[meal.id] = meal;
    return acc;
  }, {});

  return (
    <section className="card">
      <h2>Admin Dashboard</h2>
      {orders.length === 0 && <p>No orders yet.</p>}
      <ul className="list">
        {orders.map((order) => (
          <li key={order.id}>
            <div>
              <strong>Order #{order.id}</strong> — {order.customer}
            </div>
            <div>
              Meal: {mealLookup[order.mealId]?.name || 'Unknown'} × {order.quantity}
            </div>
            <div>Address: {order.address}</div>
            <div className="status-row">
              <span className="status">Status: {order.status}</span>
              <select value={order.status} onChange={(e) => onStatusChange(order.id, e.target.value)}>
                <option value="received">Received</option>
                <option value="preparing">Preparing</option>
                <option value="out-for-delivery">Out for delivery</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default AdminView;
