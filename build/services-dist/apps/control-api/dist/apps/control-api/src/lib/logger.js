import pino from 'pino';
import { env } from '../env.js';
const loggerOptions = env.NODE_ENV === 'development'
    ? {
        level: 'debug',
        transport: {
            target: 'pino-pretty',
            options: {
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
            },
        },
    }
    : {
        level: 'info',
    };
export const logger = pino(loggerOptions);
//# sourceMappingURL=logger.js.map