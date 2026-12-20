const path = require('path');
const express = require('express');
const session = require('express-session');
const { seedDatabase } = require('./database/seed');
const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'pets-accessories-store-mvc-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' }
  })
);

// View Layer static assets & saved design snapshots
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Controller API routes
app.use('/api', apiRoutes);

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

seedDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Pet's Accessories Store running at http://localhost:${PORT}`);
      console.log('Demo Customer: customer@petstore.com / customer123');
      console.log('Demo Admin:    admin@petstore.com / admin123');
    });
  })
  .catch((err) => {
    console.error('Startup error:', err);
    process.exit(1);
  });
