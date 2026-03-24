import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
// import morgan from 'morgan';

import { dbConnect } from './src/config/db';  // Ensure the correct file extension
import routes from './src/routes';
import { PORT } from './config';

const app = express();
dbConnect();

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
// app.use(morgan('dev'));

app.get('/', (req, res) => {
  res.status(200).json('⏳ Server is running!');
});

app.use('/api/v1', routes);

app.listen(PORT, () => {
  console.log(`⏳ Server is running on http://localhost:${PORT}`);
});
