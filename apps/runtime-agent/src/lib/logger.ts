import pino from 'pino';
import { env } from '../env.js';

const loggerOptions =
  env.NODE_ENV === 'development'
    ? {
        level: 'debug' as const,
        transport: {
          target: 'pino-pretty',
          options: {
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }
    : {
        level: 'info' as const,
      };

export const logger = pino(loggerOptions);
