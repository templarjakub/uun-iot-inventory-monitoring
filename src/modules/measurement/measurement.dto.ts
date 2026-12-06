import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsNotEmpty, IsNumber, IsString } from "class-validator";
import { MeasurementQuality } from "../../persistence/schemas/measurement.schema";

/**
 * 9. Command: measurement/ingest (BUC-11, BUC-12, BUC-14)
 */
export class MeasurementIngestDtoIn {
  @ApiProperty({ example: "BR-001" })
  @IsString()
  @IsNotEmpty()
  gatewayId: string;

  @ApiProperty({ example: "M-20261025-0199" })
  @IsString()
  @IsNotEmpty()
  measurementId: string;

  @ApiProperty({ example: "UZ-001/V1" })
  @IsString()
  @IsNotEmpty()
  sourceId: string;

  @ApiProperty({ example: 280.0 })
  @IsNumber()
  measuredWeight: number;

  @ApiProperty({ example: "2026-10-25T10:05:00.000Z" })
  @IsString()
  @IsNotEmpty()
  measuredAt: string;

  @ApiProperty({
    example: "validAndStable",
    enum: ["validAndStable", "unstable", "invalid"]
  })
  @IsString()
  @IsIn(["validAndStable", "unstable", "invalid"])
  measurementQuality: MeasurementQuality;
}

export class MeasurementIngestDtoOut {
  @ApiProperty({ example: "M-20261025-0199" })
  measurementId: string;

  @ApiProperty({ example: "BR-001" })
  gatewayId: string;

  @ApiProperty({ example: "UZ-001/V1" })
  sourceId: string;

  @ApiProperty({ example: "VM-001", nullable: true })
  weighingPointId: string | null;

  @ApiProperty({ example: "2026-10-25T10:05:00.000Z" })
  measuredAt: string;

  @ApiProperty({ example: "2026-10-25T10:05:01.000Z" })
  receivedAt: string;

  @ApiProperty({ example: "verified" })
  authorizationStatus: string;

  @ApiProperty({ example: "acknowledged" })
  deliveryState: string;

  @ApiProperty({ example: 30, nullable: true })
  stockEstimate: number | null;

  @ApiProperty({ example: "current" })
  measurementStatus: string;

  @ApiProperty({ example: {} })
  uuAppErrorMap: Record<string, unknown>;
}

/**
 * 12. Command: measurement/getLatest (BUC-05, BUC-06)
 */
export class MeasurementGetLatestDtoIn {
  @ApiProperty({ example: "VM-001" })
  @IsString()
  @IsNotEmpty()
  weighingPointId: string;
}

export class MeasurementGetLatestDtoOut {
  @ApiProperty({ example: "VM-001" })
  weighingPointId: string;

  @ApiProperty({ example: "UZ-001/V1" })
  sourceId: string;

  @ApiProperty({ example: "M-20261025-0101", nullable: true })
  measurementId: string | null;

  @ApiProperty({ example: 100.0, nullable: true })
  measuredWeight: number | null;

  @ApiProperty({ example: "2026-10-25T10:00:00.000Z", nullable: true })
  measuredAt: string | null;

  @ApiProperty({
    example: "validAndStable",
    enum: ["validAndStable", "unstable", "invalid"],
    nullable: true
  })
  measurementQuality: MeasurementQuality | null;

  @ApiProperty({ example: true })
  isFresh: boolean;

  @ApiProperty({ example: {} })
  uuAppErrorMap: Record<string, unknown>;
}
