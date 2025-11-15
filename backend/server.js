const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Initialize SQLite Database
const db = new sqlite3.Database('./feedback.db', (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('Connected to SQLite database');
    initDatabase();
  }
});

// Create table if not exists
function initDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      rating INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Table creation error:', err);
    } else {
      console.log('Database table ready');
    }
  });
}

// POST /api/feedback - Add new feedback
app.post('/api/feedback', (req, res) => {
  const { name, email, message, rating } = req.body;

  // Validation
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email is required' });
  }
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const sql = 'INSERT INTO feedbacks (name, email, message, rating) VALUES (?, ?, ?, ?)';
  db.run(sql, [name.trim(), email.trim(), message.trim(), rating], function(err) {
    if (err) {
      console.error('Insert error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.status(201).json({
      id: this.lastID,
      name,
      email,
      message,
      rating,
      createdAt: new Date().toISOString()
    });
  });
});

// GET /api/feedback - Fetch all feedbacks
app.get('/api/feedback', (req, res) => {
  const sql = 'SELECT * FROM feedbacks ORDER BY createdAt DESC';
  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error('Fetch error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// GET /api/stats - Get analytics
app.get('/api/stats', (req, res) => {
  const sql = 'SELECT COUNT(*) as total, AVG(rating) as average, SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END) as positive, SUM(CASE WHEN rating < 3 THEN 1 ELSE 0 END) as negative FROM feedbacks';
  db.get(sql, [], (err, row) => {
    if (err) {
      console.error('Stats error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({
      total: row.total || 0,
      average: row.average ? parseFloat(row.average.toFixed(1)) : 0,
      positive: row.positive || 0,
      negative: row.negative || 0
    });
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});