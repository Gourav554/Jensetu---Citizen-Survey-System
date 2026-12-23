import env from './env.js';

const corsOptions = {
  origin: env.clientOrigins,
  credentials: true, // the session is a cookie
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Accept-Language'],
  exposedHeaders: ['X-Request-Id', 'Content-Disposition'],
  maxAge: 600,
};

export default corsOptions;
