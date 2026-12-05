import { ApiProperty } from "@nestjs/swagger";

/**
 * 11. Command: configuration/load (adminApp)
 * Command_List_Additions.md – dtoIn je prázdný objekt.
 */
export class ConfigurationLoadDtoIn {}

export class ConfigurationProductItemDto {
  @ApiProperty({ example: "671b5e9a1c2d3e4f5a6b7c8d" })
  id: string;

  @ApiProperty({ example: "PRD-001" })
  productId: string;

  @ApiProperty({ example: "Šroub M6 × 20 mm" })
  productName: string;

  @ApiProperty({ example: 6.0, nullable: true })
  unitWeight: number | null;

  @ApiProperty({ example: 50, nullable: true })
  minimumStock: number | null;

  @ApiProperty({
    example: "belowMinimum",
    enum: ["belowMinimum", "ok", "unverifiable", "notSet"]
  })
  minimumStockStatus: string;
}

export class ConfigurationWeighingPointItemDto {
  @ApiProperty({ example: "671b5f001c2d3e4f5a6b7c8e" })
  id: string;

  @ApiProperty({ example: "VM-001" })
  weighingPointId: string;

  @ApiProperty({ example: "Regál A, pozice 1" })
  weighingPointName: string;

  @ApiProperty({ example: "PRD-001", nullable: true })
  productId: string | null;

  @ApiProperty({ example: 100.0, nullable: true })
  tareWeight: number | null;

  @ApiProperty({ example: "UZ-001/V1" })
  sourceId: string;

  @ApiProperty({ example: "2026-10-25T09:50:00.000Z" })
  configurationValidFrom: string;

  @ApiProperty({
    example: "current",
    enum: ["current", "stale", "waitingForMeasurement", "incompleteConfig"]
  })
  measurementStatus: string;
}

export class ConfigurationGatewayItemDto {
  @ApiProperty({ example: "671b60101c2d3e4f5a6b7c90" })
  id: string;

  @ApiProperty({ example: "BR-001" })
  gatewayId: string;

  @ApiProperty({ example: "Brána skladu dílny" })
  gatewayName: string;

  @ApiProperty({ example: "verified", enum: ["registered", "verified", "verificationFailed"] })
  authorizationStatus: string;

  @ApiProperty({ example: ["UZ-001"] })
  nodeIds: string[];

  @ApiProperty({ example: "deliveredAndRetained" })
  deliveryState: string;
}

export class ConfigurationIotNodeItemDto {
  @ApiProperty({ example: "671b60501c2d3e4f5a6b7c91" })
  id: string;

  @ApiProperty({ example: "UZ-001" })
  nodeId: string;

  @ApiProperty({ example: "Vážicí uzel regálu A" })
  nodeName: string;

  @ApiProperty({ example: "BR-001" })
  gatewayId: string;

  @ApiProperty({ example: ["UZ-001/V1", "UZ-001/V2"] })
  sourceIds: string[];

  @ApiProperty({ example: "testReceived", enum: ["unverified", "testReceived", "active"] })
  measurementStatus: string;
}

export class ConfigurationLoadDtoOut {
  @ApiProperty({ type: [ConfigurationProductItemDto] })
  productList: ConfigurationProductItemDto[];

  @ApiProperty({ type: [ConfigurationWeighingPointItemDto] })
  weighingPointList: ConfigurationWeighingPointItemDto[];

  @ApiProperty({ type: [ConfigurationGatewayItemDto] })
  gatewayList: ConfigurationGatewayItemDto[];

  @ApiProperty({ type: [ConfigurationIotNodeItemDto] })
  iotNodeList: ConfigurationIotNodeItemDto[];

  @ApiProperty({ example: {} })
  uuAppErrorMap: Record<string, unknown>;
}
