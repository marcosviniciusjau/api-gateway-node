import { Module } from '@nestjs/common';
import { HealthCheckService } from './helth-check-service';
import { CircuitBreakerModule } from '../circuit-breaker/circuit-breaker.model';
import { HttpModule } from '@nestjs/axios';

@Module({
  providers: [HealthCheckService],
  exports: [HealthCheckService],
  imports: [HttpModule, CircuitBreakerModule],
})
export class HealthCheckModule {}