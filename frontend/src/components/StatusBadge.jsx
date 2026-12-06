// Sdílený barevný štítek stavu (Components.md → StatusBadge).
// Hodnoty odpovídají přesně backendovým enumům.
// Neznámá nebo null hodnota → šedý štítek „Neznámý“.

const VARIANTS = {
  measurement: {
    // stav měření produktu
    completeAndCurrent: { label: "Aktuální a úplné", tone: "success" },
    incomplete: { label: "Neúplné", tone: "warning" },
    stale: { label: "Zastaralé", tone: "warning" },
    unknown: { label: "Neznámé", tone: "neutral" },
    // stav měření vážicího místa
    current: { label: "Aktuální", tone: "success" },
    waitingForMeasurement: { label: "Čeká na měření", tone: "info" },
    incompleteConfig: { label: "Neúplná konfigurace", tone: "warning" }
  },
  nodeMeasurement: {
    unverified: { label: "Neověřeno", tone: "warning" },
    testReceived: { label: "Zkušební měření přijato", tone: "info" },
    active: { label: "Aktivní", tone: "success" }
  },
  minimumStock: {
    belowMinimum: { label: "Pod minimem", tone: "danger" },
    ok: { label: "V pořádku", tone: "success" },
    unverifiable: { label: "Nelze ověřit", tone: "neutral" },
    notSet: { label: "Nenastaveno", tone: "neutral" }
  },
  quality: {
    validAndStable: { label: "Platné a stabilní", tone: "success" },
    unstable: { label: "Nestabilní", tone: "warning" },
    invalid: { label: "Neplatné", tone: "danger" }
  },
  authorization: {
    registered: { label: "Registrována", tone: "info" },
    verified: { label: "Ověřena", tone: "success" },
    verificationFailed: { label: "Ověření selhalo", tone: "danger" }
  }
};

const UNKNOWN = { label: "Neznámý", tone: "neutral" };

export default function StatusBadge({ type = "measurement", value }) {
  const def = VARIANTS[type]?.[value] ?? UNKNOWN;
  return (
    <span className={`badge badge--${def.tone}`} title={value ?? "null"}>
      {def.label}
    </span>
  );
}
