import { Environment } from './environment.model';

// Production build. Replace apiUrl with the real API address when you deploy (Day 20).
// Never put secrets here: everything in this file is visible to anyone using the app.
export const environment: Environment = {
  production: true,
  apiUrl: 'https://api.example.com',
};
