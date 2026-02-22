import { LoggerService, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export class CustomLogger extends Logger implements LoggerService {
    private logsDir = path.join(process.cwd(), 'logs');

    constructor(context: string) {
        super(context);
        if (!fs.existsSync(this.logsDir)) {
            fs.mkdirSync(this.logsDir);
        }
    }

    private writeToFile(fileName: string, message: string) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${this.context || 'Application'}] ${message}\n`;
        const filePath = path.join(this.logsDir, fileName);
        fs.appendFileSync(filePath, logEntry);
    }

    log(message: string) {
        super.log(message);
        this.writeToFile('combined.log', `LOG: ${message}`);
    }

    error(message: string, trace?: string) {
        super.error(message, trace);
        this.writeToFile('combined.log', `ERROR: ${message}`);
        this.writeToFile('error.log', `ERROR: ${message}${trace ? ` | Trace: ${trace}` : ''}`);
    }

    warn(message: string) {
        super.warn(message);
        this.writeToFile('combined.log', `WARN: ${message}`);
    }

    debug(message: string) {
        super.debug(message);
        this.writeToFile('combined.log', `DEBUG: ${message}`);
    }
}
