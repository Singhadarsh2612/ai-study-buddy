const express = require('express');
const cors = require('cors');
const promptRoutes = require('./routes/prompt');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.use('/api', promptRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Assistant API is running' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
