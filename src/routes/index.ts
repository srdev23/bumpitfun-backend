import { Router } from 'express';
import authRoutes from './authRoutes';
import walletRoutes from './walletRoutes';
import tokenRoutes from './tokenRoutes';
import creditRoutes from './creditRoutes';
import bumpRoutes from './bumpRoutes';
 
const routes = Router();

routes.use('/auth', authRoutes); 
routes.use('/wallet', walletRoutes); 
routes.use('/token', tokenRoutes); 
routes.use('/credits', creditRoutes); 
routes.use('/bump', bumpRoutes); 

export default routes;