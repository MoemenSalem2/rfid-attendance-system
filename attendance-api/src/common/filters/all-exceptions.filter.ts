import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Internal server error';
    let success = false;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res: any = exception.getResponse();
      message = typeof res === 'string' ? res : res.message || res;
    } else if (exception instanceof PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        const target = (exception.meta as any)?.target;
        message = Array.isArray(target) && target.includes('event_id')
          ? 'Duplicate event'
          : 'A record with this unique value already exists';
      }
    } else if (exception instanceof Error) {
      console.error('Unhandled exception:', exception);
      message = 'Internal server error';
    }

    response.status(status).json({
      success,
      message,
      requestId: request.headers['x-request-id'] || request.id,
      timestamp: new Date().toISOString(),
    });
  }
}
