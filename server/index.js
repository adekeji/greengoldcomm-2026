import express from 'express';
import cors from 'cors';
import db, { initializeDatabase, isDatabaseConfigured } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

function requireDatabase(res) {
    if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'This feature is unavailable because no database is configured.' });
        return false;
    }

    return true;
}

// API route to get all freelancer talent profiles
app.get('/api/freelancers', (req, res) => {
    if (!requireDatabase(res)) {
        return;
    }

    const sql = "SELECT * FROM freelancers ORDER BY created_at DESC";
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: rows
        });
    });
});

// API route to add a contact message
app.post('/api/contact', (req, res) => {
    if (!requireDatabase(res)) {
        return;
    }

    const { name, email, message } = req.body;
    if (!name || !email || !message) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const sql = "INSERT INTO contacts (name, email, message) VALUES (?,?,?)";
    const params = [name, email, message];

    db.run(sql, params, function (err, result) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            id: this.lastID
        });
    });
});

// In production, serve Vite frontend
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../dist')));
    app.get('/{*splat}', (req, res, next) => {
        // Don't proxy API requests to index.html
        if (!req.path.startsWith('/api/')) {
            return res.sendFile(path.join(__dirname, '../dist/index.html'));
        }
        next();
    });
}

async function start() {
    const databaseConfigured = await initializeDatabase();
    if (!databaseConfigured) {
        console.warn('DATABASE_URL is not configured; database-backed features are unavailable.');
    }

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exitCode = 1;
});
