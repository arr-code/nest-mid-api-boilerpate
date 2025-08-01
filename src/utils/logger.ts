// Logging utility for request/response logging
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@/config/config.service';
import * as fs from 'fs';
import * as path from 'path';

export interface LogEntry {
  timestamp: string;
  method: string;
  route: string;
  clientIp: string;
  requestBody?: any;
  responseBody?: any;
  statusCode: number;
  duration: number;
}

@Injectable()
export class Logger {
  constructor(private readonly configService: ConfigService) {
    this.ensureLogDirectory();
  }

  private ensureLogDirectory(): void {
    const logPath = this.configService.logging.file_path;
    const logDir = path.dirname(logPath);
    
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  log(entry: LogEntry): void {
    const logConfig = this.configService.logging;
    
    if (logConfig.console_output) {
      this.logToConsole(entry);
    }

    this.logToFile(entry);
  }

  private logToConsole(entry: LogEntry): void {
    const logMessage = this.formatLogEntry(entry);
    console.log(logMessage);
  }

  private logToFile(entry: LogEntry): void {
    const logPath = this.configService.logging.file_path;
    const logMessage = this.formatLogEntry(entry) + '\n';
    
    try {
      fs.appendFileSync(logPath, logMessage);
    } catch (error) {
      console.error('Failed to write to log file:', error.message);
    }
  }

  private formatLogEntry(entry: LogEntry): string {
    const logConfig = this.configService.logging;
    
    const baseLog = {
      timestamp: entry.timestamp,
      method: entry.method,
      route: entry.route,
      clientIp: entry.clientIp,
      statusCode: entry.statusCode,
      duration: `${entry.duration}ms`,
    };

    const fullLog = {
      ...baseLog,
      ...(logConfig.log_requests && entry.requestBody ? { requestBody: entry.requestBody } : {}),
      ...(logConfig.log_responses && entry.responseBody ? { responseBody: entry.responseBody } : {}),
    };

    return JSON.stringify(fullLog);
  }

  error(message: string, error?: any): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      message,
      error: error?.stack || error,
    };

    const logMessage = JSON.stringify(logEntry);
    
    if (this.configService.logging.console_output) {
      console.error(logMessage);
    }

    try {
      const logPath = this.configService.logging.file_path;
      fs.appendFileSync(logPath, logMessage + '\n');
    } catch (writeError) {
      console.error('Failed to write error to log file:', writeError.message);
    }
  }

  info(message: string, data?: any): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      ...(data ? { data } : {}),
    };

    const logMessage = JSON.stringify(logEntry);
    
    if (this.configService.logging.console_output) {
      console.log(logMessage);
    }

    try {
      const logPath = this.configService.logging.file_path;
      fs.appendFileSync(logPath, logMessage + '\n');
    } catch (writeError) {
      console.error('Failed to write info to log file:', writeError.message);
    }
  }
}