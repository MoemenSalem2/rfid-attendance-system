import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RequestLoggerInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    
    return next.handle().pipe(
      tap(() => this.logRequest(req, res.statusCode)),
      catchError((error) => {
        const status = error.status || 500;
        this.logRequest(req, status);
        return throwError(() => error);
      }),
    );
  }

  private logRequest(req: any, statusCode: number) {
    const deviceId = req.device?.id;
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    
    this.prisma.apiRequestLog.create({
      data: {
        endpoint: req.originalUrl || req.url,
        method: req.method,
        clientIp: String(clientIp).substring(0, 100),
        deviceId: deviceId || null,
      }
    }).catch(err => {
      console.error('Failed to log request', err);
    });
  }
}
