import { Module } from '@nestjs/common';
import { HealthCheckService } from './helth-check-service';

@Module({
  providers: [HealthCheckService],
  exports: [HealthCheckService],
})
export class HealthCheckModule {}