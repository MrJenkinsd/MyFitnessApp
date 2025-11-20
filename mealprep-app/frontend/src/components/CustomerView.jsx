import OrderForm from './OrderForm.jsx';

function CustomerView({ meals, onSubmitOrder }) {
  return (
    <section className="layout">
      <div className="card">
        <h2>Menu</h2>
        <ul className="list">
          {meals.map((meal) => (
            <li key={meal.id}>
              <strong>{meal.name}</strong>
              <span>{meal.calories} cal</span>
            </li>
          ))}
        </ul>
      </div>
      <OrderForm meals={meals} onSubmit={onSubmitOrder} />
    </section>
  );
}

export default CustomerView;
