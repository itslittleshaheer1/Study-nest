import { Router } from 'express';
import { getHealthHandler } from '../controllers/healthController.js';

const healthRouter = Router();

healthRouter.get('/health', getHealthHandler);

export default healthRouter;
