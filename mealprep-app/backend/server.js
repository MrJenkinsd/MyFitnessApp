import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const sampleMeals = [
  { id: 1, name: 'Grilled Chicken Bowl', calories: 520 },
  { id: 2, name: 'Vegan Power Salad', calories: 410 },
  { id: 3, name: 'Salmon with Quinoa', calories: 560 }
];

let orders = [];

app.get('/api/meals', (_req, res) => {
  res.json(sampleMeals);
});

app.post('/api/orders', (req, res) => {
  const { customer, mealId, quantity, address } = req.body;
  if (!customer || !mealId || !quantity || !address) {
    return res.status(400).json({ error: 'Missing order fields' });
  }
  const newOrder = {
    id: orders.length + 1,
    customer,
    mealId,
    quantity,
    address,
    status: 'received'
  };
  orders.push(newOrder);
  res.status(201).json(newOrder);
});

app.get('/api/orders', (_req, res) => {
  res.json(orders);
});

app.put('/api/orders/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const order = orders.find((o) => o.id === Number(id));
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (status) {
    order.status = status;
  }
  res.json(order);
});

app.listen(PORT, () => {
  console.log(`MealPrep backend listening on port ${PORT}`);
});
