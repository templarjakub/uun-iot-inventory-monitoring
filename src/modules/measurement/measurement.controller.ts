import { Body, Controller, Get, HttpCode, Post, Query, Req } from "@nestjs/common";
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from "@nestjs/swagger";
import { Request } from "express";
import { Profiles } from "../../common/decorators/profiles.decorator";
import { MeasurementService } from "./measurement.service";
import {
  MeasurementGetLatestDtoIn,
  MeasurementGetLatestDtoOut,
  MeasurementIngestDtoIn,
  MeasurementIngestDtoOut
} from "./measurement.dto";

@ApiTags("4. Measurements & Ingestion (BUC-11, BUC-12)")
@ApiHeader({
  name: "x-uu-profile",
  required: false,
  description:
    "Application Profile: Gateways pro measurement/ingest, Authorities pro measurement/getLatest (default: první povolený profil)"
})
@Controller("measurement")
export class MeasurementController {
  constructor(private readonly measurementService: MeasurementService) {}

  @Post("ingest")
  @HttpCode(200)
  @Profiles("Gateways")
  @ApiOperation({
    summary:
      "9. measurement/ingest (BUC-11, BUC-12, BUC-14) – Přijme měření z brány a přepočítá zásobu",
    description:
      "Přijme záznam měření z registrované a ověřené komunikační brány, zajistí idempotenci (measurementId), uloží měření a přepočítá odhad zásoby (BUC-12, BUC-14)."
  })
  @ApiOkResponse({ type: MeasurementIngestDtoOut })
  async ingest(
    @Body() dtoIn: MeasurementIngestDtoIn,
    @Req() req: Request
  ): Promise<MeasurementIngestDtoOut> {
    return this.measurementService.ingest(dtoIn, req.body);
  }

  @Get("getLatest")
  @Profiles("Authorities")
  @ApiOperation({
    summary:
      "12. measurement/getLatest (BUC-05, BUC-06) – Vrátí poslední měření zdroje vážicího místa",
    description:
      "Vrátí poslední přijaté měření pro zdroj přiřazený k vážicímu místu (weighingPointId) pro zobrazení a obnovení v MeasurementInfo (TareForm, CalibrationForm). Pokud měření chybí, jsou údaje null a isFresh = false."
  })
  @ApiOkResponse({ type: MeasurementGetLatestDtoOut })
  async getLatest(
    @Query() dtoIn: MeasurementGetLatestDtoIn,
    @Req() req: Request
  ): Promise<MeasurementGetLatestDtoOut> {
    return this.measurementService.getLatest(dtoIn, req.query);
  }
}
