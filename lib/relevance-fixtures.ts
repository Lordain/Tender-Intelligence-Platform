/**
 * Permanent regression fixtures for lib/relevance.ts's classifyRelevance().
 *
 * This is the "growing whitelist" the user asked for (2026-09-02): a rule-
 * based Pre-Screening filter (see relevance.ts's own header comment for why
 * this stays rule-based rather than ML — it's a cheap Layer 1 cost-control
 * pass that has to run before any paid AI call) can't literally "train" on
 * new data, but it CAN remember every real, human-confirmed example
 * permanently and re-verify all of them on every future rule change. That's
 * what this file is: every real tender title/case the user has explicitly
 * confirmed the correct tier for, across this whole session, kept as a
 * permanent test case rather than a one-off verification script that gets
 * thrown away.
 *
 * Workflow going forward: when the user pastes new real examples with a
 * stated expected tier, append them here (with a `note` explaining the
 * source/reasoning) and run `npm run test:relevance`. A failure means
 * either the new case needs a rule change, or an existing rule regressed —
 * exactly the check that would have caught the "puertos" plural gap
 * immediately instead of by chance.
 */

import type { Tender, TenderScopeType } from "@/types/tender";

export type RelevanceFixture = {
  title: string;
  expectedTier: "flagship" | "significant" | "standard" | "excluded";
  note: string;
  summary?: string;
  industries?: string[];
  scopeType?: TenderScopeType;
  estimatedValue?: number;
  currency?: string;
  buyer?: string;
  country?: string;
  governmentLevel?: Tender["governmentLevel"];
  isNationalPriorityProject?: boolean;
  structuredDurationDays?: number;
  /** tenders.procedure_type — set only by fixtures that exercise the procedure rule (see PRICE_ONLY_AUCTION_PROCEDURES). */
  procedureType?: string;
  /** tenders.tender_number — set only by fixtures that exercise the Mexican procedure-character rule (see isMexicoInternationalBulkPurchase). */
  tenderNumber?: string;
};

export const RELEVANCE_FIXTURES: RelevanceFixture[] = [

  // --- ANEEL federal concession auctions (2026-09-19) ---------------------
  // The first real ANEEL import produced ten lots of 500 kV line and
  // substation construction, every one "standard". Nothing was broken: the
  // tier system is value-driven, ANEEL publishes no per-lot amount on the
  // auction page, and download.aneel.gov.br — where reports R1–R5 live, the
  // per-lot economic studies — times out from every network tried. So the
  // procedure the buyer declared is the only scale statement available, and
  // for a 30-year federal concession it is a decisive one.
  {
    title: "Leilão de Transmissão ANEEL nº 1/2026 — Lote 1 (RJ/SP/MG): LT 230 kV Santa Cabeça - Nilo Peçanha C1, CS; SE 230/138 kV Nilo Peçanha; SE 500/138 kV Nova Extrema",
    expectedTier: "flagship",
    note: "Real, from the captured Leilão 001/2026 page. Leilão de Transmissão 1/2027 is R$ 12,9 bi over twelve lots — about R$ 1 bi each — and this auction is the same shape. No estimatedValue exists to say so, which is exactly why the procedure has to.",
    country: "Brazil", scopeType: "works", governmentLevel: "federal", industries: ["power"],
    procedureType: "Leilão de Transmissão",
  },
  {
    title: "Leilão de Reserva de Capacidade na forma de Potência de 2026 — LRCAP, armazenamento em baterias",
    expectedTier: "flagship",
    note: "The storage side of the same rule: LRCAP 5 e 6/2026, ~R$ 20 bi between them, held 2 and 4 December 2026. Lives on editais_geracao, not the transmission application, so it reaches the classifier through a different reader and must not depend on one.",
    country: "Brazil", scopeType: "works", governmentLevel: "federal", industries: ["power"],
    procedureType: "Leilão de Reserva de Capacidade",
  },
  {
    title: "Leilão de bens inservíveis — veículos e sucata da frota municipal",
    expectedTier: "excluded",
    note: "THE GUARD. A Brazilian município also holds leilões — to sell off scrap and seized vehicles. That is why the rule matches full procedure phrases and requires governmentLevel federal, instead of a bare /leilão/ which would promote this.",
    country: "Brazil", scopeType: "equipment", governmentLevel: "municipal",
    procedureType: "Leilão",
  },
  {
    title: "Leilão de Transmissão — alienação de lote de equipamentos usados",
    expectedTier: "excluded",
    note: "The other half of the guard: the procedure phrase matches but the level is not federal, so the phrase alone promotes nothing and the row falls through to what it actually is — a disposal sale of used equipment, which this corpus excludes. Written expecting 'standard' and corrected on the run: the expectation was arbitrary, the classifier was right. What it locks either way is that the two conditions are AND, not OR — drop the federal test and this becomes flagship.",
    country: "Brazil", scopeType: "equipment", governmentLevel: "state", industries: ["power"],
    procedureType: "Leilão de Transmissão",
  },

  // --- Mexico + undisclosed value: keyword-only logic (2026-09-07) ---
  // Every one of these is a real title from the 2026-09-07 Compras MX
  // import that put 619 new Mexican tenders in the list, 597 of them
  // "standard". Compras MX obra pública publishes no amount, so the value
  // floor — the strongest filter here — never ran on any of them, and they
  // fell through on an industry tag alone. Per the user: the keyword rules
  // must decide these outright.
  {
    title: "REHABILITACIÓN DEL SISTEMA DE AGUA POTABLE BERMEJILLO",
    expectedTier: "excluded",
    note: "Real 2026-09-07 import title. Municipal water-main repair; now excluded by the water-network keywords added later the same day as well as by the undisclosed-value rule.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PRUEBA SINTÉTICA DE ENERGÍA ELÉCTRICA SIN OBJETO REAL",
    expectedTier: "excluded",
    note: "The Mexican half of the country-scoping pair below. Synthetic on purpose — see that fixture's note.",
    scopeType: "works",
    country: "Mexico",
  },
  // Both real, from the 212-row kept export of 2026-09-08. A village in
  // Municipio Carmen, Campeche is named Puerto Rico, and the bare "puerto"
  // (seaport) keyword matched the village — these two came out FLAGSHIP,
  // the top tier, for paving a locality's streets. Fixed by naming the
  // place in stripKnownFalsePositivePlaceNames(); kept here so a later
  // "simplification" of that list has to fail a test to remove it. The
  // third fixture is the control: the same job in a town with an ordinary
  // name was already excluded, which is what proves the town's name — and
  // nothing about the work — was doing the promoting.
  // Synthetic controls for PORT_WORKS_SOURCE, in the same spirit as the
  // "PRUEBA SINTÉTICA…" fixture above: the point is the port-vs-place-name
  // rule, and a synthetic pair states it more sharply than waiting for each
  // town to show up in a real export. The real titles that motivated the
  // rule are the two Puerto Rico paving rows directly below, plus the
  // PUERTO ALTAMIRA fixture earlier in this file.
  {
    title: "SUMINISTRO DE ALIMENTOS EN PUERTO ESCONDIDO",
    expectedTier: "excluded",
    note: "Synthetic. Catering, in a town called Puerto Escondido — the bare 'puerto' keyword used to make this FLAGSHIP. A town name is not a port project.",
    scopeType: "services",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "SUMINISTRO DE ALIMENTOS EN EL PUERTO DE VERACRUZ",
    expectedTier: "excluded",
    note: "Synthetic. 'El puerto de Veracruz' is also what people call the CITY, so a named port needs a works verb beside it — otherwise every contract in a port city is a port project.",
    scopeType: "services",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "AMPLIACION DEL PUERTO LAZARO CARDENAS",
    expectedTier: "flagship",
    note: "Synthetic. The positive half: a real port written bare as 'PUERTO <name>', which is why PORT_WORKS_SOURCE carries a list of actual ports rather than only 'puerto de'. Dropping that list would have overturned the PUERTO ALTAMIRA tier the user set on 2026-09-07.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "PAV CAM LA ANTORCHA - PUERTO RICO, LOCALIDAD PUERTO RICO, MUNICIPIO CARMEN",
    expectedTier: "excluded",
    note: "Real 2026-09-08 kept-export title. Rural road paving in the village of Puerto Rico, Campeche — not a seaport.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "PAV DIVERSAS CALLES EN LA LOCALIDAD DE PUERTO RICO, MUNICIPIO CARMEN (BLOQUE 1)",
    expectedTier: "excluded",
    note: "Real 2026-09-08 kept-export title, same village. Street paving, no value.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "PAV DIVERSAS CALLES EN LA LOCALIDAD DE SAN JUAN, MUNICIPIO CARMEN",
    expectedTier: "excluded",
    note: "Control for the two above — identical job, ordinary town name. Was already excluded before the fix; must stay excluded after it.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "PAVIMENTACIÓN CON CONCRETO HIDRÁULICO DEL CAMINO LOCAL",
    expectedTier: "excluded",
    note: "Real 2026-09-07 import title. One local road surfacing job, no value.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PERFORACIÓN DE POZO A 300 METROS DE PROFUNDIDAD",
    expectedTier: "excluded",
    note: "Real 2026-09-07 import title. A single village well, no value.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PREMIO IMSS A LA COMPETITIVIDAD 2025 EN LA ESCUELA DE ENFERMERIA",
    expectedTier: "excluded",
    note: "Real 2026-09-07 import title, and not a procurement at all — an award. Nothing in the keyword rules describes it, which under keyword-only logic is now enough.",
    scopeType: "services",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE PLANTA HIDROELÉCTRICA",
    expectedTier: "flagship",
    note: "The case the Mexico rule must NOT break: a genuine major project with NO disclosed value, kept by MAJOR_PROJECT_KEYWORDS alone. The flagship gate returns before the undisclosed-value gate, so keyword-only logic still promotes it — this is what stops the Mexico rule from being a blanket 'no value means gone'.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DEL SEGUNDO TRAMO DEL ACUEDUCTO",
    expectedTier: "standard",
    note: "Recorded because it was assumed wrong (2026-09-07): a production row with this title shows as 大型项目, so this title was taken to be a MAJOR_PROJECT_KEYWORDS match. It is not — 'acueducto' appears in no keyword list in this file, and this title alone classified as 'standard' even before the Mexico rule. Whatever makes that real row flagship is elsewhere in its full text or its value. Left here as an open question rather than a silent keyword addition: adding 'acueducto' would also promote every municipal 'rehabilitación de acueducto' repair job to flagship. Kept as 'standard' because 'construcción' does match FLAGSHIP_INDUSTRY_KEYWORDS, which the Mexico rule treats as a real (if non-promoting) signal.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PRUEBA SINTÉTICA DE ENERGÍA ELÉCTRICA SIN OBJETO REAL",
    expectedTier: "standard",
    note: "Deliberately SYNTHETIC, not a real tender. This control proves the undisclosed-value rule is scoped to Mexico and did not quietly become global: the same string is excluded as a Mexican tender (fixture above) and kept as a Colombian one. It has been rewritten twice because each real title used for it — a water main, then concrete poles — later turned up on the user's own exclude list, which would have made the control pass for the wrong reason. A string that names nothing real cannot be disputed as data.",
    scopeType: "works",
    country: "Colombia",
  },
  {
    title: "IA-N-182-2026 MTTO PLANTAS DE EMERGENCIA HOSPITALES",
    expectedTier: "excluded",
    note: "Real 2026-09-07 import title. MTTO is how Compras MX writes mantenimiento; MAINTENANCE_ONLY_KEYWORDS listed only the full word, so this reached the tiers below and was excluded (when it was) by the unrelated no-industry/no-value gate — meaning the same title WITH an industry tag survived as a maintenance job.",
    industries: ["energy"],
    scopeType: "services",
    estimatedValue: 4_000_000,
    currency: "USD",
    country: "Mexico",
  },
  {
    title: "ADQUISICIÓN DE SOFTWARE ESPECIALIZADO",
    expectedTier: "excluded",
    note: "Bare 'software' as the object of purchase. Every existing licensing pattern required the word licencia/licenciamiento/suscripción beside it, so this phrasing went through. A disclosed, above-floor value is set deliberately so this tests the keyword, not the value floor.",
    industries: ["ict"],
    scopeType: "equipment",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Mexico",
  },

  {
    title: "ADQUISICIÓN DE EXCAVADORA HIDRÁULICA PARA USARSE EN LA REFINERÍA MADERO Y ADQUISICIÓN DE CAMIÓN CON PLATAFORMA Y BRAZO ARTICULADO PARA USARSE EN LA REFINERÍA MADERO.",
    expectedTier: "standard",
    note: "Real title the user caught being wrongly excluded by the 2026-09-07 Mexico undisclosed-value rule. A PEMEX heavy-equipment purchase — the category this platform exists to surface. It DOES match FLAGSHIP_INDUSTRY_KEYWORDS' anchored purchase pattern; it reached the gate only because that match promotes to 'significant' only once a value is disclosed. The gate now skips anything that matched a positive keyword, however weakly.",
    scopeType: "equipment",
    buyer: "PEMEX",
    country: "Mexico",
  },
  {
    title: "ADQUISICIÓN DE EXCAVADORA HIDRÁULICA",
    expectedTier: "standard",
    note: "The machine named directly rather than as 'maquinaria pesada', which was the only heavy-machinery phrasing on the whitelist. No disclosed value, so this also pins that the Mexico rule keeps it.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "ARRENDAMIENTO DE EXCAVADORA HIDRÁULICA Y RETROEXCAVADORA",
    expectedTier: "excluded",
    note: "The other side of adding 'excavadora': renting machinery is not buying it. The whitelist pattern is anchored on a purchase verb, so a rental has no positive signal and the Mexico undisclosed-value rule takes it — the same treatment vehicle rental already got.",
    scopeType: "services",
    country: "Mexico",
  },

  // --- 2026-09-07: titles the user confirmed should never have been
  // excluded, one fixture per distinct mechanism that was missing them ---
  {
    title: "ADQUISICIÓN DE “CAMIÓN COSTERO MÍNIMO 41 PASAJEROS CON EQUIPO DE SEÑALIZACIÓN VIAL",
    expectedTier: "standard",
    note: "Missed on a typographic quote. The anchored gap allowed ASCII ' and \" but not the curly “ Compras MX pastes in, so the vehicle noun right after it never counted.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "ADQUISICION DE PATRULLAS PICK UPS, AUTOMOVILES Y MOTOCICLETAS.",
    expectedTier: "standard",
    note: "Missed because the gap only ever looks at the noun IMMEDIATELY after the verb: 'patrullas' was not on the vehicle list, and the 'pick ups' further along was never reachable. patrulla/automóvil/motocicleta now join it.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "ADQUISICION DE EQUIPO MEDIO Y DE LABORATORIO PARA LAS UNIDADES MÉDICAS",
    expectedTier: "standard",
    note: "'equipo medio' is a real recurring typo for 'equipo médico'. Listed explicitly rather than loosening the stem to 'medi…', which would also catch 'medicamento' — a consumable this platform deliberately excludes.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "MODERNIZACION DEL KM 0+000 AL KM 3+500 CON UNA LONGITUD DE 3.5 KM",
    expectedTier: "standard",
    note: "Highway work whose title contains no word for road at all — only chainage. Anchored on modernización/ampliación directly before a KM marker so a 'modernización' of anything else can't match.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PAV CAM MANUEL CRESCEN REJON LOS ALACRANES, LOC PIONEROS DEL RÍO XNOHÁ, CALAKMUL",
    expectedTier: "excluded",
    note: "Pavimentación de camino in the abbreviated form Compras MX uses. Was \"standard\" until 2026-09-08, kept by a dedicated /pav\\s+cam/ whitelist entry. That entry is gone: the fixture two above it — \"PAVIMENTACIÓN CON CONCRETO HIDRÁULICO DEL CAMINO LOCAL\", the same work spelled out, from the user's review of a real export — is excluded, and one job cannot have two tiers depending on whether the clerk abbreviated it. A camino is not a carretera, which stays whitelisted.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "ADQUISICIÓN DE UN SISTEMA DE RESISTIVIDAD",
    expectedTier: "standard",
    note: "Two separate misses in one title: the gap rejected the article 'un', and no pattern covered geophysical survey equipment. Both fixed.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "ADQUISICIÓN DE COMBUSTIBLES Y LUBRICANTES PARA VEHÍCULOS Y EQUIPOS TERRESTRES",
    expectedTier: "excluded",
    note: "The control for widening that gap. This is the 2026-09-04 false positive the gap was tightened for — a FUEL purchase matching on 'vehículos' as a trailing modifier. Allowing a leading article must not reopen it: 'combustibles' is not an article, so the noun still has to be the immediate object of the verb.",
    scopeType: "equipment",
    country: "Mexico",
  },

  // --- 2026-09-07: Colombian titles the user confirmed should have been
  // excluded and were not ---
  {
    title: "REALIZAR LA RENOVACIÓN DEL LICENCIAMIENTO DE LA PLATAFORMA DE SEGURIDAD PERIMETRAL EXISTENTE Y ADQUIRIR LA SOLUCIÓN LAN; WIFI Y FIREWALL COMPATIBLE CON LA INFRAESTRUCTURA TECNOLÓGICA ACTUAL DE LA SECRETARÍA",
    expectedTier: "excluded",
    note: "Came out FLAGSHIP, the worst possible answer for a licence renewal. The licensing patterns live in EXCLUDE_KEYWORDS, which hasIncludeOverride bypasses — and firewall/perimeter security ARE override keywords, so the override waved the exclusion away and then, with no disclosed value, promoted it to the top tier. Renewal patterns now sit in RENEWAL_ONLY_KEYWORDS, checked before the override and not bypassable by it, the same treatment maintenance already gets.",
    scopeType: "services",
    country: "Colombia",
  },
  {
    title: "SUMINISTRO E INSTALACIÓN DE UN SISTEMA DE VIDEOVIGILANCIA Y CONTROL DE ACCESO PARA EL DISTRITO",
    expectedTier: "standard",
    note: "The control for that change: an override-flagged security project with no renewal wording in it must still be KEPT, not dropped — that is what this fixture guards, and it is why the tier matters less than the fact that it survives. It expected 'significant' until 2026-09-25, when the user made a disclosed amount mandatory for 中型 (必须是有金额才定中级，不然都定常规，太多小的CCTV项目了). EQUIPMENT_SCALE_CAPPED_KEYWORDS still matches videovigilancia and still blocks the flagship path; what it no longer does is promote. With no amount published this is 常规.",
    scopeType: "equipment_services",
    country: "Colombia",
  },
  {
    title: "PRESTACIÓN INTEGRAL DE SERVICIOS DE SALUD EN ONCOLOGÍA",
    expectedTier: "excluded",
    note: "Health SERVICE delivery, not the medical EQUIPMENT this platform targets. The equipment whitelist correctly did not match it, but nothing dropped it either, so its healthcare industry tag alone carried it to standard.",
    scopeType: "services",
    country: "Colombia",
  },
  {
    title: "CONTRATAR LA CONSTRUCCION Y SOCIALIZACION DEL ANÁLISIS DE SITUACIÓN DE SALUD 2026; APLICANDO METODOLOGIAS CUALITATIVAS DE PARTICIPACIÓN SOCIAL Y COMUNITARIA EN EL MUNICIPIO DE ESPINAL - TOLIMA",
    expectedTier: "excluded",
    note: "'Construcción' of a DOCUMENT — a public-health study written with qualitative methodologies — matching the bare 'construcción' in FLAGSHIP_INDUSTRY_KEYWORDS. Excluded on the abstract noun that follows it, which runs before that whitelist is computed.",
    scopeType: "services",
    country: "Colombia",
  },

  // --- 2026-09-07: settlement-scale siting, and "Puerto" as a place name ---
  {
    title: "“CONSTRUCCIÓN DEL SISTEMA DE RED DE ALCANTARILLADO EN LA COMUNIDAD DE EL CARMEN",
    expectedTier: "excluded",
    note: "Real title from the kept export. The shape the user pointed at — 'CONSTRUCCIÓN xxxx en la COMUNIDAD'. A sewer line in one village and a highway between two cities are the same word to the bare 'construcción' whitelist; the administrative unit the source itself names is what separates them.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE LA PRIMERA ETAPA DE LA PTAR DE LA LOCALIDAD DE LOS PLANES",
    expectedTier: "excluded",
    note: "Same rule via 'localidad'. Note this is a PTAR, like a title the user wants kept — the difference is only that this one names the village it serves.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "MODERNIZACIÓN DE LA CARRETERA: VILLAHERMOSA - FRANCISCO ESCÁRCEGA, TRAMO: KM 220+000",
    expectedTier: "standard",
    note: "The control: a real inter-city highway from the same export, no settlement marker, must survive the settlement rule.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE PRESA EN LA COMUNIDAD DE SAN JUAN",
    expectedTier: "flagship",
    note: "A dam is a dam wherever it is. The settlement rule is checked only after every promotion has returned, so a MAJOR_PROJECT match is never reached by it.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PAVIMENTACION CON CONCRETO HIDRAULICO EN AVENIDA FELIPE CARRILLO PUERTO",
    expectedTier: "excluded",
    note: "Kept by MAJOR_PROJECT_KEYWORDS' bare 'puerto' — Felipe Carrillo Puerto is an avenue, named after a person. One of nine such rows in a real export; the place-name stripper in industry.ts now removes it before any pattern sees the text.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "PRESERVACION INTEGRAL DEL ACCESO A PLAYA PUERTO MARQUES 1",
    expectedTier: "excluded",
    note: "Same false positive via a beach in Acapulco.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "AMPLIACIÓN DEL PUERTO DE VERACRUZ, NUEVA TERMINAL DE CONTENEDORES",
    expectedTier: "flagship",
    note: "The control for stripping those names: a real port must still match. Only the three confirmed place names are removed, not the word.",
    scopeType: "works",
    country: "Mexico",
  },

  // --- 2026-09-07: titles that name no procurement, kept on value alone ---
  {
    title: "IRON MOUNTAIN COLOMBIA S.A.S.",
    expectedTier: "excluded",
    note: "A company name and nothing else, held in by a disclosed value. A value says how much, never on what, so it cannot be the only thing keeping a row that says nothing.",
    scopeType: "services",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "SUMINISTRO DE TRANSFORMADORES PARA SUBESTACIÓN ELÉCTRICA S.A.S.",
    expectedTier: "standard",
    note: "The control for that pattern: a real description that merely ENDS in a company name must survive. Any procurement verb in the title means it says what is being bought. Tier moved significant -> standard on 2026-09-18 when the bands were rewritten: $3M is inside the new standard band ($1M-$5M). What this fixture is for — the row is not excluded as a bare company name — is untouched.",
    scopeType: "equipment",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "PLANTA POTABILIZADORA Y CORTINA DE LA PRESA",
    expectedTier: "flagship",
    note: "2026-10-06: a caps title that merely ENDS in the letters SA (PRESA, GLUCOSA, CIIASA) was read as 'COMPANY S.A.' and excluded as naming no procurement — real Compras MX rows 'TIRA REACTIVA GLUCOSA' and '… DE LAS AULAS DEL CIIASA' were (user: 避免误排除). The suffix must now be a word of its own. Title made up to carry a value; the shape is the real one.",
    scopeType: "works",
    estimatedValue: 30_000_000,
    currency: "USD",
    country: "Mexico",
  },
  {
    title: "COMERCIALIZADORA DEL NORTE SA",
    expectedTier: "excluded",
    note: "The control: a real company name with a bare SA suffix is still a company name.",
    scopeType: "services",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "CONTRATO DE OBRA",
    expectedTier: "excluded",
    note: "A generic noun standing alone. 'OBRA' and 'SERVICIOS' appeared the same way in the same export.",
    scopeType: "works",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "OBRA DE CONSTRUCCIÓN DEL PUENTE VEHICULAR SOBRE EL RÍO MAGDALENA",
    expectedTier: "significant",
    note: "The control for that one: 'obra' as the first word of a real description is not a bare title. The pattern is anchored to the whole string. 2026-09-12 — 中型 now, not 大型: bridges are capped at significant unless a disclosed value clears FLAGSHIP_VALUE_USD (user: 把桥的等级最多改成中级，除非金额很大的项目). Peru's SEACE feed is mostly single-span village crossings, and the word alone was promoting all of them.",
    scopeType: "works",
    country: "Colombia",
  },
  {
    title: "EP 0058-2026",
    expectedTier: "excluded",
    note: "A bare reference code, same export.",
    scopeType: "works",
    estimatedValue: 8_000_000,
    currency: "USD",
    country: "Colombia",
  },

  // --- 2026-09-07: government level, and major-project keywords that name
  // the site rather than the job ---
  {
    title: "CONSTRUCCION DE TANQUE",
    expectedTier: "excluded",
    note: "Real title from a kept export. Municipal tier, no disclosed value, and nothing holding it in but the broadest works word there is. Wording could not separate this from a federal highway — both are just 'construcción' — but who is buying can, and the source states it.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "CONSTRUCCION DE TANQUE",
    expectedTier: "standard",
    note: "The same title at federal level, to pin that the rule keys on the government tier and not on the words.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "federal",
  },
  {
    title: "ADQUISICIÓN DE VEHÍCULOS TIPO SEDÁN PARA LOS PROGRAMAS SSYRA Y SNSP",
    expectedTier: "standard",
    note: "A municipality buying vehicles is untouched: the rule fires only when the ONLY whitelist match is the bare works word, and an anchored purchase pattern matched here instead.",
    scopeType: "equipment",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "CONSTRUCCIÓN DE PRESA MUNICIPAL",
    expectedTier: "flagship",
    note: "A dam is a dam whoever buys it. Every promotion returns above the municipal gate.",
    scopeType: "works",
    country: "Mexico",
    governmentLevel: "municipal",
  },
  {
    title: "REPARACIÓN DE JUNTAS DE CALZADA EN PSV DEL PUERTO ALTAMIRA",
    expectedTier: "significant",
    note: "Per the user (2026-09-07): 改中型项目. Resurfacing joints at a port is real infrastructure work at real scale, but it is not a port project, and MAJOR_PROJECT_KEYWORDS' 'puerto' had it at the top tier.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "TRABAJOS DE URBANIZACIÓN BAJO PUENTE COMPRENDIDO ENTRE EL FRENTE 1, 13, 17, 19",
    expectedTier: "standard",
    note: "Per the user (2026-09-07): 改常规项目. The bridge is the address, not the work.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "RECONSTRUCCIÓN DEL PUENTE “XUCHIPANTLA”",
    expectedTier: "significant",
    note: "The control for both demotions: rebuilding a bridge outright stays flagship. 'reparación' demotes, 'reconstrucción' deliberately does not, and several real titles of this shape are in the same export. 2026-09-12 — 中型 now, not 大型: bridges are capped at significant unless a disclosed value clears FLAGSHIP_VALUE_USD (user: 把桥的等级最多改成中级，除非金额很大的项目). Peru's SEACE feed is mostly single-span village crossings, and the word alone was promoting all of them. Supersedes the earlier 'reconstrucción stays flagship' carve-out — the cap is by class now, and a big rebuild still reaches 大型 on its own value.",
    scopeType: "works",
    country: "Mexico",
  },

  // --- 2026-09-07: Colombian rows kept by a large value alone ---
  // All real titles from one export's "value ≥ $1M" bucket. The bucket was
  // mixed, so these are the shapes that were confirmed removable — a
  // refinery tower, boiler tubing and energy meters were in the same
  // bucket and are deliberately untouched.
  {
    title: "SERVICIO DE SOPORTE PARA EL PROCESO DE ABASTECIMIENTO",
    expectedTier: "excluded",
    note: "Back-office support for a procurement PROCESS, not a procurement.",
    scopeType: "services",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "SERVICIO DE ALOJAMIENTO Y ALIMENTACIÓN PARA EL PERSONAL DE LA DIRECCIÓN DE ANTINARCÓTICOS",
    expectedTier: "excluded",
    note: "Housing and feeding staff.",
    scopeType: "services",
    estimatedValue: 4_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "FORTALECIMIENTO DEL CONTROL TERRITORIAL",
    expectedTier: "excluded",
    note: "A programme name with no procurement object. Anchored on the two abstract objects seen, so 'FORTALECIMIENTO A LOS SERVICIOS DE HEMODINAMIA' — real hospital equipment, in the same export — is untouched.",
    scopeType: "services",
    estimatedValue: 2_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "FORTALECIMIENTO A LOS SERVICIOS DE HEMODINAMIA DEL HOSPITAL GENERAL DE CHETUMAL",
    expectedTier: "excluded",
    note: "REVERSED 2026-09-07, later the same day. This was written as the control showing 'fortalecimiento' with a real object survives — and the user then marked this exact title, and every other hemodinamia/hemodiálisis row, as one to exclude: they are SERVICE contracts, and this platform targets medical equipment. Those two words came off the medical whitelist and went into the exclusions.",
    scopeType: "equipment",
    country: "Mexico",
    governmentLevel: "federal",
  },
  {
    title: "LP-013-2026 (Fase de Selección (Presentación de ofertas))",
    expectedTier: "excluded",
    note: "SECOP II appends the procurement's current phase to the title. It says nothing about what is bought, and it was enough to stop a bare reference code from looking bare.",
    scopeType: "works",
    estimatedValue: 6_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "AHLPOB05-026 (Fase de Selección (Presentación de ofertas))",
    expectedTier: "excluded",
    note: "Same, with a code the earlier letter-count-based pattern could not match. Codes are now judged by shape: one token, no spaces, containing a digit — a real description always has spaces.",
    scopeType: "works",
    estimatedValue: 6_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "UNIÓN TEMPORAL SUMINISTROS ENTORNOS DIGITALES 2026",
    expectedTier: "excluded",
    note: "A consortium's own name — a bidder, not a purchase.",
    scopeType: "equipment",
    estimatedValue: 2_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "ACTA DE TRANSFERENCIA A TÍTULO GRATUITO DE LOS BIENES ADQUIRIDOS EN VIRTUD DEL CONTRATO DE COMPRAVENTA",
    expectedTier: "excluded",
    note: "A record of a transaction already made.",
    scopeType: "services",
    estimatedValue: 2_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "COMPRA DE TORRE PARA EL PROYECTO MEJORAS UNIDAD HIDROTRATAMIENTO U-107 DE LA REFINERIA DE CARTAGENA",
    expectedTier: "excluded",
    note: "REVERSED 2026-09-07, later the same day. Kept earlier as the argument against removing the large-value bucket wholesale — a refinery tower read as exactly what this platform exists to surface. The user's own review of the 400 rows put it on the exclude list, so their reading of it governs. Recorded rather than quietly flipped, because the earlier reasoning was explicit.",
    scopeType: "equipment",
    estimatedValue: 4_000_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "COMPRAVENTA DE LAS TUBERÍAS DEL HOGAR DE LA CALDERA DE LA UNIDAD 1 DE TERMOPAIPA; INCLUIDA LA INSTALACIÓN",
    expectedTier: "excluded",
    note: "REVERSED the same way and on the same day, for the same reason.",
    scopeType: "equipment",
    estimatedValue: 3_000_000,
    currency: "USD",
    country: "Colombia",
  },

  // --- 2026-09-07: the user's review of a 400-row kept export. One fixture
  // per rule, not per title — the full corpus was 91 titles. ---
  {
    title: "CONSTRUCCIÓN DE 968.91 M DE DRENAJE SANITARIO POLIETILENO CORRUGADO DE 25 CM.",
    expectedTier: "excluded",
    note: "Municipal sewer pipework. The plants stay — 'CONSTRUCCIÓN DE PLANTA DE TRATAMIENTO DE AGUAS RESIDUALES' is on the keep list — but the pipes, manholes, tanks and collectors around them do not.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE COLECTORES PARA PLANTA DE TRATAMIENTO, SAN MARTÍN HIDALGO, JAL.",
    expectedTier: "excluded",
    note: "Names a treatment plant but buys collectors. Exclusion runs before the works whitelist, so naming the plant cannot rescue the pipework.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE LA PRIMERA ETAPA DE LOS COLECTORES DE PRESA GUADALUPE",
    expectedTier: "standard",
    note: "The control for that: collectors OF A DAM are dam infrastructure, and the user asked for this one at 常规 rather than excluded. The collector pattern is anchored on what the collector is or feeds — sanitario/pluvial/para — never on the bare word.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE TECHUMBRE Y OBRAS COMPLEMENTARIAS EN LA ESCUELA PREPARATORIA NUM 5",
    expectedTier: "excluded",
    note: "A school roof. Small community and school buildings — techumbre, módulo sanitario, aulas, cancha, salón de usos múltiples — all excluded.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "RECONSTRUCCIÓN DEL TEMPLO DE SAN CRISTÓBAL LACHIRIOAG, OAXACA.",
    expectedTier: "excluded",
    note: "Per the user: 全部TEMPLO 和IGLESIA和PARROQUIA 宗教相关都不要. Templo, iglesia, parroquia, capilla, convento, basílica, santuario.",
    scopeType: "works",
    country: "Mexico",
  },
  // A parroquia is also Ecuador's civil division below the cantón; a call
  // that names it as its location is not religious (user, 2026-10-15: 为什么？
  // about this road, excluded as a church until then).
  {
    title: "ASFALTADO DE LA VÍA DAYUMA PINDO, ETAPA II (ABSCISA 4+000 HASTA 11+240 DE LA VÍA, LONGITUD DE 7.240 METROS), PARROQUIA DAYUMA, CANTÓN FRANCISCO DE ORELLANA, PROVINCIA DE ORELLANA.",
    expectedTier: "standard",
    note: "Real SOCE call LICO-MIT-ORE-2026-003, US$6.77M road paving. 'PARROQUIA DAYUMA' is the rural parish it runs through. Transport works under US$10M are 常规 (2026-10-10 bands).",
    industries: ["transportation", "construction"],
    scopeType: "works",
    estimatedValue: 6_770_811.11,
    currency: "USD",
    buyer: "DIRECCION DISTRITAL 22D02C04-PUERTO FRANCISCO DE ORELLANA COCA-ORELLANA-MIT",
    country: "Ecuador",
    procedureType: "Licitación",
  },
  {
    title: "RESTAURACIÓN DE LA PARROQUIA SAN JOSÉ",
    expectedTier: "excluded",
    note: "The parish church itself is the work: still religious, still excluded (全部TEMPLO 和IGLESIA和PARROQUIA 宗教相关都不要).",
    scopeType: "works",
    country: "Ecuador",
  },
  {
    title: "CONSTRUCCIÓN DE LA CASA PARROQUIAL Y SALÓN COMUNAL",
    expectedTier: "excluded",
    note: "casa parroquial — a parish house. Religious, excluded.",
    scopeType: "works",
    country: "Ecuador",
  },
  {
    title: "SERVICIOS MEDICOS DE ESPECIALIZACION (HEMODIALISIS)",
    expectedTier: "excluded",
    note: "Health service delivery. hemodinamia and hemodiálisis came OFF the medical whitelist the same day — every real title carrying them was a service contract, and this platform targets medical equipment.",
    scopeType: "services",
    country: "Mexico",
  },
  {
    title: "ADQUISICIÓN DE GRUPO DE SUMINISTRO 379 (CONSUMIBLES PARA BOMBA DE INFUSIÓN)",
    expectedTier: "excluded",
    note: "Consumables for a pump, not the pump. 'bomba de infusión' stays on the whitelist; 'consumibles para' excludes ahead of it.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "SERVICIO MENSUAL DE ARRENDAMIENTO DE 170 CÁMARAS DE VIDEOVIGILANCIA CON MONITOREO",
    expectedTier: "excluded",
    note: "Renting is not buying, and videovigilancia is an override keyword that was rescuing rentals. Rental joined the non-bypassable class for exactly that reason.",
    scopeType: "services",
    country: "Mexico",
  },
  {
    title: "ADQUISICION DE MOTOCICLETAS Y ACCESORIOS",
    expectedTier: "excluded",
    note: "motocicleta was added to the vehicle whitelist earlier the same day and removed hours later when the user marked this title. The police-fleet title that motivated the addition matches on 'patrullas', the noun immediately after the verb, so it is unaffected.",
    scopeType: "equipment",
    country: "Colombia",
  },
  {
    title: "ADQUISICION DE PATRULLAS PICK UPS, AUTOMOVILES Y MOTOCICLETAS.",
    expectedTier: "standard",
    note: "The control for that removal.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "ESTUDIO DE ORDENAM P/LA AMPLIACIÓN Y MODERNIZAC DEL PUERTO DE PROGRESO, YUCATÁN",
    expectedTier: "excluded",
    note: "Was standard (2026-09-07: 从大型项目改常规项目 — the port is the SUBJECT of a study, not the work). Superseded 2026-09-11: asked directly whether port planning studies should go too, the user answered 要排除, so any title leading with the study is now excluded whatever it studies. Kept rather than deleted — it is the case that forced the question, and it pins the wider rule.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "ADQUISICIÓN DE EQUIPOS DE SEGURIDAD PARA REVISIÓN DE EQUIPAJE EN EL AEROPUERTO INTERNACIONAL",
    expectedTier: "standard",
    note: "Per the user: 建机场才是大型. Equipment bought for the facility is not the facility.",
    scopeType: "equipment",
    country: "Mexico",
  },
  {
    title: "SISTEMA DE ALARMA, DETECCIÓN Y SUPRESIÓN DE INCENDIO DE LA GCRNE",
    expectedTier: "standard",
    note: "An override keyword that protects from exclusion must not also force the top tier on an undisclosed value. Fire alarm, firewall and cybersecurity are single systems or services; videovigilancia and fibra óptica keep forcing flagship. Demoting these first turned them into deletions — the late gates had to learn that an override is a positive signal too.",
    scopeType: "equipment",
    country: "Mexico",
  },

  // --- Flagship: real MAJOR_PROJECT_KEYWORDS matches ---
  {
    title: "CONSTRUCCIÓN DE PRESA Y RED DE RIEGO",
    expectedTier: "significant",
    note: "Dam construction — MAJOR_PROJECT_KEYWORDS 建水库/水坝. 2026-10-10: no amount disclosed, so 中型 at most for transport/works/water (user: B. 没金额最多算中型).",
    industries: ["construction"],
    scopeType: "works",
  },
  {
    title: "CONSTRUCCIÓN DE PUENTE VEHICULAR SOBRE EL RÍO",
    expectedTier: "significant",
    note: "Bridge construction — MAJOR_PROJECT_KEYWORDS 建桥. 2026-09-12 — 中型 now, not 大型: bridges are capped at significant unless a disclosed value clears FLAGSHIP_VALUE_USD (user: 把桥的等级最多改成中级，除非金额很大的项目). Peru's SEACE feed is mostly single-span village crossings, and the word alone was promoting all of them.",
    industries: ["construction"],
    scopeType: "works",
  },
  {
    title: "AMPLIACIÓN DE AEROPUERTO INTERNACIONAL",
    expectedTier: "significant",
    note: "Airport expansion — MAJOR_PROJECT_KEYWORDS 建机场. 2026-10-10: no amount disclosed, so 中型 at most for transport/works/water (user: B. 没金额最多算中型).",
    industries: ["construction"],
    scopeType: "works",
  },
  {
    title: "DRAGADO DE DESAZOLVE DE LOS PUERTOS DE CHUBURNA Y CHABIHAU",
    expectedTier: "standard",
    note: "Real title (2026-09-02 export) — port dredging. Used PLURAL 'puertos', which the singular-only pattern missed until the pluralization fix; that half still holds, the tier does not. Demoted 2026-09-07 per the user: dredging silt out of a working port is upkeep, not a port project. The keep-listed \"DRAGADO DE CONSTRUCCIÓN Y CONFORMACIÓN DE LA PLATAFORMA NORTE\" is dredging TO BUILD and does not say desazolve.",
    industries: ["general"],
    scopeType: "works",
  },
  {
    title: "Macro RAN 4G LTE para sitios rurales",
    expectedTier: "flagship",
    note: "Real ICT/telecom equipment batch — INCLUDE_OVERRIDE_KEYWORDS (RAN).",
    industries: ["ict_telecom"],
    scopeType: "equipment",
  },
  {
    title: "OBRA CIVIL",
    expectedTier: "standard",
    note: "Synthetic — value alone decides when the title says nothing. 2026-09-12 — the value bands moved (大型 now $6M, was $5M), so this $5,000,000 row landed one tier lower. 2026-10-10 — transport/civil works have their own bands (中型 from $10M, 大型 from $30M; user: 太多大型项目了), so a construction-only $5M row is 常规.",
    industries: ["construction"],
    scopeType: "works",
    estimatedValue: 5_000_000,
    currency: "USD",
  },
  // Transport / civil works bands (user, 2026-10-10: 有金额时只看金额：关键词不再
  // 把小金额项目拉进大型 … 大型提到 2000 万–3000 万美元、中型提到 1000 万美元左右 /
  // 其他行业不用动). See TRANSPORT_WORKS_FLAGSHIP_VALUE_USD in lib/relevance.ts.
  {
    title: "CONSTRUCCIÓN DE PUENTE VEHICULAR SOBRE EL RÍO GRANDE",
    expectedTier: "standard",
    note: "Synthetic, 2026-10-10. A bridge keyword with a disclosed US$3M: the amount decides, and US$3M is under the $10M 中型 floor for transport/works. Used to be 中型 (bridge cap) — and other major-project words (carretera, aeropuerto) used to make the same amount 大型.",
    industries: ["transportation", "construction"],
    scopeType: "works",
    estimatedValue: 3_000_000,
    currency: "USD",
  },
  {
    title: "AMPLIACIÓN DE AEROPUERTO REGIONAL",
    expectedTier: "standard",
    note: "Synthetic, 2026-10-10. An airport keyword used to make any amount 大型; with US$6M disclosed it is now 常规 (transport/works 中型 starts at $10M).",
    industries: ["transportation", "construction"],
    scopeType: "works",
    estimatedValue: 6_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE LA CARRETERA TRAMO NORTE",
    expectedTier: "significant",
    note: "Synthetic, 2026-10-10. US$15M highway: between the transport/works 中型 ($10M) and 大型 ($30M) floors. Was 大型 on the keyword and on the old $10M floor.",
    industries: ["transportation", "construction"],
    scopeType: "works",
    estimatedValue: 15_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE LA AUTOPISTA DEL SUR",
    expectedTier: "flagship",
    note: "Synthetic, 2026-10-10. US$45M highway clears the transport/works 大型 floor of $30M.",
    industries: ["transportation", "construction"],
    scopeType: "works",
    estimatedValue: 45_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE PLANTA DE TRATAMIENTO DE AGUAS RESIDUALES",
    expectedTier: "significant",
    note: "Synthetic, 2026-10-10 (水务也一起调整=土建). Water works use the transport/works bands: US$12M is 中型, not 大型 as under the platform-wide $10M floor.",
    industries: ["water", "construction"],
    scopeType: "works",
    estimatedValue: 12_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE ACUEDUCTO REGIONAL",
    expectedTier: "standard",
    note: "Synthetic, 2026-10-10. Water-only row at US$7M: under the transport/works/water 中型 floor of $10M, so 常规 (was 中型).",
    industries: ["water"],
    scopeType: "works",
    estimatedValue: 7_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE SUBESTACIÓN ELÉCTRICA DE 230 KV",
    expectedTier: "flagship",
    note: "Synthetic control, 2026-10-10 (其他行业不用动): a works job that also carries the power tag keeps the platform-wide bands, so US$12M is still 大型 here.",
    industries: ["power", "construction"],
    scopeType: "works",
    estimatedValue: 12_000_000,
    currency: "USD",
  },
  {
    title: "Central de Generación Co-Localizada Los Cabos",
    expectedTier: "flagship",
    note: "Real proyectosmexico.gob.mx row (2026-09-02, project 1117, buyer Comisión Federal de Electricidad) — isNationalPriorityProject alone must force flagship even with no estimatedValue in this fixture (the real row had one; this checks the flag works standalone).",
    industries: ["energy", "power"],
    scopeType: "works",
    buyer: "Comisión Federal de Electricidad",
    isNationalPriorityProject: true,
  },

  // --- Significant: real examples the user confirmed as "keep" (2026-09-02) ---
  {
    title: "CONSTRUCCIÓN DE EDIFICIO H PARA LA FACULTAD DE ENFERMERÍA Y OBSTETRICIA 2A ETAPA",
    expectedTier: "standard",
    note: "User-confirmed keep list — building construction (FLAGSHIP_INDUSTRY_KEYWORDS construcción).",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO MÉDICO Y DE LABORATORIO",
    expectedTier: "standard",
    note: "User-confirmed keep list — medical/lab equipment.",
  },
  {
    title: "ADQUISICIÓN DE EQUIPOS DE RAYOS X PARA DIVERSAS UNIDADES MEDICAS",
    expectedTier: "standard",
    note: "User-confirmed keep list — imaging equipment (rayos x).",
  },
  {
    title: "EQUIPO MÉDICO DE IMAGENOLOGÍA 2026, MASTÓGRAFOS Y RESONANCIA",
    expectedTier: "standard",
    note: "User-confirmed keep list — imaging equipment (imagenología/resonancia).",
  },
  {
    title: "ADQUISICIÓN DE 39 PARTIDAS DE EQUIPO ASOCIADO A OBRA - EQUIPAMIENTO MÉDICO INST",
    expectedTier: "standard",
    note: "User-confirmed keep list — bulk medical equipment tied to a works project.",
  },
  {
    title: "CONSTRUCCIÓN DE PLANTA DE TRATAMIENTO DE  AGUAS RESIDUALES",
    expectedTier: "standard",
    note: "User-confirmed keep list — wastewater treatment plant construction.",
  },
  {
    title: "ADQUISICION DE 204 PARTIDAS DE EQUIPO ASOCIADO A OBRA - EQUIPAMIENTO MÉDICO P&P",
    expectedTier: "standard",
    note: "User-confirmed keep list — bulk medical equipment tied to a works project.",
  },
  {
    title: "CONSTRUCCIÓN DE EDIFICIO ADMINISTRATIVO EN LA ESCUELA PREPARATORIA NO. UNO 3A E",
    expectedTier: "standard",
    note: "User-confirmed keep list — building construction, deliberately kept despite being its 3rd phase (per the earlier decision NOT to encode phase-count as an exclude signal).",
  },
  {
    title: "CONSTRUCCIÓN DE LA PLANTA DE TRATAMIENTO DE AGUAS RESIDUALES, STA. ANA DEL VALLE",
    expectedTier: "standard",
    note: "User-confirmed keep list — wastewater treatment plant construction.",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO DE LABORATORIO PARA CENTROS DE ACOPIO EN SINALOA",
    expectedTier: "standard",
    note: "User-confirmed keep list — lab equipment.",
  },
  {
    title: "REHABILITACIÓN DE LA CARRETERA",
    expectedTier: "standard",
    note: "User-confirmed keep list — highway rehab (bare 'carretera' match; not 'construcción de la carretera' so stays significant, not flagship).",
  },
  {
    title: "CONSTRUCCIÓN Y DISEÑO DE 68.00 KM DEL TRAMO I FERROVIARIO DEL TREN DE PASAJEROS",
    expectedTier: "standard",
    note: "User-confirmed keep list — passenger railway construction. Matches via bare 'construcción', not the MAJOR_PROJECT_KEYWORDS railway pattern (ferrocarril/tren de carga|eléctrico|interurbano) — 'ferroviario' and 'tren de pasajeros' don't match that pattern's exact wording.",
  },
  {
    title: "CONSTRUCCIÓN Y DISEÑO DE 82.00 KM DEL TRAMO II FERROVIARIO DEL TREN DE PASAJERO",
    expectedTier: "standard",
    note: "User-confirmed keep list — passenger railway construction, same pattern gap as above.",
  },
  {
    title: "Mantenimiento, rehabilitación y/o construcción de ductos y líneas de descarga en los Activos de la Subdirección de Extracción Región Terrestre Norte",
    expectedTier: "excluded",
    note: "Was in the user's first (18-title) whitelist, then deliberately dropped from the narrower 13-title version without comment — confirmed intentional (2026-09-02) when asked directly. \\bductos?\\b exclude pattern.",
    buyer: "Pemex Exploración y Producción",
  },
  {
    title: "Ingeniería, Procura y Construcción de ductos marinos en el Golfo de México, Paquete 2",
    expectedTier: "excluded",
    note: "Same PEMEX-drop group as above, confirmed intentional. \\bductos?\\b exclude pattern.",
    buyer: "Pemex Exploración y Producción",
  },
  {
    title: "Construcción, rehabilitación y/o sustitución de líneas de descarga y de inyección de agua congénita con tubería no metálica para los activos de la Subdirección de Extracción Región Terrestre Norte",
    expectedTier: "excluded",
    note: "Same PEMEX-drop group, confirmed intentional. Doesn't say 'ducto' literally — caught by the separate 'líneas de descarga' exclude pattern added alongside it.",
    buyer: "Pemex Exploración y Producción",
  },
  {
    title: "Mantenimiento, rehabilitación e infraestructuras complementarias en instalaciones de las Regiones Marinas. (Paquete 2)",
    expectedTier: "excluded",
    note: "Same PEMEX-drop group, confirmed intentional. Doesn't say 'ducto' either — caught by the separate 'infraestructuras complementarias' exclude pattern.",
    buyer: "Pemex Exploración y Producción",
  },
  {
    title: "Construcción de ductos terrestres para recolección y transporte de hidrocarburos en Instalaciones de Exploración y Extracción de Petróleos Mexicanos",
    expectedTier: "excluded",
    note: "Same PEMEX-drop group as above, confirmed intentional. \\bductos?\\b exclude pattern.",
    buyer: "Pemex Exploración y Producción",
  },
  {
    title: "ADQUISICIÓN DE TRANSFORMADORES DE POTENCIA",
    expectedTier: "standard",
    note: "Was excluded since the Seventh pass removed the old bare 'energía|eléctrico|power' signal, with nothing replacing it for power equipment specifically. Restored to significant (2026-09-04) per the user's explicit request to whitelist power-grid key equipment (变压器/发电机/继电保护器/UPS) — via the same anchored purchase-verb pattern as vehicles, not the old broad bare-word match.",
    industries: ["power"],
  },
  {
    title: "ADQUISICIÓN DE EQUIPO DE LABORATORIO",
    expectedTier: "standard",
    note: "Earlier-approved real batch — lab equipment.",
    industries: ["healthcare"],
  },

  // --- "standard" tier reactivated (2026-09-05, per the user's explicit
  // request — see relevance.ts's final-return comment): these fixtures
  // were briefly "excluded" under the 2026-09-02 elimination and are back
  // to "standard" now that classifyRelevance() produces that tier again. ---
  {
    title: "Servicio de calibración a equipos patrones para instrumentos de control y medición de las instalaciones de Petróleos Mexicanos",
    expectedTier: "standard",
    note: "Real PEMEX title with genuine hydrocarbon-facility content in the TITLE itself, not just buyer name (deliberately NOT caught by the buyer-tag-contamination fix since this is real content) — no value disclosed, but a real industry tag, so it lands 'standard' rather than 'excluded'.",
    scopeType: "services",
    buyer: "Pemex Exploración y Producción",
  },

  // --- Vehicle-fleet purchases restored to the whitelist (2026-09-04, per
  // the user's explicit request) — a genuine ACQUISITION of vehicles now
  // promotes to "significant" via FLAGSHIP_INDUSTRY_KEYWORDS's new
  // vehicle-purchase pattern, while routine vehicle services (maintenance,
  // fuel) stay excluded exactly as before — see relevance.ts's comment on
  // that pattern for why the two can't collide. ---
  {
    title: "ADQUISICIÓN DE VEHÍCULOS PARA EL CONVENIO CONASAMA 2026",
    expectedTier: "standard",
    note: "Real title, same one the 2026-09-02 'standard' elimination had moved to excluded — restored per the user's 2026-09-04 explicit ask to whitelist government vehicle purchases.",
    industries: ["vehicles"],
  },
  {
    title: "ADQUISICIÓN DE AUTOBUSES PARA TRANSPORTE ESCOLAR",
    expectedTier: "standard",
    note: "Bus purchase — 公交车, one of the user's named examples (2026-09-04).",
    industries: ["vehicles"],
  },
  {
    title: "ADQUISICIÓN DE CAMIONES DE VOLTEO PARA OBRAS PÚBLICAS",
    expectedTier: "standard",
    note: "Dump-truck purchase — 货车, one of the user's named examples (2026-09-04).",
    industries: ["vehicles"],
  },
  {
    title: "ADQUISICIÓN DE CAMIONETAS TIPO SUV PARA SEGURIDAD PÚBLICA",
    expectedTier: "standard",
    note: "SUV purchase — SUV, one of the user's named examples (2026-09-04); also exercises industry.ts's widened 'vehicles' pattern (SUV/camioneta weren't matched at all before this change).",
    industries: ["vehicles"],
  },
  {
    title: "SERVICIO DE MANTENIMIENTO PREVENTIVO Y CORRECTIVO AL PARQUE VEHICULAR",
    expectedTier: "excluded",
    note: "Regression check for the user's explicit 2026-09-04 concern ('避免触发...加油和保养'): vehicle MAINTENANCE, not a purchase — caught by the existing broad 'servicio de mantenimiento' EXCLUDE_KEYWORDS pattern before the new vehicle-purchase whitelist entry is ever reached.",
    industries: ["vehicles"],
  },
  {
    title: "SUMINISTRO DE GASOLINA Y DIÉSEL PARA EL PARQUE VEHICULAR",
    expectedTier: "excluded",
    note: "Regression check for the same 2026-09-04 concern: vehicle FUEL, not a purchase — caught by the existing 'combustible para el parque vehicular|suministro de gasolina y diésel' EXCLUDE_KEYWORDS pattern.",
    industries: ["vehicles"],
  },
  {
    title: "ARRENDAMIENTO DE VEHÍCULOS PARA EL PERSONAL ADMINISTRATIVO",
    expectedTier: "excluded",
    note: "Vehicle RENTAL, not a purchase — caught by the existing 'arrendamiento de vehículos|renta de vehículos' EXCLUDE_KEYWORDS pattern before the new whitelist entry, confirming the anchored purchase-verb pattern doesn't accidentally match this.",
    industries: ["vehicles"],
  },
  {
    title: "ADQUISICIÓN DE MAQUINARIA PESADA",
    expectedTier: "standard",
    note: "Was 'standard' until the 2026-09-02 elimination moved it to excluded — restored per the user's 2026-09-04 follow-up ask (\"'maquinaria pesada' 也加回白名单\") to the SAME anchored purchase-verb pattern as the vehicle purchases above, not a separate rule.",
    industries: ["vehicles"],
  },
  {
    title: "ARRENDAMIENTO DE MAQUINARIA PESADA PARA OBRAS PÚBLICAS",
    expectedTier: "excluded",
    note: "Heavy-machinery RENTAL, not a purchase. It used to reach 'standard' by falling through: the whitelist needs a purchase verb, which 'arrendamiento' isn't, but nothing excluded it either. Renting is now excluded outright and non-bypassably (2026-09-07), after CCTV and videovigilancia override keywords were found rescuing real rental contracts.",
    industries: ["vehicles"],
  },
  {
    title: "ADQUISICIÓN DE COMBUSTIBLES Y LUBRICANTES PARA VEHÍCULOS Y EQUIPOS TERRESTRES",
    expectedTier: "excluded",
    note: "Real title (2026-09-04) that exposed a real bug: 'vehículos' appears only 32 chars after 'adquisición de', inside the OLD whitelist pattern's 40-char loose gap, matching via the 'para vehículos' trailing modifier even though the actual object being purchased is fuel/lubricants, not vehicles. Fixed by tightening the gap to digits/quotes/whitespace only (a real quantity prefix, not arbitrary words) and adding an explicit belt-and-suspenders EXCLUDE_KEYWORDS pattern.",
    industries: ["vehicles", "energy"],
  },

  // --- Hemodiálisis/hemodinamia SERVICES and consumables, not equipment
  // (2026-09-04, real titles the user flagged) — same class of bug as the
  // earlier osteosíntesis/reactivo/medicamento fixes: the bare
  // "hemodiálisis|hemodinamia" FLAGSHIP_INDUSTRY_KEYWORDS term is meant for
  // genuine EQUIPMENT purchases, but these three are an outsourced service
  // and a consumables purchase respectively. ---
  {
    title: "ADQUISICIÓN Y/O SUMINISTRO DE INSUMOS PARA EL SERVICIO DE HEMODINAMIA, 2026",
    expectedTier: "excluded",
    note: "Consumables ('insumos') for the hemodinamia service, not equipment — would otherwise hit the bare 'hemodinamia' FLAGSHIP_INDUSTRY_KEYWORDS match.",
    industries: ["healthcare"],
  },
  {
    title: "SERVICIOS MEDICO DE HEMODIALISIS SUBROGADA",
    expectedTier: "excluded",
    note: "Outsourced ('subrogada') hemodiálisis service — word order didn't match the existing 'servicio médico subrogado' pattern ('subrogada' separated from 'medico' by 'de hemodialisis'), so it would otherwise hit the bare 'hemodiálisis' FLAGSHIP_INDUSTRY_KEYWORDS match.",
    scopeType: "services",
  },
  {
    title: "SERVICIO DE HEMODIÁLISIS EXTRAMUROS",
    expectedTier: "excluded",
    note: "Off-site ('extramuros') hemodiálisis service contract, real procedure number LA-50-GYR-050GYR033-T-91-2026 — same class of bug as the subrogada title above.",
    scopeType: "services",
  },

  // --- Power-grid key equipment restored to the whitelist (2026-09-04, per
  // the user's explicit request: "白名单加入电力相关的关键设备：变压器、
  // 发电机、继电保护器等" then "还有UPS") — same anchored purchase-verb
  // mechanism as vehicles, reusing the same tightened gap. ---
  {
    title: "ADQUISICIÓN DE GENERADORES DE EMERGENCIA PARA HOSPITALES",
    expectedTier: "standard",
    note: "Generator purchase — 发电机, one of the user's named examples (2026-09-04). Deliberately avoids the word 'subestación' — that already triggers INCLUDE_OVERRIDE_KEYWORDS straight to flagship on its own, which would test that rule instead of this one.",
    industries: ["power"],
  },
  {
    title: "ADQUISICIÓN DE RELEVADORES DE PROTECCIÓN PARA LÍNEAS DE TRANSMISIÓN",
    expectedTier: "standard",
    note: "Protection-relay purchase — 继电保护器, one of the user's named examples (2026-09-04). Mexican Spanish 'relevador' variant, not just 'relé'.",
    industries: ["power"],
  },
  {
    title: "ADQUISICIÓN DE UPS PARA EQUIPO DE CÓMPUTO",
    expectedTier: "standard",
    note: "UPS purchase, one of the user's named examples (2026-09-04, follow-up \"还有UPS\"). Deliberately avoids 'centro de datos' — that already triggers MAJOR_PROJECT_KEYWORDS straight to flagship on its own, which would test that rule instead of this one.",
    industries: ["power", "ict_telecom"],
  },
  {
    title: "MANTENIMIENTO PREVENTIVO A TRANSFORMADORES DE POTENCIA",
    expectedTier: "excluded",
    note: "Power-equipment MAINTENANCE, not a purchase — regression check mirroring the vehicle/machinery rental checks above: no purchase verb, so this falls through to the existing broad 'mantenimiento preventivo' EXCLUDE_KEYWORDS pattern before the whitelist entry is ever reached.",
    industries: ["power"],
  },

  // --- Excluded: real noise confirmed this session ---
  {
    title: "REHABILITACIÓN DE POZO PROFUNDO NO. 5",
    expectedTier: "excluded",
    note: "Real exclusion-review batch — 只聚焦一个区的小工程 (single-well rehab).",
    scopeType: "works",
  },
  {
    title: "CONSTRUCCIÓN DE BARDA PERIMETRAL EN LA UABJO 2A. ETAPA",
    expectedTier: "excluded",
    note: "Real counter-example for why '多期项目(2期以上)' was NOT encoded as a major-project signal — a small fence job on its 2nd phase.",
    scopeType: "works",
  },
  {
    title: "SUPERVISIÓN DE LA CONSTRUCCIÓN DEL PASO SUPERIOR FERROVIARIO",
    expectedTier: "excluded",
    note: "Real exclusion-review batch — 只是监理 (inspection/oversight only, not the actual works contract).",
    scopeType: "consulting",
  },
  {
    title: "ANÁLISIS DE AGUAS RESIDUALES DE LA PLANTA",
    expectedTier: "excluded",
    note: "Real exclusion-review batch — 分析服务 (analysis service, not equipment/works).",
    scopeType: "services",
  },
  {
    title: "MANTENIMIENTO PREVENTIVO A TORRES DE ENFRIAMIENTO, UNIDADES PAQUETE",
    expectedTier: "excluded",
    note: "Real exclusion-review batch — 维护类服务 (routine HVAC/industrial-unit maintenance).",
    scopeType: "services",
  },
  {
    title: "COLGATE TRIPLE ACCION EXTRA, PAPEL HIGIENICO REGIO RINDE",
    expectedTier: "excluded",
    note: "Real title from ALIMENTACIÓN PARA EL BIENESTAR (Mexico's federal food/hygiene program) — 207 of 208 of this buyer's kept tenders were bare retail product names. EXCLUDE_BUYER_KEYWORDS fix.",
    scopeType: "equipment",
    estimatedValue: 139220,
    buyer: "ALIMENTACIóN PARA EL BIENESTAR, S.A. DE C.V.",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO DE COMPUTO",
    expectedTier: "excluded",
    note: "Real title (SECADMONZAC buyer) — generic office equipment, no industry match, no value. Confirms the isEquipmentPurchase fallback removal (was previously kept as 'standard' purely for having scopeType='equipment').",
    scopeType: "equipment",
  },
  {
    title: "REQ 2026-0294 ADQ MONEDAS 10 PESOS ORO",
    expectedTier: "excluded",
    note: "Real title (ININ buyer) — commemorative coin purchase, same isEquipmentPurchase-fallback-removal confirmation as above.",
    scopeType: "equipment",
  },
  {
    title: "REHAB. PAVIM. CON MEZCLA ASFALT. EN CALIENTE CALLE S/N RA. CHICOZAPOTE",
    expectedTier: "excluded",
    note: "Real title — single-street asphalt patch, 'works' scope with no value. Confirms the isWorksLike flagship-fallback removal (was previously auto-flagship purely for scopeType='works').",
    scopeType: "works",
  },
  {
    title: "MANTENIMIENTO EN EDIFICIOS DE LA TERMINAL DE TRANSBORDADORES, MAZATLÁN",
    expectedTier: "excluded",
    note: "Real title — a maintenance job, 'works' scope with no value. Same isWorksLike-removal confirmation.",
    scopeType: "works",
  },

  // --- "咨询" (consulting) scopeType excluded outright, per the user's
  // explicit request (2026-09-04) after filtering the tender list by
  // 项目类型=咨询 and finding these real examples. ---
  {
    title: "ELABORACIÓN DE ESTUDIOS Y PROYECTOS PARA LA MODERNIZACIÓN CARRETERA FEDERA",
    expectedTier: "excluded",
    note: "Real title (SICT buyer) — a study/planning contract, not the actual highway construction, despite 'carretera' otherwise matching MAJOR_PROJECT_KEYWORDS.",
    scopeType: "consulting",
  },
  {
    title: "INSPECCION ULTRASONICA VIA FERREA",
    expectedTier: "excluded",
    note: "Real title (FIT buyer) — a railway inspection SERVICE, not the actual railway construction, despite 'ferrocarril'-adjacent wording otherwise matching MAJOR_PROJECT_KEYWORDS.",
    scopeType: "consulting",
  },
  {
    title: "SERVICIO ADMINISTRADO DE SEGURIDAD PERIMETRAL PARA INSTALACIONES ESTRATÉGICAS",
    expectedTier: "flagship",
    note: "Regression check — a consulting-scope tender that matches INCLUDE_OVERRIDE_KEYWORDS ('seguridad perimetral') must still bypass the new blanket consulting exclusion, same as every other exclude check in this file (hasIncludeOverride promotes straight to flagship, confirmed by the test run rather than assumed).",
    scopeType: "consulting",
  },

  // --- Colombia's own, higher MIN_VALUE_USD_BY_COUNTRY floor ($500,000,
  // vs. the platform-wide $100,000) — added 2026-09-04 after the user
  // reviewed a real SECOP II import and found the shared floor let too
  // many small Colombia tenders through. ---
  {
    title: "PRESTAR APOYO EN LA EJECUCIÓN DEL PROYECTO",
    expectedTier: "excluded",
    note: "Real Colombia value range from the live import (~$300k–$450k USD equivalent) — clears the platform-wide $100,000 floor but not Colombia's own $500,000 one, so this must be excluded on the value signal specifically. estimatedValue is a real-magnitude COP figure (colombia-mapper.ts always stores the raw precio_base in COP): 1,200,000,000 COP / 3140 ≈ $382,000 USD (COP rate refreshed 2026-09-05; the original 1,680,000,000 figure was calibrated to the old 1/4200 rate and would clear $500,000 at the current one).",
    scopeType: "works",
    estimatedValue: 1_200_000_000,
    currency: "COP",
    country: "Colombia",
  },
  {
    title: "CONSTRUCCIÓN DE INFRAESTRUCTURA VIAL EN EL MUNICIPIO",
    expectedTier: "excluded",
    note: "Regression check — a Colombia tender genuinely at/above the country-specific floor must still CLEAR it rather than be excluded. 2,520,000,000 COP / 3140 ≈ $802,548 USD (COP rate refreshed 2026-09-05). Tier changed from significant to standard on 2026-09-18, intentionally: `construcción` matches FLAGSHIP_INDUSTRY_KEYWORDS, and that keyword used to promote any disclosed amount above the floor to 中型, which is what put a $973,907 sports court there. $802,548 is nowhere near SIGNIFICANT_VALUE_USD. 2026-09-18: the floor moved 800k -> $1,000,000 and $802,548 no longer clears it, so this row is now excluded. Its old job (proving a row at/above the floor is not dropped) has therefore ended — it is kept as the record of where the new floor cuts, and the Peruvian $4.2M and Colombian $8.3M rows below carry the clears-the-floor case now.",
    scopeType: "works",
    estimatedValue: 2_520_000_000,
    currency: "COP",
    country: "Colombia",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO MÉDICO PARA HOSPITAL REGIONAL",
    expectedTier: "excluded",
    note: "Repurposed (2026-09-05): used to test that a per-country value floor override didn't leak onto a country-unset tender — that override (MIN_VALUE_USD_BY_COUNTRY) is gone now that Mexico's floor was unified to Colombia's $500,000 (see MIN_VALUE_USD's own comment). Now tests the companion rule instead: a FLAGSHIP_INDUSTRY_KEYWORDS match (equipo médico) combined with ANY disclosed value above the floor — even one that doesn't clear SIGNIFICANT_VALUE_USD ($1,000,000) on its own — still promotes to significant, only a completely undisclosed value caps it at standard. 2026-09-12 — $600,000 is now under the floor (MIN_VALUE_USD 500,000 → 800,000, user: 感觉500,000以上的太多了).",
    scopeType: "equipment",
    estimatedValue: 600_000,
    currency: "USD",
  },

  // --- Batch #4 fixtures (2026-09-04): a real annotated review the user
  // marked up on live browse-page screenshots. See the matching
  // EXCLUDE_KEYWORDS/BRIDGE_LENGTH_ANCHOR comments in relevance.ts for the
  // full reasoning per pattern. ---
  {
    title: "ADQUISICIÓN DE MATERIAL ELÉCTRICO PARA LA INFRAESTRUCTURA HOSPITALARIA",
    expectedTier: "excluded",
    note: "Real title (ISSSTE buyer) — 材料项目 (a materials purchase, not equipment).",
    scopeType: "equipment",
  },
  {
    title: "ADQUISICIÓN DE MATERIAL DE CONSTRUCCIÓN PARA CAMPAMENTOS DE CONSERVACIÓN Y DERECHO DE VÍA",
    expectedTier: "excluded",
    note: "Real title (CAPUFE buyer) — 建筑材料 (raw construction materials, not a works contract).",
    scopeType: "equipment",
  },
  {
    title: "CONSTRUCCIÓN DE 20 MICROSECTORES",
    expectedTier: "excluded",
    note: "Real title (SOP buyer) — 小项目 (20 small distributed sectors).",
    scopeType: "works",
  },
  {
    title: "IA-50-GYR-050GYR036-N-39-2026 SERVICIO MED SUBROGADO TOMOGRAFIA PET (3ER VUELTA)",
    expectedTier: "excluded",
    note: "Real title (IMSS buyer) — 医疗服务 (outsourced medical service, abbreviated 'MED' not 'MÉDICO' — the original servicio médico subrogado pattern required the full word and missed this).",
    scopeType: "services",
  },
  {
    title: "EQUIPAMIENTO ELECTROMECÁNICO DE 2 POZOS DE AGUA POTABLE (POZO 1: CARRETERA ESTATAL)",
    expectedTier: "excluded",
    note: "Real title (INAGUA buyer) — 2口井，小项目 (a 1-2 well job).",
    scopeType: "equipment",
  },
  {
    title: "ADQUISICIÓN DE CONSUMIBLES PARA EQUIPO MEDICO CON PRESTAMO DE EQUIPO",
    expectedTier: "excluded",
    note: "Real title (IMSS buyer) — 医疗消耗品 (medical consumables, not the equipment itself).",
    scopeType: "equipment",
  },
  {
    title: "CONSERVACIÓN PERIÓDICA DE PUENTES DE LA RED FEDERAL LIBRE DE PEAJE EN NAYARIT",
    expectedTier: "excluded",
    note: "Real title (SICT buyer) — 长期维护类项目 (periodic maintenance, not new bridge construction — 'puentes' would otherwise promote straight to flagship via MAJOR_PROJECT_KEYWORDS regardless of maintenance-vs-new-build framing).",
    scopeType: "works",
  },
  {
    title: "TRABAJOS DE CONSERVACIÓN EN LA CARRETERA",
    expectedTier: "excluded",
    note: "Real title (SOP buyer) — 道路维护 (road maintenance, not new highway construction — bare 'carretera' would otherwise match FLAGSHIP_INDUSTRY_KEYWORDS regardless).",
    scopeType: "works",
  },
  {
    title: "DETERMINACIÓN DEL ANÁLISIS TÉCNICO Y CONSTRUCCIÓN, EN EL ESTADO DE TLAXCALA",
    expectedTier: "excluded",
    note: "Real title (CONAGUA buyer) — 咨询服务 (a technical study/determination, not the works contract itself, despite 'construcción' appearing in the same title).",
    scopeType: "works",
  },
  {
    title: "CONSTRUCCIÓN DE COLECTOR ORIENTE EN LA LOCALIDAD DE NUEVA ITALIA DE RUÍZ, EN EL MUNICIPIO",
    expectedTier: "excluded",
    note: "Real title (CEAC buyer) — 单区域小项目 (one small locality's drainage collector).",
    scopeType: "works",
  },
  {
    title: "CONSTRUCCION DE PUENTE TUBULAR DE 18.00 MTS. DE LARGO X 4.00 MTS.",
    expectedTier: "excluded",
    note: "Real title (K0080080096 procedure) — 小项目，桥长度小于30M (an 18-meter tubular culvert, not the kind of bridge project 'puente' is meant to signal — new BRIDGE_LENGTH_ANCHOR/SHORT_BRIDGE_METERS check).",
    scopeType: "works",
  },
  {
    title: "CONSTRUCCIÓN DE PUENTE VEHICULAR DE 120 METROS DE LARGO",
    expectedTier: "significant",
    note: "Regression check — a genuinely large bridge (well over SHORT_BRIDGE_METERS) must still promote via MAJOR_PROJECT_KEYWORDS's bare 'puente' match, confirming the new length check only excludes real small culverts, not real bridges. 2026-09-12 — 中型 now, not 大型: bridges are capped at significant unless a disclosed value clears FLAGSHIP_VALUE_USD (user: 把桥的等级最多改成中级，除非金额很大的项目). Peru's SEACE feed is mostly single-span village crossings, and the word alone was promoting all of them.",
    scopeType: "works",
  },
  {
    title: "SERVICIO ADMINISTRADO DE SEGURIDAD PERIMETRAL",
    expectedTier: "excluded",
    note: "Real title (SHF buyer) — 管理服务项目 (a routine outsourced facility guard/fencing service, not the critical-infrastructure security system the confirmed 'PARA INSTALACIONES ESTRATÉGICAS' example was — the bare phrase without that qualifier no longer bypasses exclusion).",
    scopeType: "services",
  },
  {
    title: "SERVICIO ADMINISTRADO DE VIRTUALIZACIÓN EN NUBE PRIVADA Y COMPLEMENTOS OPERATIVO",
    expectedTier: "standard",
    note: "Real title (SEPOMEX buyer) — 维护管理服务 (routine ongoing IT-ops support, not the infrastructure backup/recovery service the confirmed 'Servicio de respaldo y recuperación para la Nube Privada' example was, so it doesn't bypass exclusion via INCLUDE_OVERRIDE_KEYWORDS). Real ict_telecom industry tag with no disclosed value lands it 'standard' now that tier is reactivated (was 'excluded' 2026-09-02–09-05).",
    scopeType: "services",
  },

  // --- "control de acceso" narrowed to require an equipment/system
  // qualifier (2026-09-04) after a real Colombia SECOP II example was
  // found live in production: a ~US$476 bundled janitorial/reception-desk
  // staffing contract wrongly promoted straight to flagship. ---
  {
    title: "ANDERSON DAVID PACHECO COLINA",
    expectedTier: "excluded",
    note: "Real Colombia title (ESE HOSPITAL LOCAL DE SITIONUEVO buyer, ~US$476/1,999,200 COP) — the process name IS a contractor's own name (a direct individual-services contract), and the real summary is 'PRESTACIÓN DE SERVICIOS DE APOYO A LA GESTIÓN PARA EL DESARROLLO DE ACTIVIDADES DE CONSERJERÍA, CONTROL DE ACCESO, APOYO LOGÍSTICO Y MANTENIMIENTO BÁSICO...' — a bundled janitorial/reception-desk staffing job, not an access-control equipment purchase. The bare 'control de acceso' phrase used to match INCLUDE_OVERRIDE_KEYWORDS and bypass both the exclude checks (including EXCLUDE_KEYWORDS' own 'conserjería' term, present in this same text) and the value floor, landing straight on flagship.",
    summary:
      "PRESTACIÓN DE SERVICIOS DE APOYO A LA GESTIÓN PARA EL DESARROLLO DE ACTIVIDADES DE CONSERJERÍA, CONTROL DE ACCESO, APOYO LOGÍSTICO Y MANTENIMIENTO BÁSICO DE LAS INSTALACIONES DE LA E.S.E. HOSPITAL LOCAL DE SITIONUEVO.",
    scopeType: "services",
    estimatedValue: 1_999_200,
    currency: "COP",
    buyer: "ESE HOSPITAL LOCAL DE SITIONUEVO",
    country: "Colombia",
  },
  {
    title: "ADQUISICIÓN DE SISTEMA DE CONTROL DE ACCESO BIOMÉTRICO PARA INSTALACIONES ESTRATÉGICAS",
    expectedTier: "flagship",
    note: "Regression check — a genuine access-control SYSTEM/equipment purchase must still promote via INCLUDE_OVERRIDE_KEYWORDS, confirming the narrowed pattern (now requiring 'sistema'/'equipo'/'dispositivo'/etc. near 'control de acceso') doesn't lose real matches, only the bare-word false positive above.",
    scopeType: "equipment",
  },

  // --- structuredDurationDays (2026-09-04): Colombia's real duracion/
  // unidad_de_duracion fields feed the duration signal directly now,
  // since Colombia's title/summary text never contains the Spanish
  // phrasing DURATION_ANCHOR scans for — without this the signal could
  // never fire for Colombia at all. See colombia-mapper.ts's
  // normalizeDurationDays() header comment for the "units unverified
  // against real data" caveat. ---
  {
    title: "SUMINISTRO DE ALGO GENERICO",
    expectedTier: "excluded",
    note: "Synthetic — a 45-day structured duration must trigger the same SHORT_DURATION_DAYS exclude as a text-anchored one would, confirming classifyRelevance() actually reads structuredDurationDays.",
    scopeType: "services",
    structuredDurationDays: 45,
    country: "Colombia",
  },
  {
    title: "SUMINISTRO DE ALGO GENERICO A LARGO PLAZO",
    expectedTier: "flagship",
    note: "Synthetic — a 400-day structured duration must trigger the same LONG_DURATION_DAYS flagship promotion as a text-anchored one would, independent of value/industry match.",
    scopeType: "services",
    structuredDurationDays: 400,
    country: "Colombia",
  },

  // --- SHORT_DURATION_DAYS lowered 180 -> 150 (2026-09-15). These three
  // pin the new boundary from both sides, because a threshold with no
  // fixture either side of it can be moved again by accident and nothing
  // fails. The 160-day case is the one that changes behaviour: it was
  // excluded before this and must survive now. ---
  {
    title: "MEJORAMIENTO DE LA INFRAESTRUCTURA VIAL DEPARTAMENTAL",
    expectedTier: "standard",
    note: "160 days — inside the old 180-day blacklist, outside the new 150-day one. THIS is the fixture that fails if the threshold is ever moved back up; the two either side of it only pin that the rule still exists at all. Modelled on the real row the 2026-09-15 survey surfaced: a $2,900,769 departmental road improvement that was being excluded for its schedule. `standard`, not `significant`, and that is the real row's real tier — $2.9M lands just under SIGNIFICANT_VALUE_USD ($3,000,000), and the title matches no flagship-industry keyword. Written expecting `significant` first; the suite caught it. What this fixture asserts is that the row is no longer EXCLUDED — which non-excluded tier it then earns is a different rule's business.",
    scopeType: "works",
    structuredDurationDays: 160,
    estimatedValue: 2_900_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "MEJORAMIENTO DE LA INFRAESTRUCTURA VIAL MUNICIPAL",
    expectedTier: "excluded",
    note: "140 days — still inside the new 150-day blacklist, and carrying a $2.9M value to pin the other half of the same decision: the rule stays VALUE-BLIND. The user was offered a 'large value overrides short duration' exception on 2026-09-15 and explicitly declined it (但是不让位), so a big disclosed value must NOT rescue this row. If someone later adds that exception, this fixture is what tells them it was a deliberate no. 2026-09-25: the user DID add an exception, for goods purchases only (放行) — this is a works contract, so it still falls, and it is now also the fixture that proves the exemption did not leak onto works.",
    scopeType: "works",
    structuredDurationDays: 140,
    estimatedValue: 2_900_000,
    currency: "USD",
    country: "Colombia",
  },
  // The boundary pair. IDENTICAL in every field but the day count, so the
  // only thing that can move one of them without the other is the threshold
  // itself. The $2.9M value is not decoration: a contentless synthetic title
  // with no value is excluded by the no-industry-and-no-value rule whatever
  // its duration, which made the first attempt at this pair pass on the
  // wrong side of the boundary for the wrong reason.
  {
    title: "MEJORAMIENTO VIAL DE FRONTERA UN DIA ANTES",
    expectedTier: "excluded",
    note: "149 days — one day inside the blacklist, so excluded despite a $2.9M value (the rule is value-blind by design; see SHORT_DURATION_DAYS). Pairs with the 150-day fixture below: the rule reads `< SHORT_DURATION_DAYS`, and the two together pin WHICH SIDE of the boundary is open — an off-by-one flips that silently and neither fixture alone would notice.",
    scopeType: "works",
    structuredDurationDays: 149,
    estimatedValue: 2_900_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "MEJORAMIENTO VIAL DE FRONTERA EXACTA",
    expectedTier: "standard",
    note: "Exactly 150 days — the threshold day itself, which `<` leaves OUT of the blacklist. Survives. Identical to the 149-day case above in every other field, so a failure here can only be the threshold.",
    scopeType: "works",
    structuredDurationDays: 150,
    estimatedValue: 2_900_000,
    currency: "USD",
    country: "Colombia",
  },
  // Goods purchases over the floor are exempt from the short-duration rule
  // (user, 2026-09-25: 放行), and a single vehicle over the floor stays
  // (单台但金额 ≥ 100 万美元的，留). All three are real open SECOP rows,
  // excluded on 2026-09-25 before the change.
  {
    title: "ADQUISICIÓN DE SISTEMAS  TECNOLÓGICOS DE BÚSQUEDA Y LOCALIZACIÓN PARA LAS UNIDADES DE  ATENCIÓN Y PREVENCIÓN DE DESASTRES DEL EJÉRCITO NACIONAL",
    expectedTier: "standard",
    note: "Real row, 291-LP-CENACINGENIEROS-2026, COP 4.48bn (~$1.4M), 60-day delivery. A supplier's delivery window, not a small job. Its accented ADQUISICIÓN is the case that needed the title folded before the purchase-verb match — the unfolded pattern does not see it.",
    buyer: "CENTRAL ADMINISTRATIVA ESPECIALIZADA INGENIEROS CENAC INGENIEROS",
    scopeType: "equipment", governmentLevel: "federal", industries: ["general"], procedureType: "Licitación pública",
    structuredDurationDays: 60, estimatedValue: 4_480_000_000, currency: "COP", country: "Colombia",
  },
  {
    title: "ADQUISICION E INSTALACION DE DISPOSITIVOS Y EQUIPOS DE CONECTIVIDAD PARA EL MEJORAMIENTO; MANTENIMIENTO Y AMPLIACION DEL SISTEMA DE CIRCUITO CERRADO DE TELEVISION (CCTV) Y DEL SISTEMA INTEGRADO DE EME",
    expectedTier: "standard",
    note: "Real row, STICS-LP-009-2026, COP 3.25bn (~$1.0M), 90 days. At COP 3289 (2026-11-13) the real amount reads ~$988k, under the $1M floor, so the amount here was raised to COP 3.35bn (~$1.02M) to keep testing the side of the floor this case was written for; at COP 3493 (2026-12-01) that read ~$959k, so it is now COP 3.55bn (~$1.016M). The CCTV buildout NEW_BUILD_OR_PURCHASE's comment names as one to keep: that guard got it past the maintenance rule, and the 90-day delivery then dropped it anyway. 常规, not 中型: CCTV is scale-capped.",
    scopeType: "equipment", governmentLevel: "state", industries: ["ict_telecom"], procedureType: "Licitación pública",
    structuredDurationDays: 90, estimatedValue: 3_550_000_000, currency: "COP", country: "Colombia",
  },
  {
    title: "ADQUISICIÓN DE UN VEHÍCULO DE BOMBEROS TIPO ESCALERA PARA EL CUERPO DE BOMBEROS OFICIAL DE MONTERÍA",
    expectedTier: "standard",
    note: "Real row, CBOM-LP-02-2026, COP 3.84bn (~$1.2M), 90 days. One ladder truck. Had two rules against it — the single-vehicle floor and the short duration — and clears both only because the amount clears the floor. The below-floor singles ('UN VEHICULO TIPO PICK UP', '01 VEHÍCULO TIPO TODO TERRENO') stay excluded; they carry no amount.",
    buyer: "CUERPO DE BOMBEROS OFICIAL DE MONTERIA",
    scopeType: "equipment", governmentLevel: "state", industries: ["vehicles"], procedureType: "Licitación pública",
    structuredDurationDays: 90, estimatedValue: 3_836_666_667, currency: "COP", country: "Colombia",
  },
  // Mexico has no amounts (664 of 664 open Compras MX procedures on
  // 2026-09-25), so 规模为主 cannot apply there. The user's decision for it:
  // 国际招标 (I/T) + 设备/化学品/石油制品采购 counts as 大量; 材料, 办公, 电脑, 耗材
  // do not. All real open rows, read the same day.
  {
    title: "ADQUISICIÓN PLANTA GENERADORA DE ENERGÍA",
    expectedTier: "standard",
    note: 'Real open Compras MX row, LA-06-HBW-006HBW001-I-62-2026 (FIRA). International (I) purchase of a generating plant with no amount — 国际招标 + 设备 counts as 大量 for Mexico (user, 2026-09-25). 常规, never more: with no amount there is nothing to promote on.',
    tenderNumber: "LA-06-HBW-006HBW001-I-62-2026", buyer: "FIRA",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE 132 PARTIDAS (533 BIENES), DE EQUIPAMIENTO ASOCIADO A OBRA UMF 2",
    expectedTier: "standard",
    note: 'Real open row, LA-50-GYR-050GYR003-T-163-2026 (IMSS). Treaty-international (T) equipment for a clinic. T is scale evidence, not eligibility: China is not a Mexican treaty partner — see MEXICO_INTERNATIONAL_PROCEDURE.',
    tenderNumber: "LA-50-GYR-050GYR003-T-163-2026", buyer: "IMSS",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "EQUIPAMIENTO UMF JUÁREZ, SEGUNDA VUELTA",
    expectedTier: "standard",
    note: 'Real open row, LA-50-GYR-050GYR035-T-94-2026 (IMSS). No purchase verb at all — IMSS titles the goods and nothing else, which is why GOODS_NOUN_HEAD exists.',
    tenderNumber: "LA-50-GYR-050GYR035-T-94-2026", buyer: "IMSS",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO DE ELECTRÓNICA - MEDICIÓN Y MÁQUINAS - HERRAMIENTAS",
    expectedTier: "standard",
    note: "Real open row, LA-11-L6H-011L6H001-I-8-2026 (COFAA). Máquinas-herramienta are machine tools. The first draft excluded every 'herramienta' to keep hand tools out, and threw this away with them.",
    tenderNumber: "LA-11-L6H-011L6H001-I-8-2026", buyer: "COFAA",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE EQUIPOS DE CÓMPUTO",
    expectedTier: "excluded",
    note: 'Real open row, LA-85-W83-926014991-I-94-2026 (ITSON). International AND equipment, and still out: the user kept computers out of 大量设备 (电脑照样排除), and they are the commonest international purchase there is.',
    tenderNumber: "LA-85-W83-926014991-I-94-2026", buyer: "ITSON",
    country: "Mexico", scopeType: "services", governmentLevel: "state", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE CARTUCHOS 2ª VUELTA.",
    expectedTier: "excluded",
    note: 'Real open row, LA-49-830-049830002-T-33-2026 (FGR). A treaty-international office-consumables purchase — the letter alone keeps nothing.',
    tenderNumber: "LA-49-830-049830002-T-33-2026", buyer: "FGR",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN E INSTALACIÓN DE EQUIPOS INDUSTRIALES Y ELECTROMECÁNICOS",
    expectedTier: "excluded",
    note: 'Real open row, LA-51-GYN-051GYN010-N-112-2026 (ISSSTE). The control: the same kind of purchase the rule keeps, but N(acional). It pins that the procedure letter, not the equipment wording, is what the rule turns on.',
    tenderNumber: "LA-51-GYN-051GYN010-N-112-2026", buyer: "ISSSTE",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  // The user's review of the first twelve rows the rule kept (2026-09-25):
  // eight 可以, these four 不要. All real, all international, all equipment.
  {
    title: "MAQUINARIA Y EQUIPOS DE SEMIPROCESADOS TEXTILES",
    expectedTier: "excluded",
    note: "Real open row, LA-07-113-007000998-T-236-2026 (SEDENA). Garment-industry machinery. User: 不要.",
    tenderNumber: "LA-07-113-007000998-T-236-2026", buyer: "SEDENA",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "MAQUINARIA Y EQUIPOS ESPECIALES CONFECCION PRENDAS ESPECIALES",
    expectedTier: "excluded",
    note: "Real open row, LA-07-113-007000998-T-237-2026 (SEDENA). Its twin. User: 不要.",
    tenderNumber: "LA-07-113-007000998-T-237-2026", buyer: "SEDENA",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO DE RAPPEL PARA LA SGG",
    expectedTier: "excluded",
    note: "Real open row, IA-73-R97-914012998-I-26-2026 (Jalisco). Climbing gear. User: 不要.",
    tenderNumber: "IA-73-R97-914012998-I-26-2026", buyer: "SECRETARÍA DE ADMINISTRACIÓN (JAL)",
    country: "Mexico", scopeType: "services", governmentLevel: "state", procedureType: "INVITACIÓN A CUANDO MENOS TRES PERSONAS",
  },
  {
    title: "ADQUISICION DE EQUIPO DE CAMPO",
    expectedTier: "excluded",
    note: "Real open row, LA-10-LAU-010LAU001-T-179-2026 (Servicio Geológico Mexicano). Field kit. User: 不要.",
    tenderNumber: "LA-10-LAU-010LAU001-T-179-2026", buyer: "SGM",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "SISTEMAS FERROVIARIOS QUERÉTARO – SALTILLO",
    expectedTier: "flagship",
    note: "Real open row, LO-09-JZO-009JZO001-I-62-2026 (ATTRAPI). A national rail line that came out excluded for 'no keyword', because the major-project entry knew 'ferrocarril' and not the adjective. User: 铁路补上.",
    tenderNumber: "LO-09-JZO-009JZO001-I-62-2026", buyer: "ATTRAPI",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },

  // --- "subestación" narrowed to require a construction/equipment
  // qualifier (2026-09-04) after a real CFE example was found live in
  // production: a fauna-protection materials purchase was wrongly
  // promoted straight to flagship. ---
  {
    title: "MATERIALES PROFAUNA PARA SUBESTACIONES",
    expectedTier: "excluded",
    note: "Real title (CFE buyer) — wildlife-protection fittings for substations (e.g. anti-perching mesh), a routine materials purchase where 'subestaciones' is only the delivery location, not the actual object of procurement. The bare 'subestación' phrase used to match INCLUDE_OVERRIDE_KEYWORDS and promote straight to flagship regardless of value; that was fixed 2026-09-04. Expected 'standard' from 2026-09-05, when that tier was reactivated and a Mexican tender with no disclosed value could still be kept on an industry tag alone. Back to 'excluded' 2026-09-07, per the user's explicit call that an undisclosed value must not keep a MEXICAN tender ('墨西哥不能这么做') — this title matches no priority keyword, so under keyword-only logic there is nothing left to keep it.",
    scopeType: "equipment",
    buyer: "COMISION FEDERAL DE ELECTRICIDAD",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE SUBESTACIÓN ELÉCTRICA DE POTENCIA",
    expectedTier: "flagship",
    note: "Regression check — a genuine substation construction project must still promote via INCLUDE_OVERRIDE_KEYWORDS, confirming the narrowed pattern (now requiring 'construcción'/'ampliación'/'equipo'/etc. near 'subestación') doesn't lose real matches.",
    scopeType: "works",
  },

  // --- MAINTENANCE_ONLY_KEYWORDS (2026-09-04): a bare "mantenimiento"
  // now excludes unconditionally, bypassing INCLUDE_OVERRIDE_KEYWORDS and
  // MAJOR_PROJECT_KEYWORDS both — real batch of ~28 confirmed Colombia/
  // Mexico examples the user marked "应排除", each wrongly promoted to
  // flagship/significant via a bare override-keyword match (CCTV,
  // videovigilancia, fibra óptica, 5G, seguridad electrónica, sistema de
  // alarma contra incendio, a passing "ferrocarril" reference) alongside
  // "mantenimiento". A representative sample, not the full batch. ---
  {
    title: "CONTRATAR EL MANTENIMIENTO DE LOS SISTEMAS DE CCTV; CONTROLES DE ACCESO Y SEGURIDAD ELECTRÓNICA EN DIFERENTES SEDES",
    expectedTier: "excluded",
    note: "Real title (Colombia, despachos judiciales de Córdoba) — a maintenance SERVICE contract on already-installed CCTV/access-control/electronic-security systems, not a new equipment purchase. Used to bypass exclusion via the bare 'seguridad electrónica' INCLUDE_OVERRIDE_KEYWORDS match.",
    scopeType: "services",
  },
  {
    title: "MANTENIMIENTO DE SISTEMA DE VIDEOVIGILANCIA",
    expectedTier: "excluded",
    note: "Real title — bare 'videovigilancia' INCLUDE_OVERRIDE_KEYWORDS match used to promote this straight to flagship despite being pure maintenance.",
    scopeType: "services",
  },
  {
    title: "PRESTACIÓN DE SERVICIOS DE APOYO EN EL ÁREA FUNCIONAL MANTENIMIENTO DE LA RED FIBRA ÓPTICA; MIGRACIÓN DE CLIENTES A LA RED FTTH",
    expectedTier: "excluded",
    note: "Real title (Colombia) — bare 'fibra óptica' INCLUDE_OVERRIDE_KEYWORDS match used to promote a network maintenance/support service straight to flagship.",
    scopeType: "services",
  },
  {
    title: "MANTENIMIENTO PREVENTIVO; CORRECTIVO Y ACTUALIZACIÓN DEL EQUIPO DE DETECCIÓN Y LOCALIZACIÓN DE EMISIONES 2G; 3G; 4G Y 5G RAPTOR",
    expectedTier: "excluded",
    note: "Real title (Colombia police) — bare '5G' INCLUDE_OVERRIDE_KEYWORDS match used to promote equipment maintenance straight to flagship.",
    scopeType: "services",
  },
  {
    title: "Mantenimiento a las Básculas Camioneras y de Ferrocarril (FFCC) en Terminales de Almacenamiento",
    expectedTier: "excluded",
    note: "Real title — a passing 'Ferrocarril (FFCC)' reference (naming what kind of scale is being maintained, not a railway construction project) matched MAJOR_PROJECT_KEYWORDS' bare 'ferrocarril' and promoted straight to flagship. Confirms MAINTENANCE_ONLY_KEYWORDS is checked before MAJOR_PROJECT_KEYWORDS too, not just INCLUDE_OVERRIDE_KEYWORDS.",
    scopeType: "services",
  },
  {
    title: "CONTRATACIÓN SERV. MANTENIMIENTO PREV. Y CORRECTIVO A EQUIPO MEDICO 2026",
    expectedTier: "excluded",
    note: "Real title — abbreviated 'MANT. PREV.' wasn't matched by the old narrower mantenimiento pattern (which required the unabbreviated 'mantenimiento preventivo'), so this fell through to a FLAGSHIP_INDUSTRY_KEYWORDS medical-equipment match and landed on significant instead of excluded. The new bare \\bmantenimiento\\b catch-all fixes this regardless of abbreviation.",
    scopeType: "services",
  },
  {
    title: "MANTENIMIENTO EQUIPO DE RAYOS X MARCA DRGEM DE LA ESPECIALIDAD DE IMAGENES DIAGNOSTICAS",
    expectedTier: "excluded",
    note: "Real title — bare 'mantenimiento equipo' with no preventivo/correctivo qualifier wasn't covered by the old pattern; fell through to a medical-equipment FLAGSHIP_INDUSTRY_KEYWORDS match (significant) despite being maintenance, not a purchase.",
    scopeType: "services",
  },
  {
    title: "NAC 13-1356/23 REQ 1884 OTROS MATERIALES Y ARTÍCULOS DE CONSTRUCCIÓN Y REPARACIÓN",
    expectedTier: "excluded",
    note: "Real title — a bare 'materiales y artículos de construcción' consumables purchase, not a works contract. Broadened the existing spare-parts/tools EXCLUDE_KEYWORDS entry to also catch this bare 'materiales y artículos de' phrasing.",
    scopeType: "equipment",
  },

  // --- Value floor no longer bypassable by hasIncludeOverride
  // (2026-09-04, explicit user rule: "如有金额，金额过了再用关键字，没有
  // 金额的直接用关键字"). Real batch of tiny-value Colombia tenders kept
  // surfacing as flagship because a bare INCLUDE_OVERRIDE_KEYWORDS match
  // hidden in the summary text bypassed the value floor entirely — the
  // same mechanism already fixed once for MAINTENANCE_ONLY_KEYWORDS. ---
  {
    title: "SERVICIO DE INTERNET",
    expectedTier: "excluded",
    note: "Synthetic (real shape) — a $571 tender whose summary happens to mention fibra óptica/5G must still be excluded on the value floor; a bare override keyword can no longer rescue a below-floor disclosed value.",
    summary: "SERVICIO DE INTERNET CON ENLACE DE FIBRA ÓPTICA DEDICADA Y SOPORTE 5G PARA LA INSTITUCIÓN",
    scopeType: "services",
    estimatedValue: 571 * 3140,
    currency: "COP",
    country: "Colombia",
  },
  {
    title: "QPAR S.A.S",
    expectedTier: "excluded",
    note: "Synthetic (real shape, mirrors the real 'ANDERSON DAVID PACHECO COLINA' pattern of a company/person name as title) — an $8,185 contract whose summary mentions videovigilancia/control de acceso must still be excluded on the value floor.",
    summary: "CONTRATO DE PRESTACIÓN DE SERVICIOS DE VIDEOVIGILANCIA Y CONTROL DE ACCESO",
    scopeType: "services",
    estimatedValue: 8185 * 3140,
    currency: "COP",
    country: "Colombia",
  },

  // --- NON_PROCUREMENT_RECORD_KEYWORDS / bare interadministrativo titles
  // (2026-09-05, real Colombia batch the user flagged as "都要排除") — records
  // that aren't real procurement opportunities at all: a bare inter-
  // administrative funds/logistics agreement, a labor union, a loan. ---
  {
    title: "CONTRATO INTERADMINISTRATIVO DE MANDATO SIN REPRESENTACIÓN PARA LA OPERACIÓN LOGÍSTICA RELACIONADA CON LAS FASES ZONAL REGIONAL Y FINAL NACIONAL DE LOS JUEGOS INTERCOLEGIADOS 2026.",
    expectedTier: "excluded",
    note: "Real title, buyer Instituto Departamental de Deportes de Antioquia, $0.8M USD (clears the Colombia value floor, so needed its own signal) — a 'mandato sin representación' contract is an administrative/logistics pass-through for a sports event, not a direct goods/works purchase.",
    scopeType: "services",
    estimatedValue: 800_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "CONVENIO INTERADMINISTRATIVO TRANSMILENIO",
    expectedTier: "excluded",
    note: "Real title, buyer Secretaría Distrital de Integración Social, $7.8M USD — a bare inter-administrative agreement title with no words describing what's actually being procured.",
    scopeType: "services",
    estimatedValue: 7_800_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "CONTRATO INTERADMINISTRATIVO",
    expectedTier: "excluded",
    note: "Real title, buyer Municipio de Dabeiba, tagged 土建/水务, $2.1M USD — the entire title is just the legal-instrument name, no content describing the actual scope.",
    scopeType: "works",
    estimatedValue: 2_100_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "CONVENIO INTERADMINISTRATIVO",
    expectedTier: "excluded",
    note: "Real title, buyer Santiago de Cali Distrito Especial - Secretaría de Desarrollo Económico, $0.6M USD — same bare-title pattern as the Dabeiba example above.",
    scopeType: "services",
    estimatedValue: 600_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "CONSTRUCCIÓN DE PUENTE VEHICULAR EN EL MARCO DEL CONVENIO INTERADMINISTRATIVO ENTRE EL DEPARTAMENTO Y EL MUNICIPIO DE EJEMPLO PARA LA CONECTIVIDAD VIAL REGIONAL",
    expectedTier: "significant",
    note: "Synthetic regression check — a genuine, substantial construction project that happens to be funded via an inter-administrative agreement (a legitimate, common Colombian funding structure) must NOT be caught by the bare-interadministrativo-title pattern: the title is long and content-bearing (construcción de puente vehicular), unlike the real bare-title examples above. 2026-09-12 — 中型 now, not 大型: bridges are capped at significant unless a disclosed value clears FLAGSHIP_VALUE_USD (user: 把桥的等级最多改成中级，除非金额很大的项目). Peru's SEACE feed is mostly single-span village crossings, and the word alone was promoting all of them.",
    scopeType: "works",
    country: "Colombia",
  },
  {
    title: "SINDICATO DE PROFESIONALES DE LA SALUD PROSALUD",
    expectedTier: "excluded",
    note: "Real title, buyer Empresa Social del Estado Hospital Marco Fidel Suarez, $0.8M USD — a labor union's name appearing as the record's title, not a procurement.",
    scopeType: "services",
    estimatedValue: 800_000,
    currency: "USD",
    country: "Colombia",
  },
  {
    title: "EMPRÉSTITO",
    expectedTier: "excluded",
    note: "Real title, buyer Municipio de Soacha — a loan/borrowing instrument, not a procurement of goods/works/services.",
    scopeType: "services",
    country: "Colombia",
  },

  // --- Two real industry.ts gaps found chasing the "standard" reactivation
  // + significant-tier no-value gate above (2026-09-05): once a no-value
  // FLAGSHIP_INDUSTRY_KEYWORDS match needed a real classifyIndustries() tag
  // to land "standard" instead of "excluded", two real terms turned out to
  // have no industry tag at all despite relevance.ts's own patterns already
  // recognizing them. Both fixed in lib/industry.ts's "healthcare"/"power"
  // patterns, not here. ---
  {
    title: "ADQUISICIÓN DE GENERADORES DE EMERGENCIA PARA HOSPITALES",
    expectedTier: "standard",
    note: "'hospital\\b' (no plural handling) never matched 'HOSPITALES' — same class of bug as the earlier 'unidad médica' plural gap. Fixed to 'hospital(es)?\\b'. Without any industry tag, this landed 'excluded' instead of 'standard' despite matching FLAGSHIP_INDUSTRY_KEYWORDS's own generador purchase pattern.",
    scopeType: "equipment",
  },
  {
    title: "ADQUISICIÓN DE UPS PARA EQUIPO DE CÓMPUTO",
    expectedTier: "standard",
    note: "'generador(es)?'/'\\bups\\b' were never in industry.ts's power pattern at all, even though relevance.ts's FLAGSHIP_INDUSTRY_KEYWORDS anchored purchase pattern already recognized both (2026-09-04, '白名单加入电力相关的关键设备...还有UPS'). Added to industry.ts's power pattern to match.",
    scopeType: "equipment",
  },
  {
    title: "ADQUISICIÓN DE RELEVADORES DE PROTECCIÓN PARA LÍNEAS DE TRANSMISIÓN",
    expectedTier: "standard",
    note: "Same gap — 'relevador(es)?'/'relé(s) de protección'/'líneas de transmisión' (without 'eléctrica') were never in industry.ts's power pattern, only in relevance.ts's own anchored purchase pattern. Added all three to industry.ts's power pattern.",
    scopeType: "equipment",
  },

  // ---- 2026-09-08 review round: 10 titles the user marked "exclude" and
  // 2 they re-tiered. Values are set on several of these deliberately, to
  // prove the rule excludes them even at a value that would otherwise
  // promote to significant/flagship — the real rows carry disclosed
  // values, which is why the user was seeing them at all. ----
  {
    title: "SUMINISTRO E INSTALACIÓN DE SISTEMA DE ALARMA CONTRA INCENDIO EN LAS GUARDERÍAS",
    expectedTier: "excluded",
    note: "Childcare facility. The regression guard for CHILDCARE_FACILITY_KEYWORDS being checked BEFORE hasIncludeOverride: this title matches INCLUDE_OVERRIDE_KEYWORDS' industrial fire-alarm pattern, so an EXCLUDE_KEYWORDS entry would have been bypassed and this classified 'standard' (verified before the fix).",
    scopeType: "equipment_services",
    country: "Mexico",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCION DEL COMPLEJO CAIC'S XOCHIQUÉTZAL - ENCINOS 2026",
    expectedTier: "excluded",
    note: "CAIC = Centro de Atención Infantil Comunitario — a childcare complex, same out-of-scope facility class as the guarderías above.",
    scopeType: "works",
    country: "Mexico",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN Y REHABILITACION DE ESCUELAS",
    expectedTier: "excluded",
    note: "School buildings as the object of the work (the user reported many rows of this shape). Must NOT regress 'CONSTRUCCIÓN DE EDIFICIO ADMINISTRATIVO EN LA ESCUELA PREPARATORIA NO. UNO', which is on the confirmed keep list at standard — hence the '<verb> ... de (la|las) escuela(s)' anchor rather than the bare word.",
    scopeType: "works",
    country: "Mexico",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "SERVICIOS DE MEDICINA ESPECIALIZADA EN NEUMOLOGÍA",
    expectedTier: "excluded",
    note: "Specialist medical services — the doctors, not a hospital build or medical equipment.",
    scopeType: "services",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "PRESTAR SERVICIOS ESPECIALIZADOS PARA EJECUTAR EL MODELO DE ATENCIÓN DE LA SECRETARÍA DE HACIENDA DE BOGOTÁ; EN EL MARCO DE LA ESTRATEGIA DE RELACIONAMIENTO Y CULTURA TRIBUTARIA",
    expectedTier: "excluded",
    note: "Taxpayer-relations consulting program. Anchored on 'cultura tributaria'/'estrategia de relacionamiento', not on 'modelo de atención' — that phrase also appears in real health-infrastructure titles.",
    scopeType: "services",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "ADQUIRIR DIADEMAS E INSUMOS DE SONIDO PARA ACTIVIDADES A REALIZAR EN MODALIDAD EXTRAMURAL EN DESARROLLO DEL CONVENIO EQUIPO MAS BIENESTAR EN SU HOGAR DE LA SUBRED INTEGRADA DE SERVICIOS DE SALUD NORTE",
    expectedTier: "excluded",
    note: "Headsets and AV consumables for outreach activities.",
    scopeType: "equipment",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "Servicio de horas de consultoría para configuración y ajuste de servicios necesarios para la operación de la herramienta; soporte técnico y atención de incidentes al Sistema de Gestión Documental Papi",
    expectedTier: "excluded",
    note: "Hourly consulting plus helpdesk on software already in production — not equipment, not a build.",
    scopeType: "services",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "CONTRATAR LA PRESTACION DE SERVICIOS PARA EJECUTAR ACTIVIDADES E INTERVENCIONES COLECTIVAS DIRIGIDO A PROMOVEER EL BIENESTAR INTEGRAL DE NIÑOS NIÑAS ADOLESCENTES JOVENES Y ADULTOS DE LAS COMUNICADES I",
    expectedTier: "excluded",
    note: "Collective social-welfare program delivered by staff; no goods or works.",
    scopeType: "services",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "IMPLEMENTACIÓN DE UN SISTEMA INTEGRAL DE BOMBEO CENTRALIZADO Y RECUPERACIÓN DE PRODUCTO PARA LAS LÍNEAS DE PRODUCTO DE LA FÁBRICA DE LICORES Y ALCOHOLES DE ANTIOQUIA EICE",
    expectedTier: "excluded",
    note: "A state liquor monopoly's own production plant. Anchored on 'fábrica de licores', NOT on 'bombeo' — 'CONSTRUCCIÓN DE PLANTA DE BOMBEO' is on the user's keep list.",
    scopeType: "equipment_services",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "Proveer el acceso a los servicios para la consulta en listas restrictivas y de control conforme a la normatividad aplicable al FNG mediante la consulta web y de integración con los aplicativos del FNG",
    expectedTier: "excluded",
    note: "Compliance-screening web data subscription, sold by access.",
    scopeType: "services",
    country: "Colombia",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN PLANTA POTABILIZADORA, DE LA PRESA TUNAL II DURANGO, DURANGO.",
    expectedTier: "significant",
    note: "2026-09-08, user: 大型项目改成中型. The bare 'presa' entry in MAJOR_PROJECT_KEYWORDS was forcing flagship, but the dam is the water source here, not the build. Significant (not standard) because the potabilization plant itself is real infrastructure the user keeps.",
    scopeType: "works",
    country: "Mexico",
  },
  {
    title: "CONSTRUCCIÓN DE TANQUES, DISTRIBUCIÓN Y ALCANTARILLADO, M. COMPOSTELA, NAYARIT",
    expectedTier: "excluded",
    note: "2026-09-08. The user first listed this under 大型项目改成常规, but the 2026-09-07 municipal-network rules already exclude it outright (it hits 'alcantarillado', 'tanque de almacenamiento' and 'línea de conducción' — the 水厂要、周边管网不要 principle). Excluded is stricter than standard, so it was left excluded and put back to the user, who confirmed: 可以排除. The row showing as 大型 in admin is a pre-2026-09-07 stored tier; npm run reclassify:tenders realigns it. Fixture exists so a future carve-out to any of those three patterns can't silently re-admit this shape.",
    scopeType: "works",
    country: "Mexico",
    estimatedValue: 3_000_000,
    currency: "USD",
  },
  {
    title: "IA-N-188-226 SERVICIO DE MASTOGRAFIAS Y ULTRASONIDO MAMARIO UNIDAD MOVIL",
    expectedTier: "excluded",
    note: "2026-09-11 round. Outsourced diagnostic imaging bought as a service. Anchored on the service/study wording, not on 'unidad móvil' — a mobile unit can be a real vehicle purchase, which stays on the keep list.",
    scopeType: "services",
    country: "Mexico",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "\"ESTUDIOS PROYECTO CONSTRUCCIÓN Y EQUIPO PARA POZO HGZ TULA Y UMF 37 HIDALGO",
    expectedTier: "excluded",
    note: "2026-09-11 round. 'Estudios y proyectos' is a design-and-engineering package, not the build. Deliberately narrower than a leading-'estudios' rule: that would also have excluded the Progreso port study the user put at 常规 on 2026-09-07 — the regression suite caught it. The leading stray quote is real, hence the \\W* in the pattern.",
    scopeType: "works",
    country: "Mexico",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE RETORNO TIPO \"HERRADURA\"",
    expectedTier: "excluded",
    note: "2026-09-11 round. A single highway U-turn lane — same small-scale roadworks class as the community buildings.",
    scopeType: "works",
    country: "Mexico",
    estimatedValue: 2_000_000,
    currency: "USD",
  },
  // --- 2026-09-11 Colombia round. Real titles from the first import after
  // the modalidad gate opened Colombia up: 155 of the 180 kept rows were
  // kept on value alone, so these are what the content rules had to learn. ---
  {
    title: "PRESTAR LOS SERVICIOS MÉDICO-VETERINARIOS PARA LA ATENCIÓN DE CANINOS Y FELINOS; MEDIANTE JORNADAS DE ESTERILIZACIÓN",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. Veterinary field service.",
    country: "Colombia",
    scopeType: "services",
    estimatedValue: 1_200_000,
    currency: "USD",
  },
  {
    title: "ADQUISICIÓN DE EQUIPO DE ESTERILIZACIÓN DE INSTRUMENTAL QUIRÚRGICO PARA EL HOSPITAL DEPARTAMENTAL",
    expectedTier: "standard",
    note: "Guards the veterinary rule: 'esterilización' also describes sterilizing surgical instruments, which is real hospital equipment spend. Excluding on the bare word would have taken this with it. Lands in significant on the Colombia value band, as every kept row at this amount does; what it pins is that it is kept at all. 2026-09-12 — $1.2M sits in the new 常规 band (800k–3M); 中型 starts at $3M.",
    country: "Colombia",
    scopeType: "equipment",
    estimatedValue: 1_200_000,
    currency: "USD",
  },
  {
    title: "CONTRATAR A UN INTERMEDIARIO DE SEGUROS; LEGALMENTE CONSTITUIDO EN COLOMBIA; QUE REALICE LA INTERMEDIACIÓN EN LA CONTRATACIÓN DE LAS PÓLIZAS",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. A financial intermediary's commission.",
    country: "Colombia",
    scopeType: "services",
    estimatedValue: 1_500_000,
    currency: "USD",
  },
  {
    title: "EJECUTAR ESTRATEGIAS DE REHABILITACIÓN Y REVEGETALIZACIÓN EN ÁREAS CON PRESENCIA DE ESPECIES PIONERAS COLONIZADORAS",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. Ecological revegetation.",
    country: "Colombia",
    scopeType: "services",
    estimatedValue: 6_000_000,
    currency: "USD",
  },
  {
    title: "ADECUACIÓN DEL CENTRO DE TRASLADO POR PROTECCIÓN (CTP) PARA EL FORTALECIMIENTO DE LA CONVIVENCIA Y SEGURIDAD CIUDADANA",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. Anchored on the full phrase — the bare acronym CTP collides with too much else.",
    country: "Colombia",
    scopeType: "works",
    estimatedValue: 1_100_000,
    currency: "USD",
  },
  {
    title: "IMPLEMENTACIÓN DE ACCIONES PARA MEJORAS EN INFRAESTRUCTURA Y DOTACIÓN DE LAS INSTITUCIONES EDUCATIVAS ESCOLARES",
    expectedTier: "excluded",
    note: "Why the school rule was widened on 2026-09-11: Colombia says 'institución educativa' where Mexico says 'escuela', and frames it as mejoras/dotación rather than construcción.",
    country: "Colombia",
    scopeType: "works",
    estimatedValue: 1_300_000,
    currency: "USD",
  },
  {
    title: "IMPLEMENTACIÓN DE SISTEMAS DE ENERGÍA FOTOVOLTAICA EN INSTITUCIONES EDUCATIVAS DEL MUNICIPIO DE TAME; DEPARTAMENTO DE ARAUCA",
    expectedTier: "standard",
    note: "The is-vs-where line the school rule deliberately draws, now on the Colombian wording: this is a solar installation that happens to sit AT schools ('en'), not a school being built or fitted out ('de'). Flagged to the user as the one arguable case in this round. 2026-09-12 — $1.4M sits in the new 常规 band (800k–3M).",
    country: "Colombia",
    scopeType: "works",
    estimatedValue: 1_400_000,
    currency: "USD",
  },
  {
    title: "CONSTRUCCION DE VIVIENDA DE INTERES PRIORITARIO; VIP; VIVIENDA BIFAMILIAR EN EL MUNICIPIO DE SALAMINA",
    expectedTier: "standard",
    note: "User decided 不排除 in the 2026-09-11 Colombia round — social housing is real construction. Pinned so a later housing exclusion cannot take it silently, which is what this fixture guards and which still holds. Tier moved significant -> standard on 2026-09-18 with the rest of the sub-$3M band: $1.6M is a real project and a small one, and calling it 中型 was the same overstatement the user caught on a $973,907 sports court.",
    country: "Colombia",
    scopeType: "works",
    estimatedValue: 1_600_000,
    currency: "USD",
  },
  // --- 2026-09-11, second round. The user reviewed the full kept list for
  // both countries; these pin the rules that came out of it, and — more
  // importantly — the near misses each one had to avoid. ---
  {
    title: "DESARROLLAR EL PROCESO DE SELECCIÓN PARA LA PROVISIÓN DEFINITIVA EN LA MODALIDAD DE INGRESO DE LOS EMPLEOS VACANTES DEL MUNICIPIO",
    expectedTier: "excluded",
    note: "Civil-service recruitment, and at $9.8M it was sitting at flagship.",
    country: "Colombia", scopeType: "services", estimatedValue: 40_000_000_000, currency: "COP",
  },
  {
    title: "FORTALECIMIENTO DE PEQUEÑOS Y MEDIANOS PRODUCTORES",
    expectedTier: "excluded",
    note: "Capacity-building programme. The rule only fires on a LEADING 'fortalecimiento'.",
    country: "Colombia", scopeType: "services", estimatedValue: 26_000_000_000, currency: "COP",
  },
  {
    title: "FORTALECIMIENTO DE LA INFRAESTRUCTURA VIAL DEL MUNICIPIO DE SOACHA",
    expectedTier: "significant",
    note: "Guards the leading-fortalecimiento rule: the same word introduces real roadworks, which is why it carries a lookahead for the infrastructure nouns. flagship -> significant on 2026-09-18: COP 26bn is ~$8.28M, inside the new $5M-$10M band. The guard is that this is NOT excluded, which still holds.（2026-09-18 起：常规 $1M–$5M、中型 $5M–$10M、大型 $10M+；巴西下限 $2M）",
    country: "Colombia", scopeType: "works", estimatedValue: 26_000_000_000, currency: "COP",
  },
  {
    title: "ADQUISICIÓN DE VEHÍCULO TIPO VAN UNIFORMADA CON DESTINO A LA ESTACION DE POLICIA NOBSA Y FORTALECIMIENTO DEL SISTEMA DE VIDEOVIGILANCIA",
    expectedTier: "excluded",
    note: "Second guard on the same rule — 'fortalecimiento' trailing a real equipment purchase the user keeps. Plural-less 'VEHÍCULO' here is deliberate too: this one is a marked van with a CCTV package, not a bare single-car buy, and it survives because the title does not start with 'adquisición de vehículo'. 2026-09-12 — 2.4B COP ≈ $764k, now under the $800,000 floor.",
    country: "Colombia", scopeType: "equipment", estimatedValue: 2_400_000_000, currency: "COP",
  },
  {
    title: "PRESTAR LOS SERVICIOS DE VIGILANCIA Y SEGURIDAD PRIVADA, COMPRENDIDOS POR VIGILANCIA FÍSICA, SERVICIO DE ESCOLTA, MONITOREO",
    expectedTier: "excluded",
    note: "Outsourced guards. Was kept by the CCTV equipment rule.",
    country: "Colombia", scopeType: "services", estimatedValue: 2_200_000_000, currency: "COP",
  },
  {
    title: "CONSTRUCCIÓN DE CENTRO DE ALTO RENDIMIENTO DEPORTIVO EN LA CIUDAD DE MONTERÍA; DEPARTAMENTO DE CÓRDOBA; FASE II",
    expectedTier: "significant",
    note: "The row that produced the municipal-amenity value exception (user's call, 2026-09-11). Real value, COP 28,037,383,178 ≈ USD 8.9M — a structural works contract at a scale a foreign contractor bids on, which the flat amenity rule was excluding alongside a USD 2.5M skating rink. The three fixtures below are its guards: the exception must not widen the class. flagship -> significant on 2026-09-18 ($8.9M is inside the new $5M-$10M band). This one nearly broke silently: the exception read FLAGSHIP_VALUE_USD, so raising that band to $10M would have put this row back in the excluded pile and reversed the 2026-09-11 decision as a side effect. It now has its own constant, LARGE_WORKS_BUILD_USD, still $6,000,000.",
    country: "Colombia", scopeType: "works", estimatedValue: 28_037_383_178, currency: "COP",
  },
  {
    title: "CONSTRUCCIÓN DEL PARQUE ECOLÓGICO DE LOS DEPORTES DEL MUNICIPIO DE SOGAMOSO PARQUE RECREACIONAL DEL SUR DEPARTAMENTO DE BOYACA",
    expectedTier: "excluded",
    note: "The near-miss that pins the floor. Real row from the same reviewed export, COP 14,166,534,845 ≈ USD 4.5M — just under FLAGSHIP_VALUE_USD, so it stays excluded. If the floor is ever lowered this fixture is what catches it.",
    country: "Colombia", scopeType: "works", estimatedValue: 14_166_534_845, currency: "COP",
  },
  {
    title: "CONSTRUCCION DE PISTA DE PATINAJE - MUNICIPIO DE ARACATACA - DEPARTAMENTO DEL MAGDALENA",
    expectedTier: "excluded",
    note: "Real row, COP 7,948,700,039 ≈ USD 2.5M. The small municipal amenity the class is actually for — unaffected by the exception.",
    country: "Colombia", scopeType: "works", estimatedValue: 7_948_700_039, currency: "COP",
  },
  {
    title: "CONSTRUCCIÓN DE CENTRO DE ALTO RENDIMIENTO DEPORTIVO EN LA CIUDAD DE MONTERÍA; DEPARTAMENTO DE CÓRDOBA; FASE II",
    expectedTier: "excluded",
    note: "Same real title and real value as the flagship fixture above, with only scopeType varied to 'services' — the real row is 'works'. Deliberately synthetic in that one field, to pin the scopeType half of isLargeAmenityBuild(): running or programming an amenity is the human/social class the exclusion is for however large the budget, and only construction gets the exception.",
    country: "Colombia", scopeType: "services", estimatedValue: 28_037_383_178, currency: "COP",
  },
  {
    title: "OTORGAR EN CONCESIÓN, LA OPERACIÓN Y EXPLOTACIÓN DE LAS ÁREAS QUE COMPONEN LA ESTRUCTURA FÍSICA DEL CENTRO DE ATENCION AL VISITANTE",
    expectedTier: "excluded",
    note: "The state leasing out an asset it already owns, not buying anything.",
    country: "Colombia", scopeType: "services",
  },
  {
    title: "CONCESIÓN PARA LA CONSTRUCCIÓN, OPERACIÓN Y MANTENIMIENTO DE LA DOBLE CALZADA BUCARAMANGA - PAMPLONA",
    expectedTier: "flagship",
    note: "Guards the concession rule: a build-and-operate highway concession is exactly what this platform exists to surface, which is why that rule anchors on 'otorgar en concesión ... explotación' and not on the word concesión. It also pins the maintenance carve-out added the same day: 'construcción, operación y mantenimiento' is the standard naming of a DBOM road concession, and the bare mantenimiento catch-all was excluding every one of them.",
    country: "Colombia", scopeType: "works", estimatedValue: 900_000_000_000, currency: "COP",
  },
  {
    title: "ADMINISTRACIÓN, OPERACIÓN Y MANTENIMIENTO DEL SISTEMA DE ACUEDUCTO Y ALCANTARILLADO MUNICIPAL",
    expectedTier: "excluded",
    note: "Guards the concession carve-out from the other side: a pure O&M contract names no construction and no concession, so it stays excluded — which is the 2026-09-04 decision the maintenance rule exists to enforce.",
    country: "Colombia", scopeType: "services", estimatedValue: 40_000_000_000, currency: "COP",
  },
  {
    title: "MANTENIMIENTO Y REHABILITACIÓN DE LA VÍA TERCIARIA DEL MUNICIPIO DE GUATAVITA",
    expectedTier: "excluded",
    note: "Second guard: a build verb alone must not reopen the rule. Without the concession framing this is still routine road upkeep.",
    country: "Colombia", scopeType: "works", estimatedValue: 8_000_000_000, currency: "COP",
  },
  {
    title: "IMPLEMENTACIÓN DE ACCIONES DE RESTAURACIÓN Y REHABILITACIÓN ECOLÓGICA PARA LA PRESERVACIÓN DE LOS ECOSISTEMAS",
    expectedTier: "excluded",
    note: "Why the ecological rule stopped requiring the two words to be adjacent — a second noun sits between them here.",
    country: "Colombia", scopeType: "services", estimatedValue: 108_000_000_000, currency: "COP",
  },
  {
    title: "Centro de desarrollo Infantil",
    expectedTier: "excluded",
    note: "Colombia's wording for a daycare, added under the user's existing childcare decision.",
    country: "Colombia", scopeType: "works", estimatedValue: 17_000_000_000, currency: "COP",
  },
  {
    title: "SEGUIMIENTO Y CONTROL DE LOS TRABAJOS DE RECONSTRUCCIÓN LA ZONA SUR (PAQ. 1)",
    expectedTier: "excluded",
    note: "Supervision of someone else's build — 5 real rows in the 2026-09-11 Mexico list.",
    country: "Mexico", scopeType: "services",
  },
  {
    title: "CONSTRUCCIÓN PUENTE PEATONAL ESTACIÓN 3 SIST.INTERCONECTADO ELECTROMOVILIDAD L-5",
    expectedTier: "excluded",
    note: "User excluded pedestrian bridges outright (2026-09-11). The bridge rule already refused to PROMOTE them; the construcción whitelist was still keeping them.",
    country: "Mexico", scopeType: "works",
  },
  {
    title: "ADQUISICIÓN DE UN VEHICULO TIPO PICK UP, PATRONATO",
    expectedTier: "excluded",
    note: "The 单台下限 the user asked for: a one-car purchase.",
    country: "Mexico", scopeType: "equipment",
  },
  {
    title: "ADQUISICIÓN DE VEHÍCULOS TIPO SEDÁN PARA LOS PROGRAMAS SSYRA Y SNSP SANAS 2026",
    expectedTier: "standard",
    note: "Guards the single-vehicle floor: a fleet buy stays in, at the low priority the user set for vehicles.",
    country: "Mexico", scopeType: "equipment",
  },
  {
    title: "ADQS. DE 22 VEHS. CISTERNA CAP. 10,000 LTS. PARA TURBOCINA",
    expectedTier: "standard",
    note: "Second guard on the same floor — an abbreviated, numbered fleet buy.",
    country: "Mexico", scopeType: "equipment",
  },
  {
    title: "SERVICIOS TECNOLÓGICOS DE GEOLOCALIZACIÓN Y SOPORTE EN CIBERSEGURIDAD",
    expectedTier: "standard",
    note: "User decided 保留 in this round. Pinned so a later services sweep cannot take it silently.",
    country: "Mexico", scopeType: "services",
  },
  // --- 2026-09-12, second exclusion review by the user ----------------------
  {
    title: "ADQUISICIÓN DE 01 VEHÍCULO TIPO TODO TERRENO 4X4",
    expectedTier: "excluded",
    note: "User: 1台车. One unit — the stated count is what separates it from a fleet, since the generic noun 'vehículo' is the same either way.",
    country: "Mexico", scopeType: "equipment",
  },
  {
    title: "ADQUISICIÓN DE 15 VEHÍCULOS TIPO AMBULANCIA PARA LA SECRETARÍA DE SALUD",
    expectedTier: "standard",
    note: "The guard on the row above: \\b0?1\\b must not read '15' as a single unit. A fleet order stays in, at the low priority vehicles were given 2026-09-06.",
    country: "Mexico", scopeType: "equipment",
  },
  {
    title: "REHABILITACIÓN DE CAJA COLECTORA, CONSTRUCCIÓN DE CARCAMO DE REBOMBEO Y TANQUE DE REGULACION",
    expectedTier: "excluded",
    note: "User: 这类项目太多了. Components of an existing municipal water network, not a water system.",
    country: "Mexico", scopeType: "works",
  },
  {
    title: "CONSTRUCCION TANQUES SUPERFICIALES, ZACUALPAN, ESTADO DE NAYARIT",
    expectedTier: "excluded",
    note: "Same class as the row above — surface storage tanks for a municipality.",
    country: "Mexico", scopeType: "works",
  },
  {
    title: "MEJORAMIENTO DE LOS SERVICIOS DE APOYO AL DESARROLLO PRODUCTIVO EN LAS CADENAS PRODUCTIVAS DE PAPA Y MAÍZ DISTRITO DE PULLO DE LA PROVINCIA DE PARINACOCHAS DEL DEPARTAMENTO DE AYACUCHO",
    expectedTier: "excluded",
    note: "User: 农业？ Peru Invierte.pe extension services for potato and maize farmers. The 'MEJORAMIENTO DE LOS SERVICIOS DE' opener is on every Invierte.pe project and cannot be the signal; 'cadenas productivas' is.",
    country: "Peru", scopeType: "works",
  },
  // --- Two real open Colombia tenders from the 2026-09-12 exclusion export --
  // Both were excluded on the word "mantenimiento" sitting at the end of a
  // scope list whose real object is new work. See NEW_BUILD_OR_PURCHASE.
  {
    title: "OBRAS DE INFRAESTRUCTURA PARA LA CONSTRUCCION, RECONSTRUCCION, REHABILITACION, MEJORAMIENTO, CONSERVACION Y/O MANTENIMIENTO DE LAS OBRAS CIVILES MARITIMAS Y FLUVIALES O ESTRUCTURAS HIDRÁULICAS MARITIMAS O FLUVIALES DEL TAJAMAR OCCIDENTA UBICADO EN EL DISTRITO INDUSTRIAL, ESPECIAL Y PORTUARIO DE BARRANQUILLA.",
    expectedTier: "flagship",
    note: "LP-015-2026, COP 380,650,345,500 (~USD 121M). A port breakwater programme excluded on its last two words — the single most expensive thing the rules have been caught throwing away.",
    country: "Colombia", scopeType: "works", estimatedValue: 380650345500, currency: "COP",
  },
  {
    title: "ADQUISICION E INSTALACION DE DISPOSITIVOS Y EQUIPOS DE CONECTIVIDAD PARA EL MEJORAMIENTO, MANTENIMIENTO Y AMPLIACION DEL SISTEMA DE CIRCUITO CERRADO DE TELEVISION (CCTV) Y DEL SISTEMA INTEGRADO DE EMERGENCIAS SIES 123, OPERADO Y MONITOREADO POR LA POLICIA NACIONAL DEL DEPARTAMENTO DE RISARALDA",
    expectedTier: "standard",
    note: "STICS-LP-009-2026, COP 3,249,120,313 (~USD 1.0M); raised to COP 3.35bn (~$1.02M) at COP 3289 (2026-11-13), when the real amount fell just under the $1M floor, and to COP 3.55bn (~$1.016M) at COP 3493 (2026-12-01) for the same reason. A real CCTV/SIES buildout — adquisición e instalación, with the upkeep word in the middle of the scope.",
    country: "Colombia", scopeType: "equipment", estimatedValue: 3550000000, currency: "COP",
  },
  {
    title: "MANTENIMIENTO Y REHABILITACIÓN DE LA VÍA TERCIARIA DEL MUNICIPIO DE GUADUAS",
    expectedTier: "excluded",
    note: "The guard on the two above. Relaxing the maintenance exception to BUILD_OBJECT (which includes rehabilitación) was tried first and let this through — routine road upkeep, which is what the rule exists for.",
    country: "Colombia", scopeType: "works",
  },
  // --- Four real open INFOTEC procedures the user found missing 2026-09-12 --
  // All four are on Compras MX right now and all four were excluded: the rows
  // carry no value, Mexico is in UNDISCLOSED_VALUE_IS_NOT_A_KEEP_SIGNAL, and
  // not one of them said "ciberseguridad" or the singular "centro de datos" —
  // the only two ICT terms that could have rescued them.
  //
  // All four are kept now, and all four are pinned here rather than trusted
  // to the keyword list: the whole failure was that an ICT term nobody had
  // thought to write down silently cost four live opportunities, and a
  // keyword list cannot tell you what is missing from it. A fixture can.
  {
    title: "SERVICIO INTEGRAL DE SEGURIDAD PARA DATOS CRÍTICOS Y CUENTAS PRIVILEGIADAS",
    expectedTier: "standard",
    note: "LA-55-91M-05591M001-N-25-2026. Privileged access management — kept by 'cuentas privilegiadas', at the same tier as any other cybersecurity service (OVERRIDE_NOT_FLAGSHIP).",
    country: "Mexico", scopeType: "services",
  },
  {
    title: "SERVICIO INTEGRAL DE PROTECCIÓN CONTRA AMENAZAS CIBERNÉTICAS",
    expectedTier: "standard",
    note: "LA-55-91M-05591M001-N-26-2026. Cybersecurity without the word ciberseguridad — the gap these two terms close.",
    country: "Mexico", scopeType: "services",
  },
  {
    title: "SERVICIO PARA EL FORTALECIMIENTO DE LOS CENTROS DE DATOS DE INFOTEC",
    expectedTier: "flagship",
    note: "LA-55-91M-05591M001-N-24-2026. Excluded on the plural alone before 2026-09-12 (the list said 'centro de datos'). Flagship confirmed by the user 2026-09-12 when asked whether the 2026-09-05 Modernización-datacenter precedent should demote an UPGRADE service too: it should not. A data centre is flagship here whether it is being built or strengthened.",
    country: "Mexico", scopeType: "services",
  },
  {
    title: "SERVICIO INTEGRAL DE PROTECCIÓN DE LA INFORMACIÓN Y GESTIÓN DE RIESGOS",
    expectedTier: "standard",
    note: "LA-55-91M-05591M001-N-27-2026. Held out on the first pass on the theory that 'protección de la información' also names archival/privacy work; the user confirmed all four are live on Compras MX and wants all four kept, and the theory cost nothing to test — adding the term flips none of the other fixtures here.",
    country: "Mexico", scopeType: "services",
  },
  {
    title: "RECONSTRUCCIÓN DEL PALACIO MUNICIPAL, GUEVEA DE HUMBOLDT, OAXACA",
    expectedTier: "standard",
    note: "User decided 保留 in this round, unlike the other small municipal buildings.",
    country: "Mexico", scopeType: "works",
  },
  // --- Peru's first real import (2026-09-11, 8620 OECE records) ------------
  // Every title below is verbatim from that run's kept/excluded export.
  {
    title: "ADQUISION DE DIESEL B5 S50 PARA EL PROYECTO MEJORAMIENTO DE LA TRANSITABILIDAD VEHICULAR DE LA CARRETERA PAUCARTAMBO",
    expectedTier: "excluded",
    note: "purchaseSubject(): the contract is for diesel. Before the cut, 'carretera' in the project name matched the bare works whitelist and this came in as a road project. No estimatedValue on purpose — with the project name gone there is no flagship-industry match left, so this also pins the Peru undisclosed-value gate.",
    country: "Peru", scopeType: "equipment",
  },
  {
    title: "ADQUISICION DE DIVERSOS MUEBLES DE MELAMINE Y OTROS SEGÚN EE.TT. PARA LA OBRA CONSTRUCCION INFRAESTRUCTURA DEPORTIVA",
    expectedTier: "excluded",
    note: "Same cut through the other connector ('para la obra'). Melamine furniture, named after the works it furnishes.",
    country: "Peru", scopeType: "equipment",
  },
  {
    title: "SERVICIO DE ALQUILER DE EXCAVADORA SOBRE ORUGA SEGUN REQUERIMIENTO Y TERMINOS DE REFERENCIA, PARA EL PROYECTO MEJORAMIENTO DE LA CARRETERA",
    expectedTier: "excluded",
    note: "Equipment RENTAL for someone else's road project — the third supply head purchaseSubject() recognises.",
    country: "Peru", scopeType: "services",
  },
  {
    title: "CONTRATACIÓN PARA EJECUCIÓN DE LA OBRA: MEJORAMIENTO DE LA CARRETERA DEPARTAMENTAL EMP. PE-3N",
    expectedTier: "flagship",
    note: "The guard on purchaseSubject(): this title's head is CONTRATACIÓN, not a purchase, so 'obra' being a connector word must NOT cut it. A real departmental highway from the same run.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 170_000_000, currency: "PEN",
  },
  {
    title: "ADQUISICIÓN DE EQUIPAMIENTO MEDICO DE ESPECIALIDADES SEGÚN REQUERIMIENTO PARA EL PROYECTO MEJORAMIENTO DEL SERVICIO DE SALUD",
    expectedTier: "significant",
    note: "The other side of the guard: the cut fires, and the row still promotes — because what is left, 'EQUIPAMIENTO MEDICO', is itself a flagship industry. The rule removes borrowed signal, not real signal. 2026-09-12 — 20M PEN ≈ $5.97M, just under the new $6M 大型 line. Kept as a fixture precisely because it is the case that killed the first draft of the construction-input rule: 'PARA EL PROYECTO' is not evidence that goods are a materials order.",
    country: "Peru", scopeType: "equipment", governmentLevel: "state", estimatedValue: 20_000_000, currency: "PEN",
  },
  {
    title: "CONTRATACIÓN DE SERVICIO DE TÉCNICAS EN ENFERMERÍA PARA LOS DIFERENTES SERVICIOS DEL CENTRO DE SALUD LA OROYA",
    expectedTier: "excluded",
    note: "Peru undisclosed-value gate: nursing-agency staffing, tagged healthcare, no amount. 571 of 1295 kept rows were this shape before the gate covered Peru.",
    country: "Peru", scopeType: "services",
  },
  {
    title: "ADQUISICION DE PUERTAS DE MADERA INCLUYE ACCESORIOS E INSTALACION SEGÚN REQUERIMIENTO Y ESPECIFICACIONES TECNICAS",
    expectedTier: "excluded",
    note: "Same gate, no 'para el proyecto' involved — wooden doors with no amount.",
    country: "Peru", scopeType: "equipment",
  },
  {
    title: "SUMINISTRO DE MEDICAMENTOS NO PNUME - INMUNOGLOBULINA HUMANA NORMAL 5g/100 mL INY 100 mL",
    expectedTier: "excluded",
    note: "The /\\b5g\\b/ telecom pattern was matching a gram dosage and rescuing drug supply as an include-override. Guarded in both relevance.ts and industry.ts.",
    country: "Peru", scopeType: "equipment",
  },
  {
    title: "EJECUCION DE LA OBRA AMPLIACION DEL SERVICIO DE PRÁCTICA DEPORTIVA Y/O RECREATIVA EN COMPLEJO DEPORTIVO MULTIUSOS",
    expectedTier: "excluded",
    note: "'complejo deportivo' / 'práctica deportiva' joined MUNICIPAL_AMENITY_KEYWORDS. Value is under the class's ≥$5M works exception, so the exception is not what decides this one.",
    country: "Peru", scopeType: "works", estimatedValue: 4_000_000, currency: "PEN",
  },
  {
    title: "CONTRATACION DE LA EJECUCION DE LA IOARR: RENOVACION DE PUENTE; EN EL(LA) SAN MIGUEL EN LA LOCALIDAD SAN MIGUEL",
    expectedTier: "excluded",
    note: "PERU_MARGINAL_INVESTMENT, the user's call on 2026-09-11 ('IOARR 且无金额 → 排除'). A village footbridge replacement that was flagship on the word 'puente' alone.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACIÓN PARA LA EJECUCION DE LA IOAAR: RENOVACION DE PUENTE; EN EL(LA) CAMINO VECINAL RUTA LA MORADA",
    expectedTier: "excluded",
    note: "Same rule through the clerical misspelling 'IOAAR', which is as common as the official 'IOARR' in real SEACE titles.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACION DE LA EJECUCION DE LA IOARR: RENOVACION DE PUENTE EN LA RUTA NACIONAL PE-5N",
    expectedTier: "flagship",
    note: "The other half of that call — 有金额的照常按门槛judge. An IOARR that publishes a real amount is judged on it, because some genuinely run to several million.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 42_000_000, currency: "PEN",
  },
  // --- ProInversión Obras por Impuestos (2026-09-11 export) ----------------
  {
    title: "MEJORAMIENTO Y AMPLIACION DE LOS SERVICIOS DE SALUD EN EL HOSPITAL II-E LAMAS DISTRITO DE LAMAS - PROVINCIA DE LAMAS - DEPARTAMENTO DE SAN MARTIN",
    expectedTier: "flagship",
    note: "The largest row in the first OxI export (S/305,207,991 ≈ $91.1M) and it was EXCLUDED as routine health-services procurement: Invierte.pe names every public investment 'MEJORAMIENTO DEL SERVICIO DE <public service>', so a hospital BUILDING project reads as outsourced staffing to a bare 'servicios de salud en' pattern. That half of the pattern now requires prestación/contratación framing.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 305_207_991, currency: "PEN",
  },
  {
    title: "CONTRATACIÓN DE LA PRESTACIÓN DE SERVICIOS DE SALUD EN CONSULTA EXTERNA PARA ASEGURADOS",
    expectedTier: "excluded",
    note: "The other side of that narrowing — what the rule was always for, outsourced service DELIVERY, must still be excluded.",
    country: "Peru", scopeType: "services", estimatedValue: 20_000_000, currency: "PEN",
  },
  {
    title: "CREACION DEL SERVICIO DE AGUA POTABLE RURAL Y CREACION DEL SERVICIO DE ALCANTARILLADO U OTRAS FORMAS DE DISPOSICIÓN SANITARIA DE EXCRETAS EN 28 CENTROS POBLADOS DE LA CUENCA DEL RIO MOMON DISTRITO DE PUNCHANA DE LA PROVINCIA DE MAYNAS DEL DEPARTAMENTO DE LORETO",
    expectedTier: "flagship",
    note: "WATER_NETWORK_KEYWORDS' value exception, the user's call on 2026-09-11 (保留). S/139,742,000 ≈ $41.7M, the second-largest row in the first OxI export — a whole greenfield system for 28 settlements, excluded until now on the word 'alcantarillado' alone.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 139_742_000, currency: "PEN",
  },
  {
    title: "CREACION DEL SISTEMA DE AGUA POTABLE, ALCANTARILLADO Y PLANTA DE TRATAMIENTO DE AGUA RESIDUAL (PTAR) DE LOS CENTROS URBANOS ALEDAÑOS A LA AV. LA MARINA, DISTRITO DE YARINACOCHA",
    expectedTier: "flagship",
    note: "Second real row of the same shape, this one naming the treatment plant outright.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal", estimatedValue: 84_118_500, currency: "PEN",
  },
  {
    title: "CONSTRUCCIÓN DE LÍNEA DE CONDUCCIÓN PARA EL SISTEMA DE AGUA POTABLE DEL CENTRO POBLADO",
    expectedTier: "excluded",
    note: "The exception must not swallow the rule. A real Peru row at ~$550k — a water main, which is exactly what the user's 2026-09-07 'networks out, plants in' call excludes — stays out because it is nowhere near the $5M works threshold.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal", estimatedValue: 1_845_000, currency: "PEN",
  },
  {
    title: "EJECUCIÓN DEL MANUAL DE OPERACIÓN Y MANTENIMIENTO DE LA PLANTA DE TRATAMIENTO DE AGUA POTABLE Y LA PLANTA DE TRATAMIENTO DE AGUAS RESIDUALES DE LA CIUDAD DE HUARMEY",
    expectedTier: "excluded",
    note: "The fifth large 'alcantarillado'-family row in that export: an O&M manual for an existing plant at $3.35M. Below the threshold AND maintenance-only — it must stay excluded on either count.",
    country: "Peru", scopeType: "services", governmentLevel: "municipal", estimatedValue: 11_222_500, currency: "PEN",
  },
  // ---- 2026-09-11: the user asked why the platform held ONE electricity
  // project while CFE plainly had open ones. Root cause: every CFE tender
  // reaches us through DOF, DOF publishes no value at all, Mexico is in
  // UNDISCLOSED_VALUE_IS_NOT_A_KEEP_SIGNAL, and FLAGSHIP_INDUSTRY_KEYWORDS
  // had no grid vocabulary — so `power` was tagged and then dropped. Every
  // title below is a real CFE convocatoria the user found published. ----
  {
    title:
      "Suministro, instalación y puesta en servicio de reguladores automáticos de tensión para las centrales generadoras de la RGVM",
    expectedTier: "standard",
    note: "CFE-0001-CAAAT-0127-2024, real DOF convocatoria. Kept on 'centrales generadoras'. Was excluded purely for having no value — DOF never publishes one.",
    country: "Mexico", scopeType: "services", governmentLevel: "public_company",
  },
  {
    title:
      "IMPLEMENTACION DE UNIDAD TERMINAL REMOTA REDUNDANTE PARA EL ENLACE DEL SISTEMA DE CONTROL DISTRIBUIDO DE LA CENTRAL CICLO COMBINADO POZA RICA Y EL CENTRO NACIONAL DE CONTROL DE ENERGIA",
    expectedTier: "standard",
    note: "CFE-MSC-CFE-0929-CSAAA-0007-2026, open on CFE's micrositio. 'CENTRAL CICLO COMBINADO' drops the 'de', which is why that word is optional in the pattern.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "public_company",
  },
  {
    title: "LÍNEA DE TRANSMISIÓN 400 KV Y SUBESTACIÓN ELÉCTRICA ZONA NORTE",
    expectedTier: "standard",
    note: "The grid vocabulary that carried no signal at all before — subestación, línea de transmisión, a stated kV. Deliberately phrased with NO construcción/ampliación verb: with one it is kept by INCLUDE_OVERRIDE and proves nothing about these patterns.",
    country: "Mexico", scopeType: "works", governmentLevel: "public_company",
  },
  {
    title: "MATERIALES PROFAUNA PARA SUBESTACIONES",
    expectedTier: "excluded",
    note: "The other side of it. A box of materials delivered TO a substation is not grid work — and this one has no purchase verb for purchaseSubject() to cut on, so the materials rule has to recognise a title that opens with the goods.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "public_company",
  },
  {
    title: "QUERÉTARO.- CONSTRUCCIÓN DE OBRAS DE ELECTRIFICACIÓN (MANO DE OBRA Y SUMINISTRO DE MATERIALES) PROGRAMA CDI, TERCER PAQUETE MUNICIPIOS DE EZEQUIEL MONTES Y CADEREYTA",
    expectedTier: "standard",
    note: "Real CFE distribution build. 'mano de obra y suministro de materiales' is the standard phrasing for a full works contract — the contractor supplies both — and reading it as a consumables purchase excluded the tender even WITH a value, while the identical title without the parenthetical was kept.",
    country: "Mexico", scopeType: "works", governmentLevel: "public_company",
  },
  {
    title: "SERVICIO DE VIGILANCIA Y SEGURIDAD PARA LA SUBESTACIÓN",
    expectedTier: "excluded",
    note: "Guard duty at a substation must not ride in on the new grid vocabulary.",
    country: "Mexico", scopeType: "services", governmentLevel: "public_company",
  },
  {
    title: "MEJORAMIENTO DEL SERVICIO DE ENERGIA ELECTRICA EN LA LOCALIDAD DE SAN JUAN",
    expectedTier: "excluded",
    note: "Why 'electrificación' was deliberately left OUT of the new patterns: Invierte.pe names small household electrification programmes this way, and Peru would have flooded in behind the Mexican fix.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  // ---- 2026-09-11, second pass: the first real DOF pull for CFE kept 4 of
  // 33, and the user named the four scenarios still missing — 发电 / 输电 /
  // 配电 / 逆变器. One fixture per category, plus the guards each one needed.
  // Every Mexican title is a real CFE convocatoria or a real phrasing from
  // one; the Peru rows are the flood these patterns must not cause. ----
  {
    title:
      "Adquisición de Partes a Presión para Pared Frontal, Posterior, Laterales, Esquinas y Módulo de Economizador del Generador de Vapor de la Unidad 3 de la Central Termoeléctrica Pdte. Emilio Portes Gil",
    expectedTier: "standard",
    note: "Real, live on the site after the first DOF pull. Held by two independent terms (generador de vapor, central termoeléctrica) — a regression here means the whole 发电 block broke.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "public_company",
  },
  {
    title: "SUMINISTRO DE INTERRUPTORES DE POTENCIA 115 KV Y SECCIONADORES",
    expectedTier: "standard",
    note: "输电: substation switchgear. Neither term existed in any whitelist, and with DOF publishing no value these fell out for having no signal at all.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "public_company",
  },
  {
    title: "SUMINISTRO DE CELDAS DE MEDIA TENSIÓN Y CENTRO DE TRANSFORMACIÓN",
    expectedTier: "standard",
    note: "配电: distribution plant.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "public_company",
  },
  {
    title: "ADQUISICIÓN DE INVERSORES PARA PLANTA SOLAR",
    expectedTier: "standard",
    note: "逆变器, via the purchase-verb frame.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "public_company",
  },
  {
    title: "CONVOCATORIA A INVERSORES PARA EL PROYECTO",
    expectedTier: "excluded",
    note: "Why the inverter patterns are anchored and never bare: 'inversores' is also the ordinary Spanish word for INVESTORS, and a financing notice is not a tender.",
    country: "Mexico", scopeType: "services", governmentLevel: "public_company",
  },
  {
    title: "MANTENIMIENTO PREVENTIVO A TURBINAS DE GAS",
    expectedTier: "excluded",
    note: "The generation vocabulary must not rescue maintenance — the same line the 2026-09-04 transformer rule drew by requiring a purchase verb.",
    country: "Mexico", scopeType: "services", governmentLevel: "public_company",
  },
  {
    title: "AMPLIACION DE REDES DE DISTRIBUCION PRIMARIA Y SECUNDARIA EN EL CENTRO POBLADO",
    expectedTier: "excluded",
    note: "The reason every 配电 pattern demands an electrical qualifier: this is how Invierte.pe names small Peruvian rural distribution programmes, and a bare 'redes de distribución' would have flooded Peru behind a Mexican fix.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  // ---------------------------------------------------------------------
  // 2026-09-12 review. The user worked three live lists and named every row
  // that should not have been there, plus two tier complaints and a new set
  // of value bands. Each one is kept here so the next rule change has to
  // answer for it.
  // ---------------------------------------------------------------------
  {
    title: "DESARROLLAR EL PROCESO DE SELECCIÓN PARA LA PROVISIÓN DEFINITIVA EN LA MODALIDAD DE INGRESO DE LOS EMPLEOS VACANTES DEL SISTEMA DE CARRERA ESPECIAL DEL INSTITUTO NACIONAL DE MEDICINA LEGAL Y CIENCIAS FORENSES",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — a civil-service recruitment competition, not procurement. 医疗人员资质筛选类.",
    country: "Colombia", scopeType: "services", governmentLevel: "federal",
  },
  {
    title: "PAGO POR RESULTADOS - PROMOCIÓN DE EMPLEO",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — employment-promotion programme funding. 就业推动.",
    country: "Colombia", scopeType: "services", governmentLevel: "federal",
  },
  {
    title: "FIDUCIA PAGO POR RESULTADOS EMPLEO",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — the trust vehicle administering the same employment programme. 就业推动.",
    country: "Colombia", scopeType: "services", governmentLevel: "federal",
  },
  {
    title: "OTORGAR EN CONCESIÓN, LA OPERACIÓN Y EXPLOTACIÓN DE LAS ÁREAS QUE COMPONEN LA ESTRUCTURA FÍSICA DEL CENTRO DE ATENCION AL VISITANTE - CAV DEL JARDÍN BOTÁNICO",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — a concession to run a visitor centre, not a build. 特许经营权.",
    country: "Colombia", scopeType: "services", governmentLevel: "municipal",
  },
  {
    title: "Prestar los servicios para el desarrollo del diseño y aplicación de la prueba de conocimiento, competencias, aptitudes, habilidades y/o psicotécnica de la convocatoria 28 para los funcionarios de la Rama Judicial",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — designing and running civil-service exams. 咨询服务.",
    country: "Colombia", scopeType: "consulting", governmentLevel: "federal",
  },
  {
    title: "FORTALECIMIENTO ORGANIZACIONES SOCIALES E INSTANCIAS DE PARTICIPACION",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — capacity-building for community organisations.",
    country: "Colombia", scopeType: "services", governmentLevel: "municipal",
  },
  {
    title: "FORTALECIMIENTO EMPRESARIAL",
    expectedTier: "excluded",
    note: "Colombia, 2026-09-12 — small-business support programme.",
    country: "Colombia", scopeType: "services", governmentLevel: "municipal",
  },
  {
    title: "Adquisición de Tubería Lisa y Riflada para las Paredes de los Generadores de Vapor de la C.T. Puerto Libertad",
    expectedTier: "excluded",
    note: "CFE, 2026-09-12 — 管道不要. Boiler-wall tubing for a named power station: a pipe order that mentions a generator, not generation equipment. The exclusion has to beat the power whitelist, which is why CONSTRUCTION_INPUT_GOODS runs as an exclude.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal",
  },
  {
    title: "Adquisición de tubería y accesorios para el suministro de obra toma Laguna y la red contra incendio con destino a la Central Termoeléctrica Altamira.",
    expectedTier: "excluded",
    note: "CFE, 2026-09-12 — 管道不要. Names a thermoelectric plant and a works intake; still a pipe-and-fittings order.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal",
  },
  {
    title: "Adquisición de válvulas de Control del Generador de Vapor de la C.T. F.P.R.",
    expectedTier: "excluded",
    note: "CFE, 2026-09-12 — 阀门不要.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal",
  },
  {
    title: "ADQUISICIÓN DE BARRA DE ACERO CORRUGADO PARA LA OBRA: MEJORAMIENTO DEL SERVICIO DE TRANSITABILIDAD VIAL MEDIANTE EL PUENTE CARROZABLE CCENTABAMBA DE LOS DISTRITOS DE SIVIA Y AYNA",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — rebar for a named bridge works. The bridge in the title is what was promoting it; the contract is a steel order.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "ADQUISICIÓN DE MATERIAL GRANULAR PARA SUB-BASE TIPO B, PARA LA OBRA: MEJORAMIENTO DEL SERVICIO DE TRANSITABILIDAD VIAL INTERURBANA DE LA VIA VECINAL RUTA S/C EMP MO-518 (PUENTE CANILAY) PE-36 A, DISTRITO DE TORATA",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — sub-base aggregate for a named road works.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACIÓN DE CONSULTORÍA DE OBRA PARA EL SUPERVISOR DE LA EJECUCION DE LA OBRA: CREACION DEL SERVICIO DE MOVILIDAD URBANA EN LAS VÍAS LOCALES DE LA ASOCIACIÓN SAN JOSÉ ETAPA II - ANTIGUO AEROPUERTO",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — site supervision. SEACE files these as scopeType works (they attach to the obra), so the consulting-scope exclusion never saw them and they were promoted on the vocabulary of the project they supervise — this one on 'AEROPUERTO'.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACIÓN DE CONSULTORÍA DE OBRA: RENOVACIÓN DE PUENTE; EN EL(LA) VÍA VECINAL CHUGURMAYO _ LA FLORIDA (PUENTE EL COLORADO) EN EL CENTRO POBLADO CHUGURMAYO, DISTRITO DE SOROCHUCO",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — consultancy on a bridge renewal; reached 大型 on the bridge it studies.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONSULTORIA DE OBRA RENOVACION DE PUENTE; EN EL(LA) VIA VECINAL, QUEBRADA SAN JUAN PAMPA EN EL CAMINO VECINAL EMP. CA-876 (NINABAMBA) - SAN JUAN PAMPA",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — same shape without the CONTRATACIÓN DE prefix.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "SERVICIO A TODO COSTO DE CONSTRUCCIÓN DE 226 CAJAS PARA INSTALACIÓN DE VÁLVULAS DE PURGA DE AIRE EN EL AMBITO DE EPSEL SA - ESTUDIO TARIFARIO 2025-2028",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — 226 concrete boxes for air-release valves on a water utility's network.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACION DE SERVICIO DE FABRICACIÓN DE PUENTE METALICO MODULAR DE 24.384X3.2M DSR2, PARA SOBRECARGA HL-93, TRANSPORTE DE ESTRUCTURA METÁLICA Y MONTAJE Y LANZAMIENTO DEL PUENTE METALICO MODULAR",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — a prefabricated modular span with a model number, fabricated and shipped. Building a bridge is kept; buying one off a catalogue is not.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "ADQUISICIÓN DE UN (01) MONTACARGA DE 5 TONELADAS PARA EL TERMINAL PORTUARIO DE SUPE",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — 1台叉车. Was reaching 大型 on 'TERMINAL PORTUARIO'.",
    country: "Peru", scopeType: "equipment", governmentLevel: "federal",
  },
  {
    title: "ADQUISICION DE CAMIONETA 4 X 4 PARA LA GERENCIA DE OPERACIONES DE LA EPS EMAPA PASCO S.A.",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — 1台车. Singular camioneta; the plural fleet fixture (CAMIONETAS TIPO SUV) must stay in.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "ADQUISICION DE CAMIONETA; EN EL (LA) OFICINA DE GESTION DEL RIESGO DE DESASTRES Y DEFENSA CIVIL DE LA MUNICIPALIDAD PROVINCIAL DE HUARAZ",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — one pickup for a municipal office.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "SERVICIO DE CARGA Y TRANSPORTE DE MATERIAL DE CANTERA, (MATERIAL DE ENCIMADO Y CORONA PARA CONFORMACIÓN DE SUB RASANTE PARA LA META 123 MEJORAMIENTO DE AMPLIACIÓN DE LA CARRETERA",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — hauling quarry material to a highway works.",
    country: "Peru", scopeType: "services", governmentLevel: "municipal",
  },
  {
    title: "COMBUSTIBLE B5 S-50 PARA EL PROGRAMA AGUA ES VIDA DE LA GERENCIA DE VIVIENDA, CONSTRUCCIÓN Y SANEAMIENTO",
    expectedTier: "excluded",
    note: "Peru, 2026-09-12 — diesel for a programme's own vehicles.",
    country: "Peru", scopeType: "equipment", governmentLevel: "state",
  },

  // --- The purchase, not the project it is for (accent fix, 2026-09-25) ---
  // purchaseSubject() cut "ADQUISICIÓN DE X PARA LA META/EL PROYECTO Y" down
  // to X only for unaccented titles: `adquisi\w*n` cannot cross the Ó.
  {
    title: 'ADQUISICIÓN DE AGREGADOS PARA LA META 364: "MEJORAMIENTO DEL SERVICIO DE TRANSITABILIDAD VIAL MEDIANTE EL PUENTE CARROZABLE CCENTABAMBA DE LOS DISTRITOS DE SIVIA Y AYNA DE LAS PROVINCIAS DE HUANTA Y LA MAR DEL DEPARTAMENTO DE AYACUCHO".',
    expectedTier: "excluded",
    note: "Real row, peru-ocds-dgv273-seacev3-1249193, deleted by the user; stored without a procedure type, so the subasta fixture below never covered it. Gravel, bought for a bridge project — the bridge is the META, not the purchase. Came out 中型 on the bridge words until the accent fix let the trim reach it.",
    country: "Peru", scopeType: "works", governmentLevel: "state",
  },
  {
    title: "ADQUISICIÓN DE INCUBADORA NEONATAL ABIERTA, INCUBADORA DE TRANSPORTE Y CPAP NASAL SEGÚN REQUERIMIENTO Y ESPECIFICACIONES TÉCNICAS PARA EL PROYECTO ADQUISICIÓN DE ANALIZADOR DE GASES Y ELECTROLITOS, ESPECTROFOTOMETRO, EQUIPO DE RAYOS X DENTAL Y BIDESTILADOR DE AGUA; ADEMÁS DE OTROS ACTIVOS EN EL(LA)",
    expectedTier: "standard",
    note: "Real row, LP-SM-58-2026-CS/GR PUNO-1, kept. The guard on the fix above: a Peruvian IOARR project named 'ADQUISICIÓN DE …' is the same purchase, so the text after 'PARA EL PROYECTO' is more of the equipment list and must not be trimmed away.",
    country: "Peru", scopeType: "equipment", governmentLevel: "state", industries: ["healthcare"],
    procedureType: "Licitación Pública",
  },

  // --- Subasta Inversa Electrónica: the procedure decides (2026-09-14) ---
  // The user's instruction, given against the first of these. A reverse
  // auction may only be used for goods on the state's list of bienes y
  // servicios comunes, each with a published ficha técnica, so every bid is
  // for an identical item and the award goes to the lowest price in the
  // auction window. Nothing to analyse, and nothing a foreign bidder can win.
  {
    title: 'ADQUISICIÓN DE AGREGADOS PARA LA META 364: "MEJORAMIENTO DEL SERVICIO DE TRANSITABILIDAD VIAL MEDIANTE EL PUENTE CARROZABLE CCENTABAMBA DE LOS DISTRITOS DE SIVIA Y AYNA DE LAS PROVINCIAS DE HUANTA Y LA MAR DEL DEPARTAMENTO DE AYACUCHO".',
    expectedTier: "excluded",
    note: "Peru SIE-SIE-105-2026-GRA-SEDECENTRAL-1, real. Gravel for a bridge project; published 10/09, proposals due 18/09, awarded 21/09. Excluded on the procedure — bare 'agregados' matches no CONSTRUCTION_INPUT_GOODS pattern, so without procedureType this row was reaching the feed.",
    country: "Peru", scopeType: "equipment", governmentLevel: "state",
    procedureType: "Subasta Inversa Electrónica",
  },
  {
    // The procedure beats every positive signal there is: this title would
    // otherwise be flagship on the airport keyword AND the value floor.
    title: "CONSTRUCCIÓN DEL NUEVO AEROPUERTO INTERNACIONAL",
    expectedTier: "excluded",
    note: "Synthetic. A subasta inversa is never a construction contract, so a row that says it is one is mis-stated either way — and the procedure the entity declared outranks anything read out of the title.",
    country: "Peru", scopeType: "works", estimatedValue: 500_000_000, currency: "USD",
    procedureType: "Subasta Inversa Electrónica",
  },
  {
    // The control: same country and shape, an ordinary procedure.
    title: "CONSTRUCCIÓN DEL NUEVO AEROPUERTO INTERNACIONAL",
    expectedTier: "flagship",
    note: "Synthetic control for the row above — proves the exclusion comes from the procedure and not from anything else that changed with it.",
    country: "Peru", scopeType: "works", estimatedValue: 500_000_000, currency: "USD",
    procedureType: "Licitación Pública",
  },

  // --- Contratación Directa: invited, not published (2026-09-14) ---
  // The user's instruction, given against the first of these. Invited by
  // email on 10/09, proposals due 11/09, awarded 14/09 — a one-day window,
  // because the invitation list is the competition.
  {
    title: "CONTRATACION PARA LA EJECUCIÓN DEL SALDO DE OBRA: ¿MEJORAMIENTO, AMPLIACIÓN DEL SERVICIO DE AGUA POTABLE Y SANEAMIENTO EN LA COMUNIDAD NATIVA PUERTO ALEGRE, DISTRITO DE ANDOAS, PROVINCIA DEL DATEM DEL MARAÑÓN, REGIÓN LORETO",
    expectedTier: "excluded",
    note: "Peru DIRECTA-DIRECTA-14-2026-PNSR-1, real. S/ 4.2M of works, causal 'Derivado de contrato resuelto o nulo'. Nothing in the title excludes it — a water/sanitation works at this value is otherwise a normal row; the procedure is the whole reason.",
    country: "Peru", scopeType: "works", estimatedValue: 1_120_000, currency: "USD",
    procedureType: "Contratación Directa",
  },
  {
    title: "ADJUDICACIÓN DIRECTA PARA SUMINISTRO DE EQUIPO DE BOMBEO",
    expectedTier: "excluded",
    note: "Synthetic — Mexico's and Colombia's name for the same figure.",
    country: "Mexico", scopeType: "equipment",
    procedureType: "Adjudicación Directa",
  },
  {
    title: "CONSTRUCCIÓN DE PLANTA DE GENERACIÓN ELÉCTRICA DE CICLO COMBINADO",
    expectedTier: "excluded",
    note: "Synthetic. OCDS's bare `direct` method code, which ocds-mapper stores when a feed publishes no local label — it has to exclude exactly as the spelled-out name does.",
    country: "Peru", scopeType: "works", estimatedValue: 400_000_000, currency: "USD",
    procedureType: "direct",
  },
  {
    // The restricted-but-real procedure that must NOT be swept up with these:
    // several PEMEX lists publish it, and nobody asked for it to go.
    title: "CONSTRUCCIÓN DE PLANTA DE GENERACIÓN ELÉCTRICA DE CICLO COMBINADO",
    expectedTier: "flagship",
    note: "Synthetic control. 'Invitación a Cuando Menos Tres Personas' is a restricted competition, not a direct award — it stays in the feed.",
    country: "Mexico", scopeType: "works", estimatedValue: 400_000_000, currency: "USD",
    procedureType: "Invitación a Cuando Menos Tres Personas (Subdirección de Contrataciones)",
  },
  {
    // "Contratación Pública Especial" shares two words with "Contratación
    // Directa" and must not be caught by it: PEC is an OPEN call under DS
    // 071-2018-PCM (Reconstrucción con Cambios) with a public registration
    // window — 11 days of it on this real ficha — and is exactly the kind of
    // works contract this platform exists to surface.
    title: "EJECUCIÓN DEL SALDO DE OBRA: REHABILITACIÓN DE LA CARRETERA",
    expectedTier: "standard",
    note: "Peru PEC-NCPD-PROC-5-2026-MTC/21-3, real. S/ 18.1M of roadworks for PROVIAS Descentralizado, convocatoria 10/09 with registration open 11/09–21/09. Pinned as INCLUDED so a widening of the direct-award patterns cannot swallow it. significant -> standard on 2026-09-18: $4.835M is under the new $5M significant floor. Included is what this pins, and it still is.（2026-09-18 起：常规 $1M–$5M、中型 $5M–$10M、大型 $10M+；巴西下限 $2M）",
    country: "Peru", scopeType: "works", estimatedValue: 4_835_000, currency: "USD", governmentLevel: "federal",
    procedureType: "Procedimiento de Contratación Pública Especial para la Reconstrucción con Cambios",
  },

  // --- Comparación de Precios: six days for an off-the-shelf item (2026-09-14) ---
  // The user's instruction, given against the first of these. Convocatoria
  // 09/09, registration open for one day, proposals 14/09, buena pro 15/09.
  {
    // Truncated in the ficha itself ("...ADQUISICIÓN DE GRUPO EL…"), so the
    // description is as much of it as the page shows.
    title: "CONTRATACIÓN PARA LA ADQUISICIÓN DE GRUPO ELECTRÓGENO",
    expectedTier: "excluded",
    note: "Peru COMPRE-COMPRE-56-2026-MDM/DEC-1, real. Municipalidad Distrital de Megantoni, Ley 32069, no reference value published. A value-less generator purchase would likely fall out on other grounds too — the two synthetic rows below are what prove the procedure is doing the work.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
    procedureType: "Comparación de Precios",
  },
  {
    // The procedure beats every positive signal there is, as it does for a
    // subasta inversa above: nothing bought this way is a half-billion-dollar
    // airport, so a row that says both is mis-stated either way.
    title: "CONSTRUCCIÓN DEL NUEVO AEROPUERTO INTERNACIONAL",
    expectedTier: "excluded",
    note: "Synthetic. Pins that the exclusion is absolute — no value floor or flagship keyword rescues a comparación de precios.",
    country: "Peru", scopeType: "works", estimatedValue: 500_000_000, currency: "USD",
    procedureType: "Comparación de Precios",
  },
  {
    // The control: same row, an ordinary procedure.
    title: "CONSTRUCCIÓN DEL NUEVO AEROPUERTO INTERNACIONAL",
    expectedTier: "flagship",
    note: "Synthetic control for the row above — proves the exclusion comes from the procedure and nothing else that changed with it.",
    country: "Peru", scopeType: "works", estimatedValue: 500_000_000, currency: "USD",
    procedureType: "Licitación Pública Abreviada",
  },
  {
    // The near-miss that must NOT be caught: the bare SEACE code pattern is
    // /^compre\b/, and "Compra por Catálogo" starts with the same five
    // letters. It is arguably the same family, but nobody has ruled on it.
    title: "CONSTRUCCIÓN DEL NUEVO AEROPUERTO INTERNACIONAL",
    expectedTier: "flagship",
    note: "Synthetic control. 'Compra por Catálogo Electrónico' (Acuerdo Marco) is a separate procedure that no instruction covers — pinned as INCLUDED so the comparación-de-precios patterns cannot quietly swallow it.",
    country: "Peru", scopeType: "works", estimatedValue: 500_000_000, currency: "USD",
    procedureType: "Compra por Catálogo Electrónico de Acuerdo Marco",
  },

  // --- 2026-09-18, all eight from the user's own review of the live Peru
  // feed. Each one names the rule it pins; together they are the whole of
  // that day's relevance change.

  {
    title: "ADQUISICIÓN DE DISPOSITIVOS DE INMOVILIZACIÓN ELÉCTRICA Y CÁMARAS DE VIDEO CORPORALES ACTIVAS (BODYCAM) PARA EL SERVICIO DE SEGURIDAD CIUDADANA DE LA MUNICIPALIDAD PROVINCIAL DE TAMBOPATA",
    expectedTier: "standard",
    note: "Real title (2026-09-18, per the user: 从中型项目改成常规项目). It reached 中型 through EQUIPMENT_SCALE_CAPPED_KEYWORDS' bare `cámaras de video`, which exists for FIXED city CCTV installations — a real infrastructure project — and a box of cameras issued to police officers is not that. 常规 rather than excluded takes two rules together: the body-camera entry in INCLUDE_OVERRIDE_KEYWORDS stops Peru's undisclosed-value rule deleting it, and the matching entry in OVERRIDE_NOT_FLAGSHIP stops that same override promoting it to the top tier. Remove either one and this fixture fails in a different direction.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "Adquisión e instalación de equipos para el sistema de CCTV para su reemplazo en los locales del BCRP",
    expectedTier: "standard",
    summary: "Adquisión e instalación de equipos para el sistema de CCTV para su reemplazo en los locales del BCRP",
    note: "Real row, LP-SM-20-2026-BCRPLIM-1, read out of production on 2026-09-25 — one of exactly two rows in the whole database sitting at 中型 with no disclosed amount and a CCTV title, which is what the user was seeing. A central bank replacing the cameras in its own offices is a building's security refit, and nothing in the notice says how big it is. Kept at 常规, not excluded: it is a genuine equipment purchase with an ict_telecom tag.",
    country: "Peru", scopeType: "equipment", governmentLevel: "federal", industries: ["ict_telecom"],
  },
  {
    title: "IMPLEMENTACIÓN DE SOLUCIÓN DE SISTEMAS DE SEGURIDAD ELECTRÓNICA TIPO VIDEOVIGILA",
    expectedTier: "standard",
    note: "Real row, LA-85-W83-926014991-N-91-2026 (ITSON), the other of the two. Its title is TRUNCATED by the source at 80 characters — 'VIDEOVIGILA' — which is its own argument for this rule: the platform was promoting to 中型 off a word the notice did not even finish spelling, with no amount behind it.",
    country: "Mexico", scopeType: "services", governmentLevel: "state", industries: ["ict_telecom"],
  },
  {
    title: "ADQS CCTV PARA DEPOSITOS DE ARMAMENTO Y SITIOS FORANEOS DE LA GUARDIA NACIONAL",
    expectedTier: "standard",
    note: "Real row, LA-07-110-007000999-T-687-2026 (SEDENA). The control: it was ALREADY 常规 before this change, with no amount and a CCTV title, so it pins that the change moved the two rows it was aimed at and left this one where it was.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", industries: ["ict_telecom"],
  },
  // Medical equipment vs the service around it (2026-09-25). Measured on the
  // user's own deletions: the equipment pattern had kept 46 titles and the
  // user deleted 39; the imaging pattern kept 23 and the user deleted 18.
  // Kept rows first, then the deleted ones, all real.
  {
    title: "RESONANCIA NUCLEAR MAGNETICA PARA AMB. Y HOSP.",
    expectedTier: "standard",
    note: "Real row, 2215-49-LR26, kept by the user. An MRI machine — the same keyword as the deleted 'SERVICIOS DE EXÁMENES RESONANCIAS MAGNÉTICAS' below, and no purchase verb at all, which is why the rule vetoes service titles rather than requiring a purchase word: Chilean titles often have no verb.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  // The buyer's declared size band, for a row with no amount (2026-09-25,
  // the user: exclude the unpriced Chilean rows the buyer declared under
  // $151K). The procedure code carries the band; see
  // isSmallDeclaredChileanBand in lib/chile-amount-band.ts.
  {
    title: "RESONANCIA NUCLEAR MAGNETICA PARA AMB. Y HOSP.",
    procedureType: "Licitación Pública Mayor a 5000 UTM (LR)",
    tenderNumber: "2215-49-LR26",
    expectedTier: "standard",
    note: "Real row, 2215-49-LR26, kept by the user. LR is 5,000 UTM (~$376K) and UP — a floor, not a ceiling — so the band rule leaves it alone.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "LICITACION ESTACION DE TRABAJOS PARA DIAGNOSTICO MEDICO PARA LA CATEDRA DE RADIOLOGIA E IMAGENOLOGIA DE LA ESCUELA DE MEDICINA",
    procedureType: "Licitación Pública Entre 100 y 1000 UTM (LE)",
    tenderNumber: "4895-11-LE26",
    expectedTier: "excluded",
    note: "Real row, 4895-11-LE26. The fixture below keeps the same title without its procedure code, to pin the imaging words; with the code, the buyer's own LE declaration (100–1,000 UTM, $7.5K–$75K) excludes it. The stored row stays as the user left it — only new imports are affected.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "Adquisición de un equipo de rayos X doble vista",
    procedureType: "Licitación Pública Mayor a 1000 UTM (LP)",
    tenderNumber: "1114377-1-LP26",
    expectedTier: "excluded",
    note: "Real row, 1114377-1-LP26 (Servicio Nacional de Aduanas), which the keywords made 大型 on 2026-09-25. LP rows say 'Igual o superior a 1.000 UTM e inferior a 2.000 UTM' — under $151K by the buyer's own declaration.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "EQUIPAMIENTO MÉDICO DESTINADO A CENTROS DE SALUD",
    procedureType: "Licitación Pública Entre 100 y 1000 UTM (LE)",
    tenderNumber: "1213444-23-LE26",
    estimatedValue: 1_200_000_000,
    currency: "CLP",
    expectedTier: "standard",
    note: "Real title (1213444-23-LE26), with an invented CLP 1.2bn amount to pin the scope: once a number is published it is judged on the number, whatever the band says. The real row is unpriced and excluded.",
    country: "Chile", scopeType: "unknown", governmentLevel: "municipal", industries: ["healthcare"],
  },
  {
    title: "LICITACION ESTACION DE TRABAJOS PARA DIAGNOSTICO MEDICO PARA LA CATEDRA DE RADIOLOGIA E IMAGENOLOGIA DE LA ESCUELA DE MEDICINA",
    expectedTier: "standard",
    note: "Real row, 4895-11-LE26, kept by the user. Diagnostic workstations — equipment, reached through the imaging words.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "ADQUISICIÓN DE EQUIPAMIENTO MEDICO PARA DIAGNOSTICO, EXAMEN CLINICO Y APOYO ASISTENCIAL, SEGÚN REQUERIMIENTO Y ESPECIFICACIONES TECNICAS.",
    expectedTier: "standard",
    note: "Real row, LP-ABR-249-2026-OEC/GR-PUNO-1, kept. The guard on the veto's anchor: 'EXAMEN' appears here naming what the equipment is for. An unanchored service word would have thrown a real equipment purchase away.",
    country: "Peru", scopeType: "equipment", governmentLevel: "state", industries: ["healthcare"],
  },
  {
    title: "SERVICIOS DE EXÁMENES RESONANCIAS MAGNÉTICAS",
    expectedTier: "excluded",
    note: "Real row, chile-1057501-577-lr26, deleted by the user 2026-09-24. Outsourced MRI scans, not an MRI. No amount, so with the imaging keyword refused there is nothing left to keep it.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "SERVICIO DE PRESTACIONES MÉDICAS DE IMAGENOLOGÍA PARA EL SISTEMA DE SALUD NAVAL EN LA COMUNA DE SAN ANTONIO",
    expectedTier: "excluded",
    note: "Real row, chile-1017312-17-le26, deleted by the user 2026-09-24.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "MANTENCIÓN PREVENTIVA Y CORRECTIVA EQUIPOS MÉDICOS",
    expectedTier: "excluded",
    note: "Real row, chile-552975-75-co26, deleted by the user 2026-09-24. Upkeep of equipment the buyer already owns. 'Mantención' is the Chilean word for 'mantenimiento'; MAINTENANCE_ONLY_KEYWORDS did not know it until 2026-09-25, so on the day this was deleted it had to be caught here instead. Either rule now excludes it.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "SERVICIO DE TOMOGRAFÍA",
    expectedTier: "excluded",
    note: "Real row, comprasmx-aa-51-gyn-051gyn056-n-98-2024, deleted by the user 2026-09-11.",
    country: "Mexico", scopeType: "services", governmentLevel: "federal", industries: ["healthcare"],
  },
  {
    title: "CONSUMIBLES DE EQUIPO MEDICO GPO 379",
    expectedTier: "excluded",
    note: "Real row, comprasmx-aa-50-gyr-050gyr088-n-78-2025, deleted by the user 2026-09-11. What the equipment consumes, not the equipment (我们只做医疗设备). The veto is title-wide for this word, not anchored, because 'consumibles' is never a department name.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", industries: ["healthcare"],
  },
  // Upkeep in Portuguese and Chilean Spanish (2026-09-25, user: 维护类都不要).
  // The first three are what the rule is for; the next three are what it
  // must not take, each saved by a Portuguese build word the guard had to
  // learn in the same change.
  {
    title: "MANUTENCAO EM DIVERSOS LOCAIS DA MALHA V IARIA DO MUNICIPIO DE LIMEIRA",
    expectedTier: "significant",
    note: "Real row, PNCP 45132495000140-1-000670/2026, R$26.5M (~$5.1M at BRL 5.16), stored 中型. At 5.41 (2026-11-01) the real amount reads ~$4.9M, under the 中型 line, so the amount here was raised to R$27.5M (~$5.08M) to keep the case testing what it was written for; at 5.61 (2026-11-13) that read ~$4.90M, so it is now R$28.6M (~$5.10M). Road upkeep across a municipal network: excluded by 'manutenção' from 2026-09-25, kept again on 2026-09-29 (user: 金额都不小…需要留，不排除). The smallest of the three large Brazilian road-upkeep frameworks, and so the one LARGE_BRAZIL_ROAD_UPKEEP_USD is set below.",
    country: "Brazil", scopeType: "services", governmentLevel: "municipal", industries: ["general"], estimatedValue: 28_600_000, currency: "BRL",
  },
  {
    title: "Registro de preços para contratação eventual e futura de empresa de engenharia para execução de serviços de manutenção e conservação de estradas vicinais localizadas nos municípios do Estado do Maranhão, com fornecimento de todos os materiais, equipamentos, ferramentas e mão de obra, mediante execução sob demanda deflagrada por ordem de serviço, com o objeto parcelado em 6 (seis) lotes regionais.",
    expectedTier: "flagship",
    note: "Real row, PNCP 24393108000150-1-000126/2026, R$445M, stored 大型. Excluded as upkeep on 2026-09-25 (维护类都不要 was said without a size); kept again on 2026-09-29 when the user reviewed it by amount (金额都不小…需要留). See isLargeBrazilianRoadUpkeep.",
    country: "Brazil", scopeType: "works", governmentLevel: "state", industries: ["transportation"], estimatedValue: 445_000_000, currency: "BRL",
  },
  {
    title: "Registro de Preços para futura e eventual contratação de empresa especializada para execução de serviços de engenharia voltados à manutenção, conservação, recuperação e melhoria da infraestrutura viária urbana e rural dos Municípios Consorciados ao CODAP.",
    expectedTier: "flagship",
    note: "Real row, PNCP 08753385000170-1-000019/2026, R$164M, stored 大型. Road upkeep for a consortium's whole urban and rural network. Excluded on 2026-09-25, kept again on 2026-09-29 by the user's review (金额都不小…需要留). See isLargeBrazilianRoadUpkeep.",
    country: "Brazil", scopeType: "services", governmentLevel: "public_company", industries: ["general"], estimatedValue: 164_342_015.11, currency: "BRL",
  },
  // The limits of the 2026-09-29 exception: a road-upkeep framework below
  // the floor, and a large upkeep contract that is not roads, stay excluded.
  {
    title: "MANUTENCAO DA MALHA VIARIA URBANA DO MUNICIPIO",
    expectedTier: "excluded",
    note: "Synthetic, R$5M (~$0.96M): the same kind of road upkeep as Limeira at a fifth of its size, under LARGE_BRAZIL_ROAD_UPKEEP_USD.",
    country: "Brazil", scopeType: "services", governmentLevel: "municipal", industries: ["transportation"], estimatedValue: 5_000_000, currency: "BRL",
  },
  {
    title: "MANUTENCAO PREDIAL PREVENTIVA E CORRETIVA DOS PREDIOS DA SECRETARIA DE ESTADO DA SAUDE",
    expectedTier: "excluded",
    note: "Synthetic, R$120M: building upkeep, not a road network. The 2026-09-29 exception is for roads only.",
    country: "Brazil", scopeType: "services", governmentLevel: "state", industries: ["construction"], estimatedValue: 120_000_000, currency: "BRL",
  },
  {
    title: "CONCESSÃO ADMINISTRATIVA PARA PRESTAÇÃO DOS SERVIÇOS DE ILUMINAÇÃO PÚBLICA E DE SOLUÇÕES DIGITAIS NO MUNICÍPIO DE LAGOA SANTA -MG, INCLUÍDOS A INSTALAÇÃO, MELHORAMENTO, DESENVOLVIMENTO, MODERNIZAÇÃO, EXPANSÃO, EFICIENTIZAÇÃO ENERGÉTICA, OPERAÇÃO E MANUTENÇÃO DA REDE MUNICIPAL DE ILUMINAÇÃO PÚBLICA E DAS SOLUÇÕES DIGITAIS",
    expectedTier: "flagship",
    note: "Real row, PNCP 73357469000156-1-000145/2026, stored 大型. A PPP street-lighting concession whose scope ends in 'operação e manutenção'. Saved by 'instalação' — before the guard learned Portuguese it could not see either that word or 'concessão'.",
    country: "Brazil", scopeType: "services", governmentLevel: "municipal", industries: ["power"], estimatedValue: 48_397_098.2, currency: "USD",
  },
  {
    title: "CONTRATAÇÃO DE OBRAS E SERVIÇOS DE ENGENHARIA DESTINADOS À EXECUÇÃO DE MODERNIZAÇÃO, AMPLIAÇÃO E MANUTENÇÃO DO PARQUE DE ILUMINAÇÃO PÚBLICA DO MUNICÍPIO DE ACARÁ/PA",
    expectedTier: "standard",
    note: "Real row, PNCP 05196548000172-1-000053/2026, R$17.4M, stored 常规. Saved by 'ampliação' — an expansion builds something that did not exist.",
    country: "Brazil", scopeType: "works", governmentLevel: "municipal", industries: ["construction", "power"], estimatedValue: 17_367_248.32, currency: "BRL",
  },
  {
    title: "Registro de preços, na forma de licitação compartilhada, para futura e eventual contratação de empresa especializada na execução de obras e serviços de engenharia destinados à implantação, ampliação, recuperação, manutenção e modernização dos sistemas de saneamento básico, drenagem urbana, manejo de águas pluviais, desassoreamento de cursos d'água, recuperação ambiental e obras complementares para atender as demandas dos Municípios Consorciados ao CONSANE.",
    expectedTier: "significant",
    note: "Real row, PNCP 24990099000184-1-000008/2026, R$98M, stored 大型. Saved by 'implantação' and 'ampliação'. The Portuguese twin of the Colombian 'CONSTRUCCION ... CONSERVACION Y/O MANTENIMIENTO' programme the guard was written for. 2026-10-10: 中型 — construction + water, about US$18M, under the transport/works/water 大型 floor of $30M.",
    country: "Brazil", scopeType: "works", governmentLevel: "public_company", industries: ["construction", "water"], estimatedValue: 98_172_766.02, currency: "BRL",
  },
  {
    title: "CONSERVACIÓN DE LA CARRETERA ESTATAL",
    expectedTier: "excluded",
    note: "Real row, comprasmx-lo-87-y03-928010997-n-108-2026, deleted by the user 2026-09-24. Road upkeep called 'conservación'. The environmental 'RESTAURACIÓN Y CONSERVACIÓN DE ÁREAS AMBIENTALES ESTRATÉGICAS' in the kept set is why the rule needs a road noun after the word.",
    country: "Mexico", scopeType: "works", governmentLevel: "state", industries: ["transportation"],
  },
  {
    title: "AMPLIACIÓN Y MODERNIZACIÓN DEL SISTEMA DE VIDEOVIGILANCIA DE LA CIUDAD",
    expectedTier: "standard",
    note: "The control for the fixture above, and the reason the cámara rule was narrowed with a lookahead rather than deleted: a city-wide CCTV installation is still KEPT, a body-worn camera is still not read as one. It expected 中型 until 2026-09-25, when the user required a disclosed amount for that tier. This title and the bodycam one now land on the same tier, which is the honest answer: with no amount published, the words alone cannot tell a city-wide network from a box of cameras — and that indistinguishability was the user's complaint (太多小的CCTV项目).",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "ADQUISICIÓN DE PIEDRA CHANCADA DE 3\" Y 1 1/2\" PUESTA EN OBRA PARA EL SUB PROYECTO: MEJORAMIENTO Y AMPLIACIÓN DEL SERVICIO DE AGUA DE RIEGO, PRESA PARCCO, DISTRITO DE SAN JERÓNIMO, PROVINCIA DE ANDAHUAYLAS - REGIÓN APURIMAC.",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 秘鲁应排除). It came out 大型项目 — the TOP tier — because the quarry order names the dam it is delivered to and `presa` is a MAJOR_PROJECT_KEYWORDS term. What is being bought is gravel. Added to CONSTRUCTION_INPUT_GOODS, which is an exclusion and therefore beats the dam keyword, exactly as that list's header says it should.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "ADQUISICIÓN DE LECHE FRESCA PARA LOS TRABAJADORES OPERATIVOS DE LA MUNICIPALIDAD DISTRITAL DE PUENTE PIEDRA",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 秘鲁应排除). Milk for municipal workers, which reached 中型项目 because the district is named PUENTE PIEDRA and `puente` is the 建桥 keyword. Two independent fixes, both needed: the district is now in industry.ts's place-name stripper, and the named-staples entry in EXCLUDE_KEYWORDS covers the milk itself. The place name alone would have left the next milk order in the feed.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "EJECUCIÓN DE LA OBRA: ¿RENOVACION DE PUENTE; EN EL(LA) CAMINO VECINAL R 0907112 ¿PUENTE SURAPUCRO¿ TRAMO: CCALALINLI - SURAPUCRO EN CENTRO POBLADO UCHUY SUNE DISTRITO DE COCHABAMBA, PROVINCIA TAYACAJA, DEPARTAMENTO HUANCAVELICA¿ CON CÓDIGO UNICO DE INVERSION N°2671638",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: CAMINO VECINAL 乡村道路不要). See RURAL_ROAD_KEYWORDS. Four of the five examples sent that day were this exact shape — `puente` promoted them to flagship on the word, and MAJOR_PROJECT_DEMOTED_TO_SIGNIFICANT then let them down only as far as 中型.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACIÓN PARA LA EJECUCIÓN DE LA OBRA: \"RENOVACION DE PUENTE; EN EL(LA) CAMINO VECINAL EMP. AYA-920 KURMA, EN LA LOCALIDAD TOTOS, DISTRITO DE TOTOS, PROVINCIA CANGALLO, DEPARTAMENTO AYACUCHO\" ¿ CUI N° 2678583",
    expectedTier: "excluded",
    note: "Real title, same rule, kept as a second instance on purpose: this one carries none of the other exclusion signals (no consultancy framing, no materials clause), so it fails the moment RURAL_ROAD_KEYWORDS stops firing. The Surapucro fixture above does not — it is also caught by a works-consultancy pattern.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "MEJORAMIENTO DE LA CARRETERA DEPARTAMENTAL PE-3S, TRAMO KM 12+000 AL KM 38+500, PROVINCIA DE ANTA, DEPARTAMENTO CUSCO",
    expectedTier: "standard",
    note: "The control for the rural-road rule, and the one that says it did not go too far. A DEPARTAMENTAL highway matches none of camino vecinal / vía vecinal / trocha carrozable, so it is untouched. Carries a disclosed value because that is what a departmental contract normally publishes; without one Peru's undisclosed-value rule would decide this, not the road rule. significant -> standard on 2026-09-18: $4.2M is inside the new standard band. Untouched by the rural-road rule is the point, and it still is.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 4_200_000, currency: "USD",
  },
  {
    title: "EJECUCIÓN DE LA OBRA: ELABORACIÓN DE EXPEDIENTE TÉCNICO DEFINITIVO Y EJECUCIÓN DE OBRA DE LA INVERSIÓN ¿CONSTRUCCIÓN DE OBRAS DE ARTE; EN EL(LA) SISTEMA DE RIEGO CHAVIMOCHIC I Y II ETAPA DISTRITO DE CHAO, PROVINCIA VIRU, DEPARTAMENTO LA LIBERTAD¿ ITEM 02: COMPONENTE OBRAS HIDROMECÁNICAS Y ELECTROMEC",
    expectedTier: "standard",
    note: "Real title (2026-09-18, per the user: 灌溉系统都加水工程的标签). The ASK was a tag, and the tag is pinned in test:industry-tags — this fixture exists because the tag changes the tier too: `water` is a target industry, so with a disclosed value the row is 中型 instead of falling through. With NO disclosed value it is still excluded by Peru's undisclosed-value rule, which is that rule working as specified, not this one failing. significant -> standard on 2026-09-18: $3.5M is inside the new standard band. The tag carrying the row past the industry gate is what this fixture is for, and that is unchanged.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 3_500_000, currency: "USD",
  },
  {
    title: "CONSTRUCCIÓN DE UN EDIFICIO DE DOS NIVELES, SANITARIOS, ANDADORES DE CONEXION, S",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 新增排除). A two-storey municipal building with its toilets and walkways, previously 常规项目 — nothing in it reads as small except the storey count and the word `andadores`, which is what the rule keys on. Deliberately not keyed on `edificio`: a hospital block and a terminal building are edificios too.",
    country: "Mexico", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACIÓN DEL SERVICIO A TODO COSTO DEL ACONDICIONAMIENTO E INSTALACIÓN DE EQUIPO DE CONTROL DE ACCESO CON BARRERA DESLIZANTE (MOLINETE - TORNIQUETE) EN LA SEDE ACADÉMICA DE CCOYAHUACHO DE LA UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 秘鲁，警卫室). Reached FLAGSHIP — the top tier — because `EQUIPO DE CONTROL DE ACCESO` matches INCLUDE_OVERRIDE_KEYWORDS, which both waives every exclusion and lifts Peru's undisclosed-value gate. The only fix that works is a check ABOVE the override, which is what GATE_BARRIER_KEYWORDS is; an EXCLUDE_KEYWORDS entry would have done nothing at all to this title.",
    country: "Peru", scopeType: "equipment_services", governmentLevel: "federal",
  },
  // ── Chile: the platform owner's 2026-09-24 decision, 不要药品 ──────────
  //
  // Both halves are pinned, because the buyer rule and the dosage-shape rule
  // catch overlapping but different sets and each would look redundant alone.
  {
    title: "ENOXAPARINA 40 MG04ML SOL.INY. JRP 1000023217",
    expectedTier: "excluded",
    note: "Real title from the first live Chilean import (2026-09-24), and it arrived FLAGSHIP: CENABAST's drug tenders are large and priced, which is exactly what this classifier promotes, so four of that import's five flagship slots were drugs and the AVO II motorway sat below them. Caught by the dosage shape — a strength followed by a dosage form — since no list of substance names could ever be complete.",
    buyer: "CENTRAL DE ABASTECIMIENTO DEL SISTEMA NACIONAL DE SERVICIO DE SALUD",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
    estimatedValue: 13_000_000_000, currency: "CLP",
  },
  {
    title: "GUANTE EXAMEN LATEX MEDIANO X UN 1000022999",
    expectedTier: "excluded",
    note: "The half the dosage shape CANNOT catch — examination gloves carry no strength and no dosage form. Only the buyer rule reaches it, which is why CENABAST is named in EXCLUDE_BUYER_KEYWORDS rather than the title rule being stretched to cover consumables.",
    buyer: "CENTRAL DE ABASTECIMIENTO DEL SISTEMA NACIONAL DE SERVICIO DE SALUD",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
    estimatedValue: 2_200_000_000, currency: "CLP",
  },
  {
    title: "CALCITRIOL 05 MCG CP 1000022933",
    expectedTier: "excluded",
    note: "The mirror: a drug bought by a hospital directly rather than through CENABAST still has to go, so the buyer here is deliberately NOT the central agency. This is the case the dosage shape exists for.",
    buyer: "SERVICIO DE SALUD ARAUCANIA SUR HOSPITAL DE NUEVA IMPERIAL",
    country: "Chile", scopeType: "unknown", governmentLevel: "state",
    estimatedValue: 1_240_000_000, currency: "CLP",
  },
  {
    title: "AIF A. VESPUCIO ORIENTE - AVO II",
    summary: "El presente contrato de asesoría está diseñado para prestar apoyo al Inspector Fiscal en la labor de gestión y seguimiento del cumplimiento del contrato de concesión en la Construcción y apoyo en la fiscalización y control del cumplimiento de las obligaciones",
    expectedTier: "excluded",
    note: "Reversed 2026-09-25. This was written as the control that Santiago's Américo Vespucio Oriente motorway survives the drug rules, and it did — but the row is not the motorway. AIF is Asesoría a la Inspección Fiscal, and its own description says so: a contrato de asesoría to support the fiscal inspector of the concession. It is an inspection consultancy, and CHILE_NOT_A_TARGET_TITLE now excludes it by its opening word. The earlier note's point about carrying the summary in full still stands for every Chilean fixture.",
    buyer: "MOP Dirección General de Concesiones",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
  },
  {
    title: "CONCESION DE RECOLECCIÓN Y TRANSPORTE DE RESIDUOS SÓLIDOS DOMICILIARIOS COMERCIAL Y PUBLICOS PLAN Y PLACILLA DE PEÑUELAS COMUNA DE VALPARAISO",
    summary: "CONCESION DE RECOLECCIÓN Y TRANSPORTE DE RESIDUOS SÓLIDOS DOMICILIARIOS, COMERCIAL Y PUBLICOS, PLAN Y PLACILLA DE PEÑUELAS, COMUNA DE VALPARAISO",
    expectedTier: "excluded",
    note: "Reversed 2026-09-25: a concession to COLLECT household waste is a municipal service, however large (19.2bn CLP), and 日常性服务 is out everywhere else on the platform. It was flagship only because Chilean rows carry scopeType 'unknown', so the scope-based service rules never saw it. Its other job — pinning the CLP rate with a priced flagship — passes to the Iquique CESFAM fixture below.",
    buyer: "I MUNICIPALIDAD DE VALPARAISO",
    country: "Chile", scopeType: "unknown", governmentLevel: "municipal",
    estimatedValue: 19_200_000_000, currency: "CLP",
  },
  // CHILE_NOT_A_TARGET_TITLE (2026-09-25). Real open rows from the busca
  // door, summaries in full — see the AVO II note above for why that matters.
  {
    title: "CONSTRUCCIÓN CENTRO SALUD FAMILIAR COMUNA DE IQUIQUE",
    summary: "El objeto de la presente licitación es contratar la ejecución integral de la obra Construcción Centro de Salud Familiar Comuna de Iquique, Código BIP N.° 30108583-0, comprendiendo la construcción, provisión de materiales, equipamiento, mano de obra y todas las actividades necesarias para la correcta y oportuna entrega del establecimiento, conforme a la normativa vigente.",
    expectedTier: "flagship",
    note: "Real open row, 1057964-5-LR26: building a family health centre, 12.78bn CLP. Takes over the CLP-rate pin from the waste concession above — at 953 CLP/USD this is ~13.4M USD and flagship; a rate wrong by an order of magnitude moves it. Also the control that a real works contract is untouched by the Chilean title rules.",
    buyer: "SERVICIO DE SALUD IQUIQUE",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
    estimatedValue: 12782252140, currency: "CLP",
  },
  {
    title: "ADQUISICIÓN GRÚA HORQUILLA",
    summary: "Se requiere la adquisición de una grúa horquilla correspondiente al proyecto Adquisición Vehículos y Maquinarias Comuna de Chañaral, según especificaciones técnicas adjunta.",
    expectedTier: "standard",
    note: "Real open row, 2924-25-LE26: a forklift purchase. The control that an equipment purchase with no amount still stands after the Chilean rules — its keep signal lives in the SUMMARY, which is why these rules read the title and the classifier still reads both.",
    buyer: "I MUNICIPALIDAD DE CHANARAL",
    country: "Chile", scopeType: "unknown", governmentLevel: "municipal",
  },
  {
    title: "PPP, 34° LLAMADO, GRUPO 4, LP28 YUMBEL",
    summary: "Consiste en la construcción de las obras detalladas en las Especificaciones Técnicas y Planos correspondientes al proyecto “PPP 34° LLAMADO, GRUPO 4, LP28 YUMBEL”, debiendo entregarse totalmente terminadas y operativas, y ejecutarse de tal manera de minimizar los inconvenientes a los usuarios de las vías y habitantes del sector.",
    expectedTier: "excluded",
    note: "Real open row, 5407-38-O126. PPP here is SERVIU's Programa de Pavimentación Participativa — neighbourhood street paving — not a public-private partnership. An earlier comment in this file counted 'seven lots of the 34th PPP round' among the rows worth keeping; that was a misreading of the acronym.",
    buyer: "SERVICIO DE VIVIENDA Y URBANIZACION REGIÓN DEL BIO BIO",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
  },
  {
    title: "CONSERVACIÓN OBRA FISCAL EMBALSE LOS AROMOS 2026 REGIÓN DE VALPARAÍSO",
    summary: "OBRAS DE CONSERVACIÓN",
    expectedTier: "excluded",
    note: "Real open row, 1504-11-O126, stored flagship before this change on the word 'embalse'. MOP's CONSERVACIÓN is upkeep of an existing reservoir. 维护类都不要.",
    buyer: "MINISTERIO DE OBRAS PUBLICAS DIREC CION GRAL DE OO PP DCYF",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
  },
  {
    title: "CONSTRUCCIÓN SERVICIO SANITARIO RURAL PAILLAHUE, COMUNA DE HUALQUI",
    summary: "CONSTRUCCIÓN SERVICIO SANITARIO RURAL PAILLAHUE, COMUNA DE HUALQUI",
    expectedTier: "excluded",
    note: "Real open row, 1507-21-O126. A rural drinking-water system (SSR); the user deleted this class from the first live import.",
    buyer: "MINISTERIO DE OBRAS PUBLICAS DIREC CION GRAL DE OO PP DCYF",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
  },
  {
    title: "Adquisición de Albumina Humana por Convenio de Suministro para el Hospital Padre Alberto Hurtado",
    summary: "El objetivo de la presente licitación es proveer del suministro de Albumina Humana que cumpla con las exigencias precisadas en las Bases Administrativas y Técnicas de la Propuesta.",
    expectedTier: "excluded",
    note: "Real open row, 1058097-23-LR26, 2.29bn CLP. Human albumin — a blood product — under a convenio de suministro, which is how Chilean hospitals contract recurring consumables. Kept before only because its amount cleared the floor and nothing named it.",
    buyer: "HOSPITAL PADRE ALBERTO HURTADO",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
    estimatedValue: 2290000000, currency: "CLP",
  },
  {
    title: "SERV PROFESIONALES PARA ASESORÍA EN RIESGOS PSICOSOCIAL ACOSO Y VIOLENCIA EN EL TRABAJO PARA AFILIADOS EL ISL",
    summary: "El objetivo es contar con servicios profesionales de psicólogo/a para asesorar técnicamente a las entidades empleadoras adheridas al ISL en la prevención de riesgos psicosociales, acoso y violencia en el trabajo.",
    expectedTier: "excluded",
    note: "Real open row, 1415858-15-LR26. 'SERV' with no full stop — the first draft only knew 'SERV.' and let this professional-services contract through.",
    buyer: "INSTITUTO DE SEGURIDAD LABORAL",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
    estimatedValue: 980000000, currency: "CLP",
  },
  {
    title: "SERVICIO INTEGRAL DE TELEVIGILANCIA Y GUARDIAS",
    summary: "LA I. MUNICIPALIDAD DE CONCON REQUIERES LA CONTRATACION Y EJECUCION DEL SERVICIO INTEGRAL DE TELEVIGILANCIA Y GUARDIAS PRIVADOS PARA DEPENDENCIAS DE LA I. MUNICIPALIDAD DE CONCON, SEGUN BASES TECNICAS Y DEMAS ANTECEDENTES QUE COMPONEN LA PROPUESTA.",
    expectedTier: "excluded",
    note: "Real open row, 2597-27-LR26, 3.66bn CLP. Guards and remote monitoring for a municipality: a service however large.",
    buyer: "I MUNICIPALIDAD DE CONCON",
    country: "Chile", scopeType: "unknown", governmentLevel: "municipal",
    estimatedValue: 3655109520, currency: "CLP",
  },
  {
    title: "Servicios de conectividad telecomunicaciones operación de infraestructura y gestión de ciberseguridad.",
    summary: "La Municipalidad de Peñalolén requiere dar continuidad integral de los servicios de conectividad, telecomunicaciones, operación de infraestructura y gestión de ciberseguridad actualmente en producción, incluyendo conectividad institucional, telefonía IP, Contact Center, redes cableadas e inalámbricas, NAC, seguridad perimetral, CSOC, SIEM, housing, soporte, implementación, SLA y capacitación, asegurando continuidad operativa, seguridad y cumplimiento normativo.",
    expectedTier: "standard",
    note: "Real row 2403-73-LR26, one of the seven Chilean rows the user kept by hand from the first live import. A service by its opening word, kept by CHILE_WANTED_SERVICE (user, 2026-09-25: IT/网络安全服务要保留; conectividad, telecomunicaciones 这两个词都要).",
    buyer: "I MUNICIPALIDAD DE PENALOLEN",
    country: "Chile", scopeType: "unknown", governmentLevel: "municipal",
    estimatedValue: 1910656000, currency: "CLP",
  },
  {
    title: "CONTRATACIÓN SERVICIO DE DIAGRAMACIÓN DE PIEZAS GRÁFICAS Y WEB DEL PROYECTO “FORTALECIMIENTO DE LAS CAPACIDADES DE LATINOAMÉRICA Y EL CARIBE EN MATERIA DE CIBERSEGURIDAD” FINANCIADO POR LA UNIÓN EUROPEA.",
    summary: "Contratar un servicio especializado de diseño gráfico, diseño editorial y diagramación que permita desarrollar una línea gráfica para los productos del proyecto y aplicarla de manera consistente en sus documentos técnicos, materiales de difusión y componentes digitales, incluyendo el diseño visual del sitio web y los insumos gráficos necesarios para su posterior desarrollo técnico.",
    expectedTier: "excluded",
    note: "Real open row 1606-32-LE26. Graphic and web design — a service — whose title goes on to name a cybersecurity PROJECT. The exemption reads only the part before 'del proyecto', so the project's name does not carry the contract.",
    buyer: "AGENCIA CHILENA DE COOPERACION INTERNACIONAL PARA EL DESARROLLO",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal",
  },
  {
    title: "ADQUISICIÓN E INSTALACIÓN DE SISTEMA DE CONTROL DE ACCESO BIOMÉTRICO PARA LAS SEDES DE LA ENTIDAD",
    expectedTier: "flagship",
    note: "The control for the gate-barrier rule, and it has to stay FLAGSHIP: a genuine electronic access-control purchase names no barrier, so GATE_BARRIER_KEYWORDS does not touch it and the include-override carries it all the way, undisclosed value and all. That is the whole point of putting the barrier words in their own list instead of narrowing the override — narrowing it would have cost this title its tier. (Adding `Y VIDEOVIGILANCIA` drops it to 中型 via OVERRIDE_NOT_FLAGSHIP, which is a different rule doing its own job; left out so this fixture tests one thing.)",
    country: "Peru", scopeType: "equipment_services", governmentLevel: "federal",
  },
  {
    title: "CONTRATACIÓN DE SERVICIO DE REPARACIÓN DE PIEZAS MECÁNICAS DE TURBINA HIDRÁULICA FRANCIS DE LAS UNIDADES DE GENERACIÓN DEL GRUPO HIDRÁULICO G2 Y G3 DE LA CENTRAL HIDROELÉCTRICA CÁCLIC, DEL DEPARTAMENTO DE GENERACIÓN TRANSMISIÓN DE GERENCIA REGIONAL AMAZONAS CAJAMARCA DE ELECTRO ORIENTE S.A.",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 秘鲁，电力维修). Repairing worn parts on generating units commissioned decades ago. Sits with MAINTENANCE_ONLY_KEYWORDS and not in EXCLUDE_KEYWORDS because `central hidroeléctrica` trips a power include-override that would wave a bypassable rule away.",
    country: "Peru", scopeType: "services", governmentLevel: "federal",
  },
  {
    title: "CONTRATACION DE SERVICIO: SERVICIO DE SUMINISTRO, FABRICACION, TRANSPORTE, MONTAJE Y LANZAMIENTO DE ESTRUCTURA METALICAS DEL PUENTE MANDOR, PARA LA OBRA: MEJORAMIENTO DE LA CARRETERA MARANURA - MANDOR - PAVAYOC - EN EL DISTRITO DE MARANURA, LA CONVENCION, CUSCO",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 钢铁结构). Was 中型项目 on the highway named as the parent work; the contract itself is a steelwork package inside someone else's road project. Same category as the `puente metálico modular` entry already in CONSTRUCTION_INPUT_GOODS, written out longhand. Anchored on the supply verbs so a building whose title merely mentions its steel frame survives.",
    country: "Peru", scopeType: "equipment_services", governmentLevel: "state",
  },
  {
    title: "SERVICIO DE ALQUILER Y PUESTA EN OPERACION DE GRUPO ELECTROGENO DE RESPALDO PARA EL SISTEMA ELECTRICO ORCOPAMPA - COTAHUASI",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user: 租赁). `arrendamiento` was already non-bypassable; `alquiler` is the same word in Peru and was not. It needs the same placement for the same reason — the title names a power system and a genset, so any bypassable rule would have been overridden.",
    country: "Peru", scopeType: "services", governmentLevel: "federal",
  },
  {
    title: "ADQUISICIÓN DE PLACA DE CONCRETO ARMADO DE 15CM X 28CM X 2.40M PREFABRICADO PARA LA CONSTRUCCIÓN DEL CERCO PERIMÉTRICO TIPO UNI (CON MEDIDAS DE 0.27 X 0.14M H=2.40M Y ANCLAJE 3/8\" DEL PROYECTO: \"MEJORAMIENTO Y AMPLIACIÓN DE LOS SERVICIOS DE SALUD EN EL ESTABLECIMIENTO DE SALUD ESTRATÉGICO CENTRO DE",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, per the user). Precast panels bought by the piece, with their dimensions in the title, for a fence — reaching a tier on the name of the hospital project they will be delivered to. Exactly the shape of the piedra chancada case added the same day.",
    country: "Peru", scopeType: "equipment", governmentLevel: "state",
  },
  {
    title: "ADQUISICIÓN DE AUTOMÓVIL TIPO SEDAN PARA LA COORDINACIÓN ESTATAL DEL SERVICIO NACIONAL DE EMPLEO",
    expectedTier: "standard",
    note: "Real title (2026-09-18, per the user: 增加车辆). The ASK was the tag — industry.ts had every kind of work vehicle (camión, camioneta, autobús, excavadora, grúa) and not the plain passenger car. The tag is pinned in test:industry-tags; this fixture is here because adding a FLAGSHIP_INDUSTRY_KEYWORDS-adjacent tag is exactly the kind of change that moves a tier by accident. With no disclosed value it must stay 常规.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "state",
  },
  {
    title: "CONTRATACIÓN PARA LA EJECUCIÓN DE LA OBRA - IOARR: CONSTRUCCION DE COBERTURA DE INSTALACIONES DEPORTIVAS; REMODELACION DE AMBIENTE DE RECREACION ACTIVA; RENOVACION DE LOSA DEPORTIVA Y MOBILIARIO DEPORTIVO - RECREATIVO; EN EL(LA) PARQUE A LADO DE LA MZ M SECTOR V DE LA ASOCIACION JOSE LUIS BUSTAMANTE",
    expectedTier: "excluded",
    note: "Real title (2026-09-18, user: 这项目金额 US$973,907 但被标为中型项目？). It was 中型, and not because of the sports words — ANY works contract above the $800,000 floor was, because `construcción` matched FLAGSHIP_INDUSTRY_KEYWORDS and that promoted on a disclosed value of any size. SIGNIFICANT_VALUE_USD was unreachable as a band. Now the bands decide whenever an amount is disclosed. 2026-09-18: the floor moved to $1,000,000 and $973,907 is under it, so the row the user queried as wrongly-中型 is now out of the feed entirely.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal", estimatedValue: 973_907, currency: "USD",
  },
  {
    title: "CONSTRUCCION DE LA PLANTA DE TRATAMIENTO DE AGUAS RESIDUALES DE LA CIUDAD DE TACNA",
    expectedTier: "standard",
    note: "The control for that narrowing, and the reason it is safe: a works contract that DOES clear SIGNIFICANT_VALUE_USD still reaches 中型 on the value alone. Removing the keyword clause took nothing away above the band, only below it. A PTAR rather than a water NETWORK on purpose — WATER_NETWORK_KEYWORDS excludes pipework below flagship scale, which would have made this fixture assert the wrong rule. significant -> standard on 2026-09-18: $3.4M no longer clears the significant floor, which moved to $5M — so this row can no longer demonstrate 'clears the band on value alone'. The Colombian $8.28M and $8.9M rows above carry that case now. What survives here is the other half: `construcción` does NOT promote it, the band does.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 3_400_000, currency: "USD",
  },
  {
    title: "EJECUCIÓN DE OBRA MEJORAMIENTO DEL SERVICIO DE DISTRIBUCION DE ENERGIA ELECTRICA EN SUBESTACIONES DE DISTRIBUCION, REDES SECUNDARIAS Y ALUMBRADO PUBLICO SUBTERRANEAS ALIMENTADAS POR LAS SET LAMBRAMANI, SET PARQUE INDUSTRIAL, SET PORONGOCHE Y SET SAN LAZARO DISTRITO DE AREQUIPA DE LA PROVINCIA DE AREQUIPA",
    expectedTier: "significant",
    note: "Real title (2026-09-18, user asked why this is 大型). Pinned as the record of what the current thresholds say rather than as an endorsement: $6,929,314 is above FLAGSHIP_VALUE_USD ($6,000,000), so 大型 is this rule working exactly as specified, and the industry tag (power) is right too. The flagship floor was raised to $10,000,000 on 2026-09-18 and this fixture was updated deliberately, as that sentence asked: $6,929,314 is now inside the $5M-$10M band, so 中型.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 6_929_314, currency: "USD",
  },
  // --- Upkeep contracts that never say "mantenimiento" (2026-09-18) ---
  // Both reviewed by the user from a real run and marked 维护类.
  {
    title: "GESTION VIAL INTEGRAL DE LAS CARRETERAS BOGOTA LOS PATIOS GUASCA RUTA 5009 EL SALITRE SOPO RUTA 50CN03 Y BOGOTA CHOACHI UBAQUE RUTA 4006A EN EL DEPARTAMENTO DE CUNDINAMARCA",
    expectedTier: "excluded",
    note: "Real Colombian title. `gestión vial integral` is INVIAS's own name for routine-and-periodic upkeep of an existing corridor, and the word `mantenimiento` never appears — so the maintenance list missed it while every road signal fired, and it came out 常规项目. Added to the non-bypassable MAINTENANCE_ONLY_KEYWORDS: the title names carreteras, which trips a transport include-override that would wave a bypassable exclusion away.",
    country: "Colombia", scopeType: "works", governmentLevel: "federal",
  },
  {
    title: "CONTRATACIÓN, CONSTRUCCIÓN, OPERACIÓN Y MANTENIMIENTO DE LA CONCESIÓN VIAL DOBLE CALZADA RUTA DEL SOL SECTOR 2",
    expectedTier: "flagship",
    note: "The over-breadth control for the row above, and for the Portuguese O&M rule added the same day. A DBO road concession is the largest thing either country tenders and squarely what this platform exists to surface — the build scope has to keep it in, whatever upkeep words sit beside it. isConcessionWithBuildScope() is what does that; this pins it.",
    country: "Colombia", scopeType: "works", governmentLevel: "federal", estimatedValue: 400_000_000, currency: "USD",
  },
  // --- 小型工程 and the rules it needed (2026-09-19) ---
  // All four titles are verbatim from the user's own review of a real day.
  {
    title: "CONTRATACION DEL SERVICIO DE ALQUILER DE EXCAVADORA SOBRE ORUGA, SEG\u00daN TERMINOS DE REFERENCIA PARA LA OBRA: \"AMPLIACION DEL SERVICIO DE AGUA PARA RIEGO MEDIANTE LA CONSTRUCCION DE LA REPRESA SAPANCCOTA DEL DISTRITO DE PUCARA - PROVINCIA DE LAMPA - DEPARTAMENTO DE PUNO\", CORRESPONDIENTE A LA META: 00",
    expectedTier: "excluded",
    note: "Came out FLAGSHIP \u2014 the top tier \u2014 before EQUIPMENT_RENTAL_KEYWORDS, because the title names a dam. It is an excavator hired by the hour onto someone else's contract (user, 2026-09-19: \u79df\u8d41). These titles are always written as ALQUILER DE <machine> PARA LA OBRA <the entity's real project>, so reading the project as scope is reading the wrong noun in the sentence. Checked above hasIncludeOverride, which is where it reached from.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "EJECUCI\u00d3N DE OBRA IOAR: RENOVACION DE PUENTE; EN EL(LA) PUENTE RUMICHACA EN EL CENTRO POBLADO QUEROBAMBA, DISTRITO DE QUEROBAMBA, PROVINCIA SUCRE, DEPARTAMENTO AYACUCHO",
    expectedTier: "excluded",
    note: "Reached \u4e2d\u578b\u9879\u76ee on the word `puente`. PERU_MARGINAL_INVESTMENT was meant to catch exactly this and could not: the pattern was /\\bioa[ar]r\\b/, which demands FIVE characters \u2014 i, o, a, one of [a|r], r \u2014 and Peru prints the four-letter IOAR. The middle letter is optional now, so both IOAR and IOARR match.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal",
  },
  {
    title: "CONTRATACION DE TRANSFORMADOR DE DISTRIBUCION MONOFASICO (META: 006)",
    expectedTier: "excluded",
    note: "One pole-mounted unit (user: \u5c0f\u578b\u53d8\u538b\u5668). The phase qualifier is required by SMALL_TRANSFORMER_PATTERN and is the whole rule \u2014 electrical equipment is a priority industry here, so a substation transformer, a power transformer or a distribution-programme batch purchase names none of these and is untouched.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal",
  },
  {
    title: "MEJORAMIENTO DE LA RED DE FIBRA OPTICA DE 40 KM EN LA REGION LORETO",
    expectedTier: "standard",
    note: "The fibre cap (user, 2026-09-19: \u5149\u7ea4\u9879\u76ee\u9664\u975e\u6709\u8ddd\u79bb> 10000\u516c\u91cc\uff0c\u4e0d\u7136\u90fd\u5217\u5e38\u89c4\u9879\u76ee). $20M would otherwise put this in \u5927\u578b\u9879\u76ee on value alone; at 40 km it is a regional ring. The cap is distance-only and deliberately ignores value, which is what was asked for.",
    country: "Peru", scopeType: "works", governmentLevel: "state", estimatedValue: 20_000_000, currency: "USD",
  },
  {
    title: "INSTALACION DE CABLE SUBMARINO DE FIBRA OPTICA DE 12.000 KM",
    expectedTier: "significant",
    note: "The over-breadth control for the fibre bands, and for the number parser inside them. `12.000` is twelve THOUSAND in Spanish and Portuguese; the first version of parseDistanceNumber() read it as twelve and demoted a submarine cable to a campus job on a full stop. 中型 rather than 大型 at $400M is the rule working as specified: the user set 大型 at 30,000 km, and the bands are value-blind on purpose.",
    country: "Peru", scopeType: "works", governmentLevel: "federal", estimatedValue: 400_000_000, currency: "USD",
  },
  {
    title: "INSTALACION DE SISTEMA DE CABLE SUBMARINO DE FIBRA OPTICA DE 35.000 KM",
    expectedTier: "flagship",
    note: "The top fibre band (user, 2026-09-19: 3万公里以上算大型项目). Pinned beside the 12,000 km row so the boundary between 中型 and 大型 is a fixture rather than a reading of the code.",
    country: "Peru", scopeType: "works", governmentLevel: "federal", estimatedValue: 400_000_000, currency: "USD",
  },
  {
    title: "INSTALACION DE CABLE SUBMARINO DE FIBRA OPTICA ENTRE LIMA Y VALPARAISO",
    expectedTier: "significant",
    note: "骨干、海缆算中型项目 — qualifies with NO distance stated at all, and with no amount either. This is why the fibre rule is a determination and not a cap: a cap could only ever lower a tier, and this row has to be RAISED to 中型 from the 常规 the rest of the rules would give it.",
    country: "Peru", scopeType: "works", governmentLevel: "federal",
  },
  // Chilean printers (2026-10-02, user: 智利两条打印机误判 → 要补规则). Both
  // reached 大型项目 on the amount alone in the busca dry run of that day.
  {
    title: "SUMINISTROS ORIGINAL DE IMPRESORA PLOTTER Y OTROS",
    procedureType: "Licitación Pública Entre 100 y 1000 UTM (LE)",
    estimatedValue: 25_000_000,
    currency: "USD",
    expectedTier: "excluded",
    note: "Real row, 765-23-LE26 (CONADI). Printer consumables. The amount is itself wrong — an LE procedure is 100–1,000 UTM by law, so 25,000,000 entered as USD is 25 million pesos — but a published amount is judged as published (see the 1213444-23-LE26 fixture), so the printer rule is what excludes it.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["general"],
  },
  {
    title: "Adquisición del Servicio de Arriendo de Impresora",
    procedureType: "Licitación Pública Mayor a 5000 UTM (LR)",
    estimatedValue: 16_013_250,
    currency: "USD",
    expectedTier: "excluded",
    note: "Real row, 1122317-17-LR26 (ChileCompra). Printer rental.",
    country: "Chile", scopeType: "unknown", governmentLevel: "federal", industries: ["general"],
  },
  // Small pure works (user, 2026-10-02: 收紧小型土建/水工程入库, 用 250万). Real
  // rows from scripts/measure-small-works.ts over 2026-08-01 – 10-02, each
  // with the amount and currency as stored. See SMALL_WORKS_MIN_VALUE_USD.
  {
    title: "CONTRATAÇÃO DE EMPRESA DE ENGENHARIA ESPECIALIZADA PARA A CONSTRUÇÃO DE 01 (UMA) ESCOLA DE ENSINO FUNDAMENTAL - ESCOLA 13 SALAS, PADRÃO FNDE, TÉRREA, LOCALIZADA RUA MANOEL SANTIAGO DE OLIVEIRA, LOTEAMENTO SERRA DO MAROTO, GRAVATÁ-PE",
    procedureType: "Concorrência - Eletrônica",
    estimatedValue: 11_045_432.87,
    currency: "BRL",
    expectedTier: "excluded",
    note: "Real row, 11049830000120-1-000366/2026 (Gravatá). A 13-classroom school, ~$2.14M: above Brazil's $2M floor, below the $2.5M pure-works floor.",
    country: "Brazil", scopeType: "works", governmentLevel: "municipal", industries: ["construction"],
  },
  {
    title: "Construção do novo fórum da comarca de Abelardo Luz, no regime de empreitada por preço global, incluindo o fornecimento dos materiais, equipamentos e mão de obra necessários",
    procedureType: "Concorrência - Presencial",
    estimatedValue: 14_400_000,
    currency: "BRL",
    expectedTier: "standard",
    note: "Real row, 83845701000159-1-000065/2026 (TJ Santa Catarina). A courthouse just over the pure-works floor, so kept. The real R$13,054,418.01 read ~$2.53M–2.58M at BRL 5.16–5.05; at 5.41 (2026-11-01) it reads ~$2.41M, below the floor, so the amount here was raised to R$13.8M (~$2.55M) to keep testing the side of the floor this case was written for; at 5.61 (2026-11-13) that read ~$2.46M, so it is now R$14.4M (~$2.57M).",
    country: "Brazil", scopeType: "works", governmentLevel: "state", industries: ["construction"],
  },
  {
    title: "LICITACION DE OBRA PUBLICA- CONSTRUCCION DE PAVIMENTO FLEXIBLE EN EL SECTOR EL LLANO  PUENTE OSPINA DEL MUNICIPIO DE CACHIRA DEPARTAMENTO DE NORTE DE SANTANDER",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 4_692_951_346,
    currency: "COP",
    expectedTier: "excluded",
    note: "Real row, LP-SPPEE-03132-2026 (Norte de Santander). One sector's paving, ~$1.47M.",
    country: "Colombia", scopeType: "works", governmentLevel: "state", industries: ["construction"],
  },
  {
    title: "CONSTRUCCIÓN DE ESTRUCTURAS DE PROTECCIÓN PARA LA PREVENCIÓN Y MITIGACIÓN DE LOS EFECTOS CAUSADOS POR LA EROSIÓN COSTERA EN EL SECTOR PRIMERA ENSENADA",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 9_634_347_367,
    currency: "COP",
    expectedTier: "standard",
    note: "Real row, LP-007-2026 (Gobernación de Sucre). Coastal protection at ~$3.0M — above the pure-works floor, kept.",
    country: "Colombia", scopeType: "works", governmentLevel: "state", industries: ["construction"],
  },
  {
    title: "CONSTRUCCIÓN DEL BACHILLERATO NACIONAL MARGARITA MAZA EN NUEVO LAREDO",
    procedureType: "LICITACIÓN PÚBLICA",
    estimatedValue: 25_000_000,
    currency: "MXN",
    expectedTier: "excluded",
    note: "Real row, LO-87-Y05-928040996-N-5-2026 (ITIFE). One of eight identical state high-school builds, ~$1.43M.",
    country: "Mexico", scopeType: "works", governmentLevel: "state", industries: ["construction"],
    tenderNumber: "LO-87-Y05-928040996-N-5-2026",
  },
  {
    title: "RECONSTRUCCIÓN DEL CAMINO: KM 49+000 E.C. (HUAJUAPAN - OAXACA) - VILLA TEJUPAM D",
    procedureType: "INVITACIÓN A CUANDO MENOS TRES PERSONAS",
    expectedTier: "excluded",
    note: "Real row, IO-09-210-009000999-N-946-2026 (SICT). No amount, but let by invitation to three — the small-contract procedure — so the pure-works rule excludes it.",
    country: "Mexico", scopeType: "works", governmentLevel: "federal", industries: ["construction"],
    tenderNumber: "IO-09-210-009000999-N-946-2026",
  },
  {
    title: "CONSTRUCCIÓN Y DISEÑO DE 57.00 KM DEL TRAMO II SUBTRAMO: CHARCAS - VANEGAS",
    procedureType: "LICITACIÓN PÚBLICA",
    expectedTier: "standard",
    note: "Real row, LO-09-JZO-009JZO001-I-54-2026 (ATTRAPI). No amount, but a public tender: the invitation rule must not reach it.",
    country: "Mexico", scopeType: "works", governmentLevel: "federal", industries: ["construction"],
    tenderNumber: "LO-09-JZO-009JZO001-I-54-2026",
  },
  {
    title: "CONTRATACION DE LA EJECUCION DE LA OBRA DENOMINADA: CREACION DEL SISTEMA DE RIEGO DEL SECTOR COLCAS BAJO DEL CENTRO POBLADO DE COLCAS DEL DISTRITO DE HUARI - PROVINCIA DE HUARI - DEPARTAMENTO DE ANCASH CON CUI N 2505658",
    procedureType: "Licitación Pública",
    estimatedValue: 5_360_594.57,
    currency: "PEN",
    expectedTier: "excluded",
    note: "Real row, LP-SM-6-2026-MPHI/CS-1-1 (Huari). A village irrigation scheme, ~$1.6M.",
    country: "Peru", scopeType: "works", governmentLevel: "municipal", industries: ["water"],
  },
  {
    title: "CONTRATACION DE LA EJECUCION DE LA OBRA DENOMINADA: CREACION DEL SISTEMA DE RIEGO DEL SECTOR COLCAS BAJO DEL CENTRO POBLADO DE COLCAS DEL DISTRITO DE HUARI - PROVINCIA DE HUARI - DEPARTAMENTO DE ANCASH CON CUI N 2505658",
    procedureType: "Licitación Pública",
    estimatedValue: 5_360_594.57,
    currency: "PEN",
    expectedTier: "standard",
    note: "Guard, the row above moved to Argentina: Argentina is outside the pure-works floor (user, 2026-09-27: 我不想动现在的标准; water exempt from amounts there).",
    country: "Argentina", scopeType: "works", governmentLevel: "municipal", industries: ["water"],
  },
  {
    title: "ADQUISICION DE GRUPO ELECTROGENO PARA LA ESTACION DEL REBOMBEO RECTANGULAR DE LA EPS EMAPA PASCO S.A",
    procedureType: "Licitación Pública Abreviada",
    estimatedValue: 5_000_000,
    currency: "PEN",
    expectedTier: "standard",
    note: "Guard on a real title (LP-ABR-1-2026-EMAPA PASCO/OC-1, which published no amount): even if the tagger read it as pure water, a goods purchase is never caught by the pure-works floor.",
    country: "Peru", scopeType: "equipment", governmentLevel: "public_company", industries: ["water"],
  },
  // --- New-energy whitelist (user, 2026-10-04: 光伏、新能源项目是后续我们会关注的重点，
  // 优先白名单; 门槛 50 万美元 ← OK). See lib/new-energy.ts. Real SECOP II rows
  // from a twelve-month probe of PV procurement, values as published.
  {
    title: "SUMINISTRO; INSTALACIÓN Y PUESTA EN FUNCIONAMIENTO DE PANELES SOLARES FOTOVOLTAICOS PARA LA AUTOGENERACIÓN DE ENERGÍA; EN EL MUNICIPIO DE CRAVO NORTE; ARAUCA.",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 2_069_703_811,
    currency: "COP",
    structuredDurationDays: 180,
    expectedTier: "standard",
    note: "Real row LP-CN-003-2025, ~$647k. Under the $1M floor it was excluded; new energy is judged against $200k.",
    country: "Colombia", scopeType: "works", governmentLevel: "municipal", industries: ["power"],
  },
  {
    title: "IMPLEMENTACIÓN DE ENERGÍA ALTERNATIVAS MEDIANTE SISTEMAS FOTOVOLTAICOS EN DIFERENTES INSTITUCIONES EDUCATIVAS DEL MUNICIPIO DE ARAUCA; DEPARTAMENTO DE ARAUCA",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 3_152_430_591,
    currency: "COP",
    structuredDurationDays: 210,
    expectedTier: "standard",
    note: "Real row ARI.LP-014-2026, ~$985k. 'INSTITUCIONES EDUCATIVAS' is where the panels go, not a training kit — the not-list matches educational KITS and materials only.",
    country: "Colombia", scopeType: "works", governmentLevel: "public_company", industries: ["power"],
  },
  {
    title: "SUMINISTRO; INSTALACIÓN Y PUESTA EN FUNCIONAMIENTO DE PANELES SOLARES FOTOVOLTAICOS PARA LA AUTOGENERACIÓN DE ENERGÍA; EN EL MUNICIPIO DE CRAVO NORTE; ARAUCA.",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 2_069_703_811,
    currency: "COP",
    structuredDurationDays: 90,
    expectedTier: "standard",
    note: "Guard, the row above with a 90-day term: new energy is exempt from the 执行期少于150天 rule — a PV install is weeks of work however large.",
    country: "Colombia", scopeType: "works", governmentLevel: "municipal", industries: ["power"],
  },
  {
    title: "SUMINISTRO; INSTALACIÓN Y PUESTA EN FUNCIONAMIENTO DE PANELES SOLARES FOTOVOLTAICOS PARA LA AUTOGENERACIÓN DE ENERGÍA; EN EL MUNICIPIO DE CRAVO NORTE; ARAUCA.",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 500_000_000,
    currency: "COP",
    structuredDurationDays: 180,
    expectedTier: "excluded",
    note: "Guard, the row above at ~$156k: the whitelist lowers the floor (to $200k since 2026-10-04), it does not remove it.",
    country: "Colombia", scopeType: "works", governmentLevel: "municipal", industries: ["power"],
  },
  {
    title: "SUMINISTRO DE COMPONENTES DEL SISTEMA SOLAR FOTOVOLTAICO",
    summary: "CONTRATAR EL SUMINISTRO DE COMPONENTES DEL SISTEMA SOLAR FOTOVOLTAICO (CELDAS PANELES SOLARES, REGULACION, INVERSORES DE VOLTAJE, BANCO DE BATERIAS, GABINETES, CABLEADO, PROTECCIONES E INSTALACIONES ELECTRICAS INTERNAS) PARA PROCESOS DE FORMACION DEL CENTRO PARA LA INDUSTRIA PETROQUIMICA.",
    procedureType: "Licitación pública",
    estimatedValue: 2_323_106_005,
    currency: "COP",
    structuredDurationDays: 90,
    expectedTier: "excluded",
    note: "Real row LP-BLV-CPIP-001-2026 (SENA): PV components for a training centre (PARA PROCESOS DE FORMACION). Training kits are outside the whitelist, so the general rules — and the short-duration rule — still apply.",
    country: "Colombia", scopeType: "equipment", governmentLevel: "federal", industries: ["power"],
  },
  {
    title: "ADMINISTRACIÓN; OPERACIÓN Y MANTENIMIENTO DE LAS SOLUCIONES INDIVIDUALES SOLARES FOTOVOLTAICAS PARA LA GENERACION DE ENERGIA ELECTRICA EN ZONA RURAL DISPERSA DEL MUNICIPIO DE CRAVO NORTE; ARAUCA",
    procedureType: "Licitación pública",
    estimatedValue: 5_754_262_767,
    currency: "COP",
    structuredDurationDays: 3650,
    expectedTier: "excluded",
    note: "Real row LP-CN-002-2026: ten years of operating and maintaining installed PV. Upkeep is not the whitelist.",
    country: "Colombia", scopeType: "services", governmentLevel: "municipal", industries: ["power"],
  },
  {
    title: "ADQUISICIÓN E INSTALACIÓN DE SISTEMA DE ALMACENAMIENTO DE ENERGÍA EN BATERÍAS (BESS) PARA EL EDIFICIO INSTITUCIONAL",
    procedureType: "Licitación Pública",
    expectedTier: "standard",
    note: "Guard: battery storage with no published amount, in a country where no amount is not a keep signal (UNDISCLOSED_VALUE_IS_NOT_A_KEEP_SIGNAL). New energy keeps it as 常规 rather than deleting it.",
    country: "Chile", scopeType: "equipment", governmentLevel: "public_company", industries: ["power"],
  },
  {
    title: "Construção de usina solar fotovoltaica de 2,5 MWp para autoconsumo dos prédios públicos municipais",
    procedureType: "Concorrência - Eletrônica",
    estimatedValue: 4_200_000,
    currency: "BRL",
    expectedTier: "standard",
    note: "Guard: ~$810k. Brazil's own floor is $2M; new energy is judged against $200k.",
    country: "Brazil", scopeType: "works", governmentLevel: "municipal", industries: ["power", "construction"],
  },
  // No published amount: kept, never excluded (user, 2026-10-04: 要保障，没金额的
  // 这类项目，不被排除掉). Guards on the three no-amount rules a new-energy row
  // could otherwise meet.
  {
    title: "INSTALACIÓN DE SISTEMA FOTOVOLTAICO INTERCONECTADO A LA RED EN EDIFICIOS DE LA PRESIDENCIA MUNICIPAL",
    procedureType: "LICITACIÓN PÚBLICA NACIONAL",
    expectedTier: "standard",
    note: "Guard: Mexican municipal works, no amount — the municipal and undisclosed-value gates would exclude it; new energy is kept as 常规.",
    country: "Mexico", scopeType: "works", governmentLevel: "municipal", industries: ["power", "construction"],
  },
  {
    title: "ADQUISICION DE SISTEMA DE ENERGIA SOLAR FOTOVOLTAICA; EN EL(LA) PUESTO DE SALUD DEL DISTRITO DE YAULI, PROVINCIA HUANCAVELICA, DEPARTAMENTO HUANCAVELICA - IOARR",
    procedureType: "Licitación Pública",
    expectedTier: "standard",
    note: "Guard: a Peruvian IOARR with no amount is excluded as marginal investment (PERU_MARGINAL_INVESTMENT); new energy is not.",
    country: "Peru", scopeType: "equipment", governmentLevel: "municipal", industries: ["power"],
  },
  {
    title: "Execução de obra de instalação de sistema de geração de energia solar fotovoltaica nas escolas municipais",
    procedureType: "Concorrência - Eletrônica",
    expectedTier: "standard",
    note: "Guard: Brazilian municipal works with no amount; new energy is not 小型工程.",
    country: "Brazil", scopeType: "works", governmentLevel: "municipal", industries: ["power", "construction"],
  },
  {
    title: "IMPLEMENTAR SISTEMA FOTOVOLTAICO PARA SEDES DE LA RNEC",
    procedureType: "Licitación pública Obra Publica",
    estimatedValue: 1_209_600_000,
    currency: "COP",
    expectedTier: "standard",
    note: "Real SECOP II row (LP 01 DE 2026 FRR), ~$378k: kept since the new-energy floor went to $200k (user, 2026-10-04: 新能源门槛：降到20万).",
    country: "Colombia", scopeType: "works", governmentLevel: "federal", industries: ["power"],
  },
  // --- Dominican Republic (DGCP, staged 2026-10-04) — real rows from the first dry run.
  {
    title: "CONTRATACIÓN DE SUMINISTRO DE ALMUERZOS Y CENAS POR OCHO (8) MESES PARA LOS COLABORADORES",
    procedureType: "Licitación Pública Nacional",
    estimatedValue: 59_999_098,
    currency: "DOP",
    expectedTier: "excluded",
    note: "Real row PASAPORTES-CCC-LPN-2026-0002 (~$1.0M): staff meals are routine catering whatever the amount.",
    country: "Dominican Republic", scopeType: "services", governmentLevel: "federal", industries: ["general"],
  },
  {
    title: "CONSTRUCCION Y RECONSTRUCION DE CARRETERAS CON OBRAS COMPLEMENTARIAS DE DRENAJE EN LAS PROVINCIAS LA VEGA Y HATO MAYOR",
    procedureType: "Licitación Pública Nacional",
    estimatedValue: 1_387_071_900.75,
    currency: "DOP",
    expectedTier: "significant",
    note: "Real row MOPC-CCC-LPN-2026-0019, ~$23M road works by the Ministry of Public Works. 2026-10-10: 中型 — transport/works/water bands put $23M under the $30M 大型 floor.",
    country: "Dominican Republic", scopeType: "works", governmentLevel: "federal", industries: ["construction", "transportation", "water"],
  },
  // --- 2026-10-06: Mexico whitelist — 医疗设备、暖通空调、消防、机电, international, no amount (real Compras MX rows).
  {
    title: "ADQUISICIÓN DE SISTEMA AUTOMATIZADO DE SUPRESIÓN DE INCENDIOS",
    tenderNumber: "LA-50-GYR-050GYR975-T-9-2026",
    expectedTier: "standard",
    note: "IMSS, international (T), no amount: fire protection is on the Mexico whitelist (user, 2026-10-06: OK).",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE EQUIPOS DE AIRE ACONDICIONADO A",
    tenderNumber: "LA-50-GYR-050GYR975-T-3-2026",
    expectedTier: "standard",
    note: "IMSS, international (T): an HVAC PURCHASE. Was excluded as routine HVAC maintenance by the bare air-conditioning keyword.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN DE MOBILIARIO, EQUIPO E INSTRUMENTAL MÉDICO Y MATERIAL DE LABORATORIO",
    tenderNumber: "LA-85-W84-926005961-I-4-2026",
    expectedTier: "standard",
    note: "Sonora health department, international (I): medical equipment is on the Mexico whitelist, furniture in the same title notwithstanding.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "REMODELACIÓN Y EQUIPAMIENTO ESPECIALIDADES MÉDICAS GUADALAJARA, JAL. 2/A. VUELTA",
    tenderNumber: "LA-07-110-007000999-T-693-2026",
    expectedTier: "standard",
    note: "SEDENA, international (T): medical-specialties fit-out.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN, DE COMPONENTES DE AIRE ACONDICIONADO 2026 - 2027",
    tenderNumber: "LA-50-GYR-050GYR975-T-5-2026",
    expectedTier: "excluded",
    note: "The control: parts of the same equipment, same buyer, same export — not on the whitelist.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "PARA LA ADQUISICION DE INSUMOS Y CONSUMIBLES PARA EQUIPO MÉDICO",
    tenderNumber: "LA-50-GYR-050GYR012-T-136-2026",
    expectedTier: "excluded",
    note: "The control: consumables for medical equipment are not medical equipment.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "ADQUISICIÓN E INSTALACIÓN DE EQUIPOS INDUSTRIALES Y ELECTROMECÁNICOS",
    tenderNumber: "LA-51-GYN-051GYN010-N-112-2026",
    expectedTier: "excluded",
    note: "The control: a NATIONAL procedure (N). The whitelist is for international ones only, as offered.",
    country: "Mexico", scopeType: "equipment", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  // ---- 2026-10-10: insurance is routine service (user: 保险类服务归入日常服务排除), read from the title only. ----
  {
    title: "Contratación del servicio de seguros personales (Riesgos Humanos) para la Autoridad Portuaria Nacional",
    expectedTier: "excluded",
    note: "Peru SEACE, local dry run 2026-10-10: came out FLAGSHIP because the buyer's name reads as port infrastructure. It buys insurance.",
    country: "Peru", scopeType: "services", governmentLevel: "federal", procedureType: "Concurso Público",
  },
  {
    title: "SERVICIO DE SEGUROS PATRIMONIALES Y PERSONALES PARA ELECTRO ORIENTE S.A.",
    estimatedValue: 2_000_000, currency: "USD",
    expectedTier: "excluded",
    note: "Insurance over the US$1M floor is still insurance.",
    country: "Peru", scopeType: "services", governmentLevel: "federal", procedureType: "Concurso Público",
  },
  {
    title: "ADQUISICIÓN DE EQUIPOS DE IMAGENOLOGÍA PARA LA CAJA DE SEGURO SOCIAL",
    estimatedValue: 12_000_000, currency: "USD",
    expectedTier: "flagship",
    note: "The control: Caja de Seguro Social is Panama's social-security fund — a buyer, not insurance being bought.",
    country: "Panama", scopeType: "equipment", governmentLevel: "federal", procedureType: "Licitación por mejor valor",
  },
  {
    title: "CONSTRUCCIÓN DEL HOSPITAL GENERAL DE ZONA DEL INSTITUTO MEXICANO DEL SEGURO SOCIAL EN TAPACHULA",
    estimatedValue: 900_000_000, currency: "MXN",
    expectedTier: "flagship",
    note: "The control: IMSS named in the title.",
    country: "Mexico", scopeType: "works", governmentLevel: "federal", procedureType: "LICITACIÓN PÚBLICA",
  },
  {
    title: "SUMINISTRO SEGURO DE AGUA POTABLE PARA LA CIUDAD - CONSTRUCCIÓN DE PLANTA",
    estimatedValue: 8_000_000, currency: "USD",
    expectedTier: "significant",
    note: "The control: \"seguro\" as an adjective (safe), not insurance.",
    country: "Colombia", scopeType: "works", governmentLevel: "federal", procedureType: "Licitación pública",
  },
  // ---- 2026-10-10, user: 排除 — four kept rows. Values are illustrative and
  // deliberately large: these are excluded whatever the amount. ----
  {
    title: "(SG-621) APALANCAMIENTO 2027 VF PRESTAR EL SERVICIO INTEGRAL DE VIGILANCIA PARA LAS SEDES DEL IDEAM A NIVEL NACIONAL",
    estimatedValue: 5_000_000, currency: "USD",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. Guarding, with \"integral\" between the words.",
    country: "Colombia", scopeType: "services",
  },
  {
    title: "ADQUISICIÓN E INSTALACIÓN DEL SISTEMA INTEGRAL DE VIDEOVIGILANCIA PARA LA CIUDAD",
    estimatedValue: 5_000_000, currency: "USD",
    expectedTier: "significant",
    note: "The control: a videovigilancia system is equipment the user keeps.",
    country: "Colombia", scopeType: "equipment",
  },
  {
    title: "SUMINISTRO E INSTALACIÓN DE MOBILIARIO; EQUIPOS DE CÓMPUTO; ELEMENTOS; ACCESORIOS Y DISPOSITIVOS TECNOLÓGICOS",
    estimatedValue: 5_000_000, currency: "USD",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. Office furniture and computers together.",
    country: "Colombia", scopeType: "equipment",
  },
  {
    title: "Contratar el servicio de fiducia mercantil en virtud del cual se constituye el patrimonio autónomo para el recaudo, administración, inversión, giro y pago de los recursos",
    estimatedValue: 5_000_000, currency: "USD",
    expectedTier: "excluded",
    note: "Real Colombia title, user marked 排除. A trust (fiducia) service is a financial product.",
    country: "Colombia", scopeType: "services",
  },
  {
    title: "CONCESIÓN PARA LA CONSTRUCCIÓN, OPERACIÓN Y MANTENIMIENTO DE LA VÍA BUCARAMANGA - BARRANCABERMEJA",
    summary: "El concesionario deberá constituir una fiducia mercantil para administrar los recursos del proyecto.",
    estimatedValue: 400_000_000, currency: "USD",
    expectedTier: "flagship",
    note: "The control: a road concession whose summary requires the concessionaire to set up a fiducia. The fiducia rule reads the title only.",
    country: "Colombia", scopeType: "works",
  },
  {
    title: "PROGRAMA INTEGRAL DE SEGUROS DEL TREN INTERURBANO MÉXICO-TOLUCA 2026-2027",
    estimatedValue: 200_000_000, currency: "MXN",
    expectedTier: "excluded",
    note: "Real Mexico title, user marked 排除. Insurance for a railway, not the railway.",
    country: "Mexico", scopeType: "services",
  },
  // ---- 2026-10-11, user review of a night's excluded rows (1、2、3都做). ----
  {
    title: "AMPLIACIÓN Y REMODELACIÓN QUIRÓFANOS HGSMF NO. 12 AGUA PRIETA, SONORA",
    expectedTier: "standard",
    note: "Real Compras MX row (LO- public works, no amount). Hospital works in a Licitación Pública are kept at 常规.",
    country: "Mexico", scopeType: "works", procedureType: "LICITACIÓN PÚBLICA", tenderNumber: "LO-50-GYR-050GYR068-N-33-2026",
  },
  {
    title: "“UNIVERSIDAD ROSARIO CASTELLANOS SEDE ECATEPEC”",
    expectedTier: "standard",
    note: "Real Compras MX row: a university campus under a works number (LO-) with no trade word — kept, tagged construction.",
    country: "Mexico", scopeType: "works", procedureType: "LICITACIÓN PÚBLICA", tenderNumber: "LO-74-030-915109922-N-65-2026",
  },
  {
    title: "SUPERVISIÓN Y CONTROL DE OBRA HGR 260 CAMAS EN MORELIA, MICHOACÁN.",
    expectedTier: "excluded",
    note: "The control: supervising a hospital build is a service, not the build.",
    country: "Mexico", scopeType: "services", procedureType: "LICITACIÓN PÚBLICA", tenderNumber: "LO-50-GYR-050GYR119-T-67-2026",
  },
  {
    title: "IA-N119-2026 MANTENIMIENTO A EQUIPO MEDICO DEL HGZ # 3 HGOP # 7 Y HGZ # 18",
    expectedTier: "excluded",
    note: "The control: upkeep at a hospital, under a restricted invitation.",
    country: "Mexico", scopeType: "services", procedureType: "INVITACIÓN A CUANDO MENOS TRES PERSONAS", tenderNumber: "IA-50-GYR-050GYR008-N-119-2026",
  },
  {
    title: "Contratação de empresa especializada para a execução de obra/reforma para CONCLUSÃO DOS PRÉDIOS DE AULAS PRÁTICAS Q1, Q2, Q3 E Q4, DESTINADOS AO INSTITUTO DE QUÍMICA DA UFRRJ NO CAMPUS SEROPÉDICA.",
    estimatedValue: 14_600_000, currency: "BRL",
    expectedTier: "standard",
    note: "Real PNCP row: 'aulas' no longer excludes a building of US$2M or more.",
    country: "Brazil", scopeType: "works", procedureType: "Concorrência - Eletrônica",
  },
  {
    title: "CONSTRUCCIÓN DE DOS AULAS EN LA ESCUELA PRIMARIA RURAL",
    estimatedValue: 400_000, currency: "USD",
    expectedTier: "excluded",
    note: "The control: a village school's classrooms stay excluded.",
    country: "Colombia", scopeType: "works", procedureType: "Licitación pública",
  },
  {
    title: "ADQUISICIÓN DE SOFTWARES HIS-ESB-BI Y ERP PARA EL NUEVO HOSPITAL",
    estimatedValue: 19_380_000_000, currency: "CLP",
    expectedTier: "flagship",
    note: "Real Mercado Público row: a new hospital's whole information system (~US$20M) is kept.",
    country: "Chile", scopeType: "equipment", procedureType: "Licitación Pública Mayor a 5000 UTM (LR)",
  },
  {
    title: "ADQUISICIÓN DE SOFTWARE DE GESTIÓN DOCUMENTAL PARA LA MUNICIPALIDAD",
    estimatedValue: 8_000_000, currency: "USD",
    expectedTier: "excluded",
    note: "The control: any other software purchase stays excluded, whatever the amount.",
    country: "Chile", scopeType: "services", procedureType: "Licitación Pública Mayor a 5000 UTM (LR)",
  },
];
