import { Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ProxyModule } from './proxy/proxy.module';
import { MiddlewareModule } from './middleware/middleware.module';
import { LoggingMiddleware } from './middleware/logging/logging.middleware.js';
import { AuthModule } from './auth/auth.module';
import { CustomThrottlerGuard } from './guards/throttler.guard.js';
import { APP_GUARD } from '@nestjs/core';
import { HealthModule } from './health/health.module';
import { HealthCheckModule } from './common/health/helth-check-module.js';
import { CircuitBreakerModule } from './common/circuit-breaker/circuit-breaker.model.js';
import { FallbackModule } from './common/fallback/fallback.module.js';
import { RetryModule } from './common/retry/retry.module.js';
import { TimeoutModule } from './common/timeout/timeout.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) =>  [
          {
            name: 'short',
            ttl: 1000, 
            limit:configService.get<number>('THROTTLE_LIMIT_SHORT', 10), 
          },
          {
            name: 'medium',
            ttl: 60000, // 1 minute
            limit: configService.get<number>('THROTTLE_LIMIT_MEDIUM', 100),
          },
          {
            name: 'long',
            ttl: 900000, // 15 minute
            limit: configService.get<number>('THROTTLE_LIMIT_LONG', 1000), 
          },
        ],
        inject: [ConfigService],
    }),
    ProxyModule,
    MiddlewareModule,
    AuthModule,
    HealthModule,
    HealthCheckModule,
    FallbackModule,
    CircuitBreakerModule,
    RetryModule,
    TimeoutModule
  ],
  controllers: [AppController],
  providers: [AppService, {
    provide: APP_GUARD,
    useClass: CustomThrottlerGuard,
  }],
})
export class AppModule implements NestModule{
  configure(consumer: import("@nestjs/common").MiddlewareConsumer): void {
    consumer.apply(LoggingMiddleware).forRoutes('*');
  }
}
