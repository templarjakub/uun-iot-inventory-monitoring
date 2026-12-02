// České texty pro známé kódy chyb a varování z backendu.
// Neznámý kód → použije se zpráva z backendu.

export const ERROR_MESSAGES = {
  networkError: "Nepodařilo se spojit s backendem. Běží server?",
  notAuthorized: "Aktuální profil nemá na tuto akci oprávnění.",
  invalidDtoIn: "Odeslaná data nejsou platná.",
  productNotFound: "Produkt nenalezen.",
  weighingPointNotFound: "Vážicí místo neexistuje.",
  sourceNotFound: "Zdroj měření není evidovaný na žádném IoT uzlu.",
  sourceAlreadyAssigned: "Zdroj měření už je přiřazený jinému vážicímu místu.",
  unusableTareMeasurement:
    "Měření chybí, je staré, neplatné, nestabilní nebo záporné – táru nelze potvrdit.",
  weighingPointNotReadyForCalibration: "Vážicí místo nemá přiřazený produkt nebo ověřenou táru.",
  invalidCalibrationMeasurement:
    "Měření chybí, je staré, nestabilní, nebo čistá hmotnost vzorku není kladná.",
  gatewayAlreadyRegistered: "Gateway s touto identitou už je registrovaná.",
  gatewayNotVerified: "Vybraná gateway není ověřená.",
  ambiguousSourceId: "Některý ze zdrojů měření už patří jinému IoT uzlu.",
  unauthorizedGatewayOrSource: "Gateway nebo zdroj měření nemá oprávnění."
};

export const WARNING_MESSAGES = {
  unsupportedKeys: "Požadavek obsahoval nepodporované klíče.",
  incompleteCalibrationOrTare: "Tára / kalibrace není ověřena, odhad nelze potvrdit.",
  testMeasurementNotReceived: "Zdroj nedostupný – chybějící údaj neznamená nulu."
};
