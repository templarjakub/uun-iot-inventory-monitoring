import { callCommand } from "./client.js";

// Jedna funkce na každý command z Command Listu (1–12).
// Všechny berou (dtoIn, options), kde options = { profile, signal }.

// 1, 2, 6 – produkty
export const productCreate = (dtoIn, opts) => callCommand("POST", "product/create", dtoIn, opts);
export const productUpdate = (dtoIn, opts) => callCommand("POST", "product/update", dtoIn, opts);
export const productCalibrateUnitWeight = (dtoIn, opts) =>
  callCommand("POST", "product/calibrateUnitWeight", dtoIn, opts);

// 3, 4, 5 – vážicí místa
export const weighingPointSave = (dtoIn, opts) => callCommand("POST", "weighingPoint/save", dtoIn, opts);
export const weighingPointAssignProduct = (dtoIn, opts) =>
  callCommand("POST", "weighingPoint/assignProduct", dtoIn, opts);
export const weighingPointConfirmTare = (dtoIn, opts) =>
  callCommand("POST", "weighingPoint/confirmTare", dtoIn, opts);

// 7, 8 – IoT infrastruktura
export const gatewayRegister = (dtoIn, opts) => callCommand("POST", "gateway/register", dtoIn, opts);
export const iotNodeConnect = (dtoIn, opts) => callCommand("POST", "iotNode/connect", dtoIn, opts);

// 10 – přehled zásob
export const stockOverviewLoad = (dtoIn, opts) => callCommand("GET", "stockOverview/load", dtoIn, opts);

// 11, 12 – GET commandy pro adminApp (Command_List_Additions.md)
export const configurationLoad = (dtoIn, opts) => callCommand("GET", "configuration/load", dtoIn, opts);
export const measurementGetLatest = (dtoIn, opts) =>
  callCommand("GET", "measurement/getLatest", dtoIn, opts);

// 9 – measurement/ingest volá jen gateway (profil Gateways), frontend ho nepotřebuje.
