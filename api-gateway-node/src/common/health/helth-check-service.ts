import { Injectable, Logger } from '@nestjs/common';
import { HealthStatus, ServiceHealth } from './helth-check-interface';
import { CircuitBreakerService } from '../circuit-breaker/circuit-breaker.service';
import { HttpService } from '@nestjs/axios';
import { serviceConfig } from '../../config/gateway.config';
import { firstValueFrom, timeout } from 'rxjs';

@Injectable()
export class HealthCheckService {
  private readonly logger = new Logger(HealthCheckService.name);
  private readonly healthCache = new Map<string, ServiceHealth>();

  constructor(
    private readonly httpService: HttpService,
    private readonly circuitBreakerService: CircuitBreakerService,
  ) {}

  async checkServiceHealth(
    serviceName: keyof typeof serviceConfig,
  ): Promise<ServiceHealth> {
    const service = serviceConfig[serviceName];
    const startTime = Date.now();

    try {
      const health = await this.circuitBreakerService.executeWithCircuitBreaker(
        async () => {
          const response = await firstValueFrom(
            this.httpService
              .get(`${service.url}/health`, {
                timeout: service.timeout,
              })
              .pipe(timeout(service.timeout)),
          );
          return response.status;
        },
        async () => {
          throw new Error('Circuit breakler fallback');
        },
        `health-${serviceName}`,
      );
      const responseTime = Date.now() - startTime;
      const serviceHealth: ServiceHealth = {
        name: serviceName,
        url: service.url,
        status: HealthStatus.HEALTHY,
        responseTime,
        lastChecked: new Date(),
      };
      this.healthCache.set(serviceName, serviceHealth);
      return serviceHealth;
    } catch (error) {
      this.logger.error(error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const serviceHealth: ServiceHealth = {
        name: serviceName,
        url: service.url,
        status: HealthStatus.UNHEALTHY,
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error : new Error(errorMessage),
        lastChecked: new Date(),
      };
      this.healthCache.set(serviceName, serviceHealth);
      this.logger.error(
        `Health check failed for ${serviceName}: ${errorMessage}`,
      );
      return serviceHealth;
    }
  }

  async checkAllServices(): Promise<ServiceHealth[]> {
    const services: (keyof typeof serviceConfig)[] = [
      'users',
      'products',
      'checkout',
      'payments',
    ];

    const healthChecks = await Promise.allSettled(
      services.map((serviceName) => this.checkServiceHealth(serviceName)),
    );

    return healthChecks.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          name: services[index],
          url: serviceConfig[services[index]].url,
          status: HealthStatus.UNHEALTHY,
          responseTime: 0,
          error: result.reason?.message || 'Unknown error',
          lastChecked: new Date(),
        };
      }
    });
  }

  getCachedHealth(
    serviceName: keyof typeof serviceConfig,
  ): ServiceHealth | undefined {
    return this.healthCache.get(serviceName);
  }
}
