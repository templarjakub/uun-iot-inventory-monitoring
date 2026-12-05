import { Controller, Get, Query, Req } from "@nestjs/common";
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from "@nestjs/swagger";
import { Request } from "express";
import { Profiles } from "../../common/decorators/profiles.decorator";
import { ConfigurationService } from "./configuration.service";
import {
  ConfigurationLoadDtoIn,
  ConfigurationLoadDtoOut
} from "./configuration.dto";

@ApiTags("6. Configuration (adminApp)")
@ApiHeader({
  name: "x-uu-profile",
  required: false,
  description: "Application Profile: Authorities (default: Authorities)"
})
@Controller("configuration")
export class ConfigurationController {
  constructor(private readonly configurationService: ConfigurationService) {}

  @Get("load")
  @Profiles("Authorities")
  @ApiOperation({
    summary:
      "11. configuration/load – Načte produkty, vážicí místa, gatewaye a IoT uzly",
    description:
      "Načte aktuální evidenci produktů (včetně minimumStockStatus), vážicích míst, registrovaných bran a připojených IoT uzlů pro administrační rozhraní (ConfigurationTabs a formuláře v adminApp)."
  })
  @ApiOkResponse({ type: ConfigurationLoadDtoOut })
  async load(
    @Query() dtoIn: ConfigurationLoadDtoIn,
    @Req() req: Request
  ): Promise<ConfigurationLoadDtoOut> {
    return this.configurationService.load(dtoIn, req.query);
  }
}
