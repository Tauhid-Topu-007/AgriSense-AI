import app from './app.js';
import { connectDb } from './config/db.js';
import { assertEnv, env } from './config/env.js';

assertEnv();
await connectDb();
app.listen(env.port, () => console.log(`AgriSense API on http://localhost:${env.port}/api/v1`));
