import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { specs, swaggerUi } from './swagger';

dotenv.config();

const app: Application = express();

app.use(helmet());

app.use(
  cors({
    origin: '*',

    credentials: true,
  }),
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

const apiPrefix = process.env.API_PREFIX || '/api';
app.use(apiPrefix, routes);
if (apiPrefix !== '/') {
  app.use('/', routes);
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
