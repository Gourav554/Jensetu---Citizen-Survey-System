import { connectDatabase, disconnectDatabase } from '../config/database.js';
import '../models/index.js';

// Runs a one-off task with a database connection and a correct exit code.
export default async function runScript(task) {
  try {
    await connectDatabase();
    console.log(await task());
  } catch (error) {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
