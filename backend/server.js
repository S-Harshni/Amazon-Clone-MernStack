import config from './config.js';
import { createApp } from './app.js';
import { connectDatabase } from './db.js';

try {
  await connectDatabase();
} catch (err) {
  console.error(`[db] ${err.message}`);
  process.exit(1);
}

createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
