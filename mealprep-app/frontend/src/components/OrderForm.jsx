import { useState } from 'react';

function OrderForm({ meals, onSubmit }) {
  const [customer, setCustomer] = useState('');
  const [mealId, setMealId] = useState(meals[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [address, setAddress] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({ customer, mealId: Number(mealId), quantity: Number(quantity), address });
    setCustomer('');
    setQuantity(1);
    setAddress('');
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h3>Place an order</h3>
      <label>
        Name
        <input value={customer} onChange={(e) => setCustomer(e.target.value)} required />
      </label>
      <label>
        Meal
        <select value={mealId} onChange={(e) => setMealId(e.target.value)} required>
          {meals.map((meal) => (
            <option key={meal.id} value={meal.id}>
              {meal.name} ({meal.calories} cal)
            </option>
          ))}
        </select>
      </label>
      <label>
        Quantity
        <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
      </label>
      <label>
        Address
        <textarea value={address} onChange={(e) => setAddress(e.target.value)} required />
      </label>
      <button type="submit">Submit Order</button>
    </form>
  );
}

export default OrderForm;
