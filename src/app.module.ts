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
