import { Injectable } from "@nestjs/common";
import { ProductDao } from "../../persistence/dao/product.dao";
import { WeighingPointDao } from "../../persistence/dao/weighing-point.dao";
import { IotGatewayDao } from "../../persistence/dao/iot-gateway.dao";
import { IotNodeDao } from "../../persistence/dao/iot-node.dao";
import { StockEvaluationService } from "../stock-overview/stock-evaluation.service";
import { checkUnsupportedKeys } from "../../common/utils/uu-app-error";
import {
  ConfigurationLoadDtoIn,
  ConfigurationLoadDtoOut,
  ConfigurationProductItemDto
} from "./configuration.dto";

@Injectable()
export class ConfigurationService {
  constructor(
    private readonly productDao: ProductDao,
    private readonly weighingPointDao: WeighingPointDao,
    private readonly iotGatewayDao: IotGatewayDao,
    private readonly iotNodeDao: IotNodeDao,
    private readonly stockEvaluationService: StockEvaluationService
  ) {}

  /**
   * 11. Command: configuration/load (adminApp)
   */
  async load(
    _dtoIn: ConfigurationLoadDtoIn,
    rawQuery: unknown
  ): Promise<ConfigurationLoadDtoOut> {
    // Step 1: Standardní validace dtoIn (unsupportedKeys) – dtoIn nemá žádné klíče
    const uuAppErrorMap = checkUnsupportedKeys(rawQuery, [], "configuration/load");

    // Step 2: Načte produkty a doplní aktuální minimumStockStatus (BUC-14).
    // evaluateProduct zároveň přepne zastaralá místa na "stale", proto se
    // vážicí místa načítají až po vyhodnocení produktů.
    const { itemList: products } = await this.productDao.list();
    const productList: ConfigurationProductItemDto[] = [];
    for (const product of products) {
      const evaluated = await this.stockEvaluationService.evaluateProduct(product);
      productList.push({
        id: product.id,
        productId: product.productId,
        productName: product.productName,
        unitWeight: product.unitWeight,
        minimumStock: product.minimumStock,
        minimumStockStatus: evaluated.minimumStockStatus
      });
    }

    const { itemList: weighingPoints } = await this.weighingPointDao.list();
    const { itemList: gateways } = await this.iotGatewayDao.list();
    const { itemList: nodes } = await this.iotNodeDao.list();

    // Step 3: Vrátí dtoOut se všemi čtyřmi seznamy (seřazené podle business ID)
    return {
      productList: productList.sort((a, b) => a.productId.localeCompare(b.productId)),
      weighingPointList: weighingPoints
        .map((wp) => ({
          id: wp.id,
          weighingPointId: wp.weighingPointId,
          weighingPointName: wp.weighingPointName,
          productId: wp.productId,
          tareWeight: wp.tareWeight,
          sourceId: wp.sourceId,
          configurationValidFrom: wp.configurationValidFrom,
          measurementStatus: wp.measurementStatus
        }))
        .sort((a, b) => a.weighingPointId.localeCompare(b.weighingPointId)),
      gatewayList: gateways
        .map((gw) => ({
          id: gw.id,
          gatewayId: gw.gatewayId,
          gatewayName: gw.gatewayName,
          authorizationStatus: gw.authorizationStatus,
          nodeIds: gw.nodeIds,
          deliveryState: gw.deliveryState
        }))
        .sort((a, b) => a.gatewayId.localeCompare(b.gatewayId)),
      iotNodeList: nodes
        .map((node) => ({
          id: node.id,
          nodeId: node.nodeId,
          nodeName: node.nodeName,
          gatewayId: node.gatewayId,
          sourceIds: node.sourceIds,
          measurementStatus: node.measurementStatus
        }))
        .sort((a, b) => a.nodeId.localeCompare(b.nodeId)),
      uuAppErrorMap
    };
  }
}
