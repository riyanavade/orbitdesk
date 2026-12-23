import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const { default: connectDB } = await import('./config/db.js');
const { default: app } = await import('./app.js');
const { startReminderScheduler, stopReminderScheduler } = await import('./services/reminderEngine.js');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('FATAL: JWT_SECRET environment variable is missing.');
    process.exit(1);
  }

  try {
    await connectDB();
    startReminderScheduler();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`OrbitDesk server listening on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
  } catch (err) {
    console.error('Failed to start OrbitDesk server:', err.message);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err.message);
});

process.on('SIGINT', () => {
  stopReminderScheduler();
  process.exit(0);
});

startServer();
