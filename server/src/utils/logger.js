const SINKS = { info: console.log, warn: console.warn, error: console.error };

// Pass identifiers and codes as context, never citizen details, credentials or tokens.
function write(level, message, context) {
  if (process.env.NODE_ENV === 'test') return;
  SINKS[level](JSON.stringify({ time: new Date().toISOString(), level, message, ...context }));
}

const logger = {
  info: (message, context) => write('info', message, context),
  warn: (message, context) => write('warn', message, context),
  error: (message, context) => write('error', message, context),
};

export default logger;
