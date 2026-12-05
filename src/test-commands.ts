import "reflect-metadata";
import assert from "assert";
import { createApp } from "./main";

async function runTests() {
  console.log("🧪 Starting automated test suite for all 12 BIOT NestJS + Mongoose Commands...\n");
  const app = await createApp();
  await app.listen(0);
  const serverUrl = await app.getUrl();

  async function callCommand(
    method: "GET" | "POST",
    path: string,
    body?: Record<string, unknown>,
    extraHeaders: Record<string, string> = {}
  ) {
    const headers: Record<string, string> = { ...extraHeaders };
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${serverUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const json = (await res.json()) as any;
    return { statusCode: res.status, json };
  }

  // 0. Health check (cloud deployment readiness)
  const resHealth = await callCommand("GET", "/health");
  assert.strictEqual(resHealth.statusCode, 200, "/health should return 200");
  assert.strictEqual(resHealth.json.status, "ok", "/health status should be ok");
  console.log(`✅ 0. /health -> status=${resHealth.json.status}, storage=${resHealth.json.storage}`);

  // 1. product/create (BUC-01)
  const res1 = await callCommand("POST", "/product/create", {
    productName: "Podložka pérová M8"
  });
  assert.strictEqual(res1.statusCode, 200, "product/create should return 200");
  const createdProduct = res1.json;
  assert.ok(createdProduct.productId, "product/create should generate productId");
  console.log(
    `✅ 1. product/create -> Created ${createdProduct.productId} (${createdProduct.productName})`
  );

  // 2. product/update (BUC-02, BUC-14)
  const res2 = await callCommand("POST", "/product/update", {
    productId: createdProduct.productId,
    productName: "Podložka pérová M8 (DIN 127)",
    minimumStock: 40
  });
  assert.strictEqual(res2.statusCode, 200, "product/update should return 200");
  assert.strictEqual(res2.json.minimumStockStatus, "unverifiable");
  console.log(
    `✅ 2. product/update -> minimumStock=40, minimumStockStatus=${res2.json.minimumStockStatus}`
  );

  // 7. gateway/register (BUC-07)
  const gwId = `BR-${Math.floor(100 + Math.random() * 899)}`;
  const res7 = await callCommand("POST", "/gateway/register", {
    gatewayId: gwId,
    gatewayName: "Brána montážní linky B"
  });
  assert.strictEqual(res7.statusCode, 200, "gateway/register should return 200");
  assert.strictEqual(res7.json.authorizationStatus, "verified");
  console.log(
    `✅ 7. gateway/register -> Registered ${gwId} (${res7.json.authorizationStatus})`
  );

  // 8. iotNode/connect (BUC-08)
  const nodeId = `UZ-${Math.floor(100 + Math.random() * 899)}`;
  const srcId = `${nodeId}/V1`;
  const res8 = await callCommand("POST", "/iotNode/connect", {
    nodeId,
    nodeName: "Uzel regálu B",
    gatewayId: gwId,
    sourceIds: [srcId]
  });
  assert.strictEqual(res8.statusCode, 200, "iotNode/connect should return 200");
  console.log(`✅ 8. iotNode/connect -> Connected ${nodeId} with source ${srcId}`);

  // 3. weighingPoint/save (BUC-03)
  const wpId = `VM-${Math.floor(100 + Math.random() * 899)}`;
  const res3 = await callCommand("POST", "/weighingPoint/save", {
    weighingPointId: wpId,
    weighingPointName: "Regál B, pozice 1",
    sourceId: srcId
  });
  assert.strictEqual(res3.statusCode, 200, "weighingPoint/save should return 200");
  console.log(`✅ 3. weighingPoint/save -> Saved ${wpId} bound to ${srcId}`);

  // 4. weighingPoint/assignProduct (BUC-04)
  const res4 = await callCommand("POST", "/weighingPoint/assignProduct", {
    weighingPointId: wpId,
    productId: createdProduct.productId
  });
  assert.strictEqual(
    res4.statusCode,
    200,
    "weighingPoint/assignProduct should return 200"
  );
  console.log(
    `✅ 4. weighingPoint/assignProduct -> Assigned ${createdProduct.productId} to ${wpId}`
  );

  // 9a. measurement/ingest – Empty box measurement (100 g) for Tare (BUC-11)
  const tareMeasId = `M-${Date.now()}-TARE`;
  const res9a = await callCommand("POST", "/measurement/ingest", {
    gatewayId: gwId,
    measurementId: tareMeasId,
    sourceId: srcId,
    measuredWeight: 100.0,
    measuredAt: new Date().toISOString(),
    measurementQuality: "validAndStable"
  });
  assert.strictEqual(
    res9a.statusCode,
    200,
    "measurement/ingest (tare) should return 200"
  );
  console.log(
    `✅ 9a. measurement/ingest -> Ingested empty box measurement (${tareMeasId}, 100g)`
  );

  // 5. weighingPoint/confirmTare (BUC-05)
  const res5 = await callCommand("POST", "/weighingPoint/confirmTare", {
    weighingPointId: wpId,
    measurementId: tareMeasId
  });
  assert.strictEqual(
    res5.statusCode,
    200,
    "weighingPoint/confirmTare should return 200"
  );
  assert.strictEqual(res5.json.tareWeight, 100.0);
  console.log(
    `✅ 5. weighingPoint/confirmTare -> Confirmed tareWeight = ${res5.json.tareWeight}g`
  );

  // 9b. measurement/ingest – Sample of 10 pieces (150 g gross -> 50 g net -> 5 g/pc)
  const calMeasId = `M-${Date.now()}-CAL`;
  const res9b = await callCommand("POST", "/measurement/ingest", {
    gatewayId: gwId,
    measurementId: calMeasId,
    sourceId: srcId,
    measuredWeight: 150.0,
    measuredAt: new Date(Date.now() + 1000).toISOString(),
    measurementQuality: "validAndStable"
  });
  assert.strictEqual(
    res9b.statusCode,
    200,
    "measurement/ingest (calibration) should return 200"
  );

  // 6. product/calibrateUnitWeight (BUC-06)
  const res6 = await callCommand("POST", "/product/calibrateUnitWeight", {
    weighingPointId: wpId,
    sampleCount: 10
  });
  assert.strictEqual(
    res6.statusCode,
    200,
    "product/calibrateUnitWeight should return 200"
  );
  assert.strictEqual(res6.json.unitWeight, 5.0);
  console.log(
    `✅ 6. product/calibrateUnitWeight -> Calibrated unitWeight = ${res6.json.unitWeight}g/pc`
  );

  // 10. stockOverview/load (BUC-13, BUC-14)
  const res10 = await callCommand(
    "GET",
    `/stockOverview/load?productId=${createdProduct.productId}`
  );
  assert.strictEqual(res10.statusCode, 200, "stockOverview/load should return 200");
  const overviewItem = res10.json.productList[0];
  assert.strictEqual(overviewItem.stockEstimate, 10);
  assert.strictEqual(overviewItem.minimumStockStatus, "belowMinimum");
  console.log(
    `✅ 10. stockOverview/load -> stockEstimate=${overviewItem.stockEstimate} ks, minimumStock=${overviewItem.minimumStock} ks, status=${overviewItem.minimumStockStatus}`
  );

  // 11. configuration/load (adminApp)
  const res11 = await callCommand("GET", "/configuration/load");
  assert.strictEqual(res11.statusCode, 200, "configuration/load should return 200");
  const cfg = res11.json;
  const cfgProduct = cfg.productList.find((p: any) => p.productId === createdProduct.productId);
  assert.ok(cfgProduct, "configuration/load should contain created product");
  assert.strictEqual(cfgProduct.unitWeight, 5.0);
  assert.strictEqual(cfgProduct.minimumStockStatus, "belowMinimum");
  const cfgPoint = cfg.weighingPointList.find((w: any) => w.weighingPointId === wpId);
  assert.ok(cfgPoint, "configuration/load should contain created weighing point");
  assert.strictEqual(cfgPoint.sourceId, srcId);
  assert.strictEqual(cfgPoint.tareWeight, 100.0);
  assert.strictEqual(cfgPoint.productId, createdProduct.productId);
  assert.ok(cfg.gatewayList.some((g: any) => g.gatewayId === gwId), "should contain gateway");
  const cfgNode = cfg.iotNodeList.find((n: any) => n.nodeId === nodeId);
  assert.ok(cfgNode, "configuration/load should contain IoT node");
  assert.deepStrictEqual(cfgNode.sourceIds, [srcId]);
  console.log(
    `✅ 11. configuration/load -> ${cfg.productList.length} products, ${cfg.weighingPointList.length} weighing points, ${cfg.gatewayList.length} gateways, ${cfg.iotNodeList.length} nodes`
  );

  const res11b = await callCommand("GET", "/configuration/load", undefined, {
    "x-uu-profile": "Readers"
  });
  assert.strictEqual(res11b.statusCode, 403, "configuration/load must be Authorities only");

  const res11c = await callCommand("GET", "/configuration/load?foo=bar");
  assert.strictEqual(res11c.statusCode, 200);
  assert.ok(
    res11c.json.uuAppErrorMap["biot-inventory-main/configuration/load/unsupportedKeys"],
    "configuration/load should warn about unsupported keys"
  );

  // 12. measurement/getLatest (BUC-05, BUC-06)
  const res12 = await callCommand(
    "GET",
    `/measurement/getLatest?weighingPointId=${encodeURIComponent(wpId)}`
  );
  assert.strictEqual(res12.statusCode, 200, "measurement/getLatest should return 200");
  assert.strictEqual(res12.json.measurementId, calMeasId);
  assert.strictEqual(res12.json.measuredWeight, 150.0);
  assert.strictEqual(res12.json.measurementQuality, "validAndStable");
  assert.strictEqual(res12.json.sourceId, srcId);
  assert.strictEqual(res12.json.isFresh, true);
  console.log(
    `✅ 12. measurement/getLatest -> ${res12.json.measurementId}: ${res12.json.measuredWeight} g, ${res12.json.measurementQuality}, isFresh=${res12.json.isFresh}`
  );

  const res12b = await callCommand("GET", "/measurement/getLatest?weighingPointId=VM-NEEXISTUJE");
  assert.strictEqual(res12b.statusCode, 404);
  assert.ok(
    res12b.json.uuAppErrorMap["biot-inventory-main/measurement/getLatest/weighingPointNotFound"],
    "measurement/getLatest should return weighingPointNotFound"
  );

  const res12c = await callCommand("GET", "/measurement/getLatest");
  assert.strictEqual(res12c.statusCode, 400, "missing weighingPointId -> invalidDtoIn");
  assert.ok(res12c.json.uuAppErrorMap["biot-inventory-main/measurement/getLatest/invalidDtoIn"]);

  // nové vážicí místo bez měření -> null hodnoty, isFresh=false
  const res12d = await callCommand("POST", "/iotNode/connect", {
    nodeId: `${nodeId}-X`,
    nodeName: "Uzel bez měření",
    gatewayId: gwId,
    sourceIds: [`${nodeId}-X/V1`]
  });
  assert.strictEqual(res12d.statusCode, 200);
  const res12e = await callCommand("POST", "/weighingPoint/save", {
    weighingPointName: "Místo bez měření",
    sourceId: `${nodeId}-X/V1`
  });
  assert.strictEqual(res12e.statusCode, 200);
  const res12f = await callCommand(
    "GET",
    `/measurement/getLatest?weighingPointId=${encodeURIComponent(res12e.json.weighingPointId)}`
  );
  assert.strictEqual(res12f.statusCode, 200);
  assert.strictEqual(res12f.json.measuredWeight, null);
  assert.strictEqual(res12f.json.isFresh, false);
  console.log(
    `✅ 12b. measurement/getLatest -> místo ${res12e.json.weighingPointId} bez měření vrací null hodnoty`
  );

  await app.close();
  console.log("\n🎉 All 12 BIOT NestJS + Mongoose Commands verified and passed!");
}

runTests().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
