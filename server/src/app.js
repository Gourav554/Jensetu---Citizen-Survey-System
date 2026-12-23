import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import corsOptions from './config/cors.js';
import env from './config/env.js';
import './models/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import requestContext from './middleware/requestContext.js';
import verifyOrigin from './middleware/verifyOrigin.js';
import verifyProxy from './middleware/verifyProxy.js';
import v1Routes from './routes/v1/index.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', env.trustProxy);
app.use(requestContext);
app.use(helmet());
app.use(verifyProxy);
app.use(cors(corsOptions));
app.use(verifyOrigin);
app.use(express.json({ limit: '100kb' }));

app.use('/api/v1', v1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
