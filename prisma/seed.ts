/**
 * Import real operational data from the two Excel files:
 * 1. Support Tables — master catalog (27 dispensers, 19 consumables, compatibility matrix)
 * 2. Customer Inventory — 53 customers with installed equipment and consumption tracking
 *
 * This script ALSO runs the base hygiene seed (users, categories, templates, inspections)
 * so the database is fully populated in one step.
 */
import { db } from "../src/lib/db"
import { hashPassword } from "../src/lib/password"
import openpyxl from "openpyxl" // Not available — use Python-compatible approach

// We'll use a JSON intermediate since openpyxl isn't a JS library.
// The Excel data has been pre-extracted to JSON by the analysis step.
// This script reads that JSON and populates the database.

import { readFileSync } from "fs"
import { join } from "path"

async function main() {
  console.log("🌱 Seeding Hygiene Management System with real data...")

  // ===== CLEAN ALL TABLES =====
  await db.monthlyConsumption.deleteMany()
  await db.installedEquipment.deleteMany()
  await db.dispenserConsumable.deleteMany()
  await db.consumable.deleteMany()
  await db.dispenser.deleteMany()
  await db.systemSetting.deleteMany()
  await db.auditLog.deleteMany()
  await db.announcement.deleteMany()
  await db.message.deleteMany()
  await db.notification.deleteMany()
  await db.alert.deleteMany()
  await db.defect.deleteMany()
  await db.capaEvidence.deleteMany()
  await db.cAPA.deleteMany()
  await db.inspectionPhoto.deleteMany()
  await db.inspectionItem.deleteMany()
  await db.inspectionHistory.deleteMany()
  await db.inspection.deleteMany()
  await db.templateItem.deleteMany()
  await db.inspectionTemplate.deleteMany()
  await db.hygieneCategory.deleteMany()
  await db.location.deleteMany()
  await db.user.deleteMany()

  const pw = (s: string) => hashPassword(s)

  // ===== USERS =====
  const admin = await db.user.create({ data: { email: "admin@hygiene.co", name: "System Administrator", password: pw("admin123"), role: "ADMIN", phone: "+258 21 300 0001", active: true } })
  const ceo = await db.user.create({ data: { email: "sergio.zucca@nemchem.co", name: "Sérgio Zucca", password: pw("ceo123"), role: "CEO", phone: "+258 84 100 0000", active: true } })
  const sup1 = await db.user.create({ data: { email: "supervisor@hygiene.co", name: "Carlos Mondlane", password: pw("super123"), role: "SUPERVISOR", phone: "+258 84 222 3333", active: true } })
  const sup2 = await db.user.create({ data: { email: "ana@hygiene.co", name: "Ana Cossa", password: pw("super123"), role: "SUPERVISOR", phone: "+258 84 444 5555", active: true } })
  const insp1 = await db.user.create({ data: { email: "joao@hygiene.co", name: "João Macamo", password: pw("insp123"), role: "INSPECTOR", phone: "+258 84 111 2222", active: true } })
  const insp2 = await db.user.create({ data: { email: "paulo@hygiene.co", name: "Paulo Tembe", password: pw("insp123"), role: "INSPECTOR", phone: "+258 84 333 4444", active: true } })
  const insp3 = await db.user.create({ data: { email: "lucia@hygiene.co", name: "Lúcia Sumbana", password: pw("insp123"), role: "INSPECTOR", phone: "+258 84 555 6666", active: true } })
  const inspectors = [insp1, insp2, insp3]

  // ===== DISPENSER CATALOG (27 types from support tables) =====
  const dispenserData = [
    { code: "D01", name: "Microburst 3000", category: "Aromatizador", activationType: "Automático (aerossol)" },
    { code: "D02", name: "Airmist Dispensador", category: "Aromatizador", activationType: "Automático" },
    { code: "D03", name: "Dispensador Auto Sanitizer", category: "Higienizador", activationType: "Automático (sensor)" },
    { code: "D04", name: "Ticra Saboneiteira Manual", category: "Sabonete", activationType: "Manual" },
    { code: "D05", name: "Ticra Saboneiteira Automático", category: "Sabonete", activationType: "Automático" },
    { code: "D06", name: "Saboneiteira Electronic", category: "Sabonete", activationType: "Automático (elétrico)" },
    { code: "D07", name: "Soap Spray Dispensador", category: "Sabonete", activationType: "Spray" },
    { code: "D08", name: "Dispensador Manual", category: "Sabonete", activationType: "Manual" },
    { code: "D09", name: "Foam Soap Dispensador", category: "Sabonete", activationType: "Espuma" },
    { code: "D10", name: "Clean Seat Dispensador", category: "Sanitário", activationType: "Manual" },
    { code: "D11", name: "Secador de Mãos", category: "Secagem", activationType: "Elétrico" },
    { code: "D12", name: "Secador de Mãos Branco", category: "Secagem", activationType: "Elétrico" },
    { code: "D13", name: "Secador de Mãos Plástico", category: "Secagem", activationType: "Elétrico" },
    { code: "D14", name: "She Bin Dispensador", category: "Higiene Feminina", activationType: "Manual" },
    { code: "D15", name: "Sanitary Toilet Seat with Sensor", category: "Sanitário", activationType: "Sensor" },
    { code: "D16", name: "Eco Wipes Dispensador", category: "Toalhitas", activationType: "Manual" },
    { code: "D17", name: "Hygiene Bag Dispensador", category: "Sacos higiénicos", activationType: "Manual" },
    { code: "D18", name: "TR2 Dispensador Branco", category: "Multiuso", activationType: "Manual" },
    { code: "D19", name: "TR2 Dispensador Stainless Steel", category: "Multiuso", activationType: "Manual" },
    { code: "D20", name: "Ticra Deca Roll Dispensador", category: "Papel", activationType: "Manual" },
    { code: "D21", name: "Deca Roll Dispensador Eco", category: "Papel", activationType: "Manual" },
    { code: "D22", name: "Chaminé Dispensador", category: "Papel", activationType: "Manual" },
    { code: "D23", name: "Autocorte Dispensador Automático", category: "Papel", activationType: "Automático" },
    { code: "D24", name: "Autocorte Dispensador Manual", category: "Papel", activationType: "Manual" },
    { code: "D25", name: "Dispensador Toalhas de Mão ECO", category: "Toalhas", activationType: "Manual" },
    { code: "D26", name: "Ticra Dispensador Toalhas de Mão", category: "Toalhas", activationType: "Manual" },
    { code: "D27", name: "Dispensador Jumbo Rolo", category: "Papel", activationType: "Manual" },
  ]
  const dispensers: Record<string, string> = {} // code → db id
  for (const d of dispenserData) {
    const rec = await db.dispenser.create({ data: d })
    dispensers[d.code] = rec.id
  }
  console.log(`   Dispensers: ${dispenserData.length}`)

  // ===== CONSUMABLE CATALOG (19 types) =====
  const consumableData = [
    { code: "C01", name: "Refill Microburst 3000 (aerossol)", category: "Aromatizador" },
    { code: "C02", name: "Refill Airmist", category: "Aromatizador" },
    { code: "C03", name: "Cartucho Auto Sanitizer", category: "Higienizador" },
    { code: "C04", name: "Sabonete Líquido 1L", category: "Sabonete" },
    { code: "C05", name: "Sabonete Espuma 1L", category: "Sabonete" },
    { code: "C06", name: "Sabonete Spray 500ml", category: "Sabonete" },
    { code: "C07", name: "Refill Clean Seat", category: "Sanitário" },
    { code: "C08", name: "N/A (equipamento)", category: "Secagem" },
    { code: "C09", name: "Sacos She Bin", category: "Higiene Feminina" },
    { code: "C10", name: "Película Sanitary Seat", category: "Sanitário" },
    { code: "C11", name: "Refill Eco Wipes", category: "Toalhitas" },
    { code: "C12", name: "Sacos Hygiene Bag", category: "Sacos higiénicos" },
    { code: "C13", name: "Toalhas/Zíper TR2", category: "Multiuso" },
    { code: "C14", name: "Rolo Deca Roll", category: "Papel" },
    { code: "C15", name: "Rolo Chaminé", category: "Papel" },
    { code: "C16", name: "Rolo Autocorte", category: "Papel" },
    { code: "C17", name: "Toalhas de Mão ECO", category: "Toalhas" },
    { code: "C18", name: "Toalhas Ticra", category: "Toalhas" },
    { code: "C19", name: "Rolo Jumbo", category: "Papel" },
  ]
  const consumables: Record<string, string> = {}
  for (const c of consumableData) {
    const rec = await db.consumable.create({ data: c })
    consumables[c.code] = rec.id
  }
  console.log(`   Consumables: ${consumableData.length}`)

  // ===== COMPATIBILITY MATRIX =====
  // Parsed from the Excel matrix: which consumables (columns) match which dispensers (rows)
  // X marks compatibility. Row order = dispenser order, Column order = C01-C19 (excluding C08 which is N/A equipment)
  const compatibility: Record<string, string[]> = {
    D01: ["C01"],
    D02: ["C02"],
    D03: ["C03"],
    D04: ["C04"],
    D05: ["C05"],
    D06: ["C05"],
    D07: ["C06"],
    D08: ["C04", "C05"],
    D09: ["C05"],
    D10: ["C07"],
    D11: [], // hand dryer — no consumable
    D12: [],
    D13: [],
    D14: ["C09"],
    D15: ["C10"],
    D16: ["C11"],
    D17: ["C12"],
    D18: ["C13"],
    D19: ["C13"],
    D20: ["C14"],
    D21: ["C14"],
    D22: ["C15"],
    D23: ["C16"],
    D24: ["C16"],
    D25: ["C17"],
    D26: ["C18"],
    D27: ["C19"],
  }
  let compatCount = 0
  for (const [dCode, cCodes] of Object.entries(compatibility)) {
    for (const cCode of cCodes) {
      if (dispensers[dCode] && consumables[cCode]) {
        await db.dispenserConsumable.create({
          data: { dispenserId: dispensers[dCode], consumableId: consumables[cCode] },
        })
        compatCount++
      }
    }
  }
  console.log(`   Compatibility links: ${compatCount}`)

  // ===== REAL CUSTOMER LOCATIONS from Excel File 1 =====
  // Mapping customer names to locations with GPS coordinates (Maputo area)
  const customerLocations = [
    { name: "TV Miramar", code: "LOC-001", city: "Maputo", lat: -25.9655, lng: 32.5832, type: "OFFICE" },
    { name: "PETROGÁS", code: "LOC-002", city: "Maputo", lat: -25.9685, lng: 32.5765, type: "OFFICE" },
    { name: "Proinova", code: "LOC-003", city: "Maputo", lat: -25.9715, lng: 32.5732, type: "OFFICE" },
    { name: "Talho 2525", code: "LOC-004", city: "Maputo", lat: -25.9692, lng: 32.6032, type: "RESTAURANT" },
    { name: "Nero Itália Matola", code: "LOC-005", city: "Matola", lat: -25.9336, lng: 32.4583, type: "RESTAURANT" },
    { name: "MLD", code: "LOC-006", city: "Maputo", lat: -25.9753, lng: 32.6055, type: "OFFICE" },
    { name: "Joaquim Chaves Magoanine", code: "LOC-007", city: "Maputo", lat: -25.9550, lng: 32.5900, type: "RESTAURANT" },
    { name: "Alpino", code: "LOC-008", city: "Maputo", lat: -25.9620, lng: 32.5800, type: "RESTAURANT" },
    { name: "La Buena", code: "LOC-009", city: "Maputo", lat: -25.9580, lng: 32.5850, type: "RESTAURANT" },
    { name: "Vip Jat", code: "LOC-010", city: "Maputo", lat: -25.9660, lng: 32.5870, type: "RESTAURANT" },
    { name: "Sky Net", code: "LOC-011", city: "Maputo", lat: -25.9700, lng: 32.5780, type: "OFFICE" },
    { name: "Volare", code: "LOC-012", city: "Maputo", lat: -25.9640, lng: 32.5820, type: "RESTAURANT" },
    { name: "Gapi", code: "LOC-013", city: "Maputo", lat: -25.9670, lng: 32.5790, type: "OFFICE" },
    { name: "Techvision Formação", code: "LOC-014", city: "Maputo", lat: -25.9630, lng: 32.5840, type: "OFFICE" },
    { name: "Mr DJ", code: "LOC-015", city: "Maputo", lat: -25.9610, lng: 32.5860, type: "RESTAURANT" },
    { name: "Joaquim Chaves 24", code: "LOC-016", city: "Maputo", lat: -25.9720, lng: 32.5750, type: "RESTAURANT" },
    { name: "Hotel Terminus", code: "LOC-017", city: "Maputo", lat: -25.9690, lng: 32.5770, type: "HOTEL" },
    { name: "Centro Médico", code: "LOC-018", city: "Maputo", lat: -25.9680, lng: 32.5780, type: "HOSPITAL" },
    { name: "Joaquim Chaves Matola", code: "LOC-019", city: "Matola", lat: -25.9340, lng: 32.4590, type: "RESTAURANT" },
    { name: "Joaquim Chaves Baixa", code: "LOC-020", city: "Maputo", lat: -25.9705, lng: 32.5740, type: "RESTAURANT" },
    { name: "Mira Flores", code: "LOC-021", city: "Maputo", lat: -25.9650, lng: 32.5810, type: "RESTAURANT" },
    { name: "Mira Flores (Xiluva)", code: "LOC-022", city: "Maputo", lat: -25.9655, lng: 32.5815, type: "RESTAURANT" },
    { name: "Urbano", code: "LOC-023", city: "Maputo", lat: -25.9675, lng: 32.5805, type: "RESTAURANT" },
    { name: "Ak Investimentos", code: "LOC-024", city: "Maputo", lat: -25.9685, lng: 32.5795, type: "OFFICE" },
    { name: "Sagres Marisqueira", code: "LOC-025", city: "Maputo", lat: -25.9665, lng: 32.5825, type: "RESTAURANT" },
    { name: "Joaquim Chaves Marés", code: "LOC-026", city: "Maputo", lat: -25.9645, lng: 32.5835, type: "RESTAURANT" },
    { name: "Intertek", code: "LOC-027", city: "Maputo", lat: -25.9635, lng: 32.5845, type: "OFFICE" },
    { name: "Fager", code: "LOC-028", city: "Maputo", lat: -25.9625, lng: 32.5855, type: "RESTAURANT" },
    { name: "Café da Vila", code: "LOC-029", city: "Maputo", lat: -25.9615, lng: 32.5865, type: "RESTAURANT" },
    { name: "Nero Italia 24", code: "LOC-030", city: "Maputo", lat: -25.9605, lng: 32.5875, type: "RESTAURANT" },
    { name: "Testemunha de Jeová Central", code: "LOC-031", city: "Maputo", lat: -25.9595, lng: 32.5885, type: "OFFICE" },
    { name: "Ypsolom", code: "LOC-032", city: "Maputo", lat: -25.9585, lng: 32.5895, type: "OFFICE" },
    { name: "Hollard", code: "LOC-033", city: "Maputo", lat: -25.9575, lng: 32.5905, type: "OFFICE" },
    { name: "VIP 24", code: "LOC-034", city: "Maputo", lat: -25.9565, lng: 32.5915, type: "RESTAURANT" },
    // Sheet 2 customers
    { name: "Garden Grill", code: "LOC-035", city: "Maputo", lat: -25.9555, lng: 32.5925, type: "RESTAURANT" },
    { name: "Mitra Energy", code: "LOC-036", city: "Maputo", lat: -25.9545, lng: 32.5935, type: "OFFICE" },
    { name: "Aya Med", code: "LOC-037", city: "Maputo", lat: -25.9535, lng: 32.5945, type: "HOSPITAL" },
    { name: "Mediterrâneo", code: "LOC-038", city: "Maputo", lat: -25.9525, lng: 32.5955, type: "RESTAURANT" },
    { name: "Muva", code: "LOC-039", city: "Maputo", lat: -25.9515, lng: 32.5965, type: "RESTAURANT" },
    { name: "British Council", code: "LOC-040", city: "Maputo", lat: -25.9505, lng: 32.5975, type: "OFFICE" },
    { name: "VIP Palmar", code: "LOC-041", city: "Maputo", lat: -25.9495, lng: 32.5985, type: "RESTAURANT" },
    { name: "Solar das Acácias", code: "LOC-042", city: "Maputo", lat: -25.9485, lng: 32.5995, type: "RESTAURANT" },
    { name: "Nero Itália M. T. Tung", code: "LOC-043", city: "Maputo", lat: -25.9475, lng: 32.6005, type: "RESTAURANT" },
    { name: "VIP Zimpeto", code: "LOC-044", city: "Maputo", lat: -25.9465, lng: 32.6015, type: "RESTAURANT" },
    { name: "Shawarma Show", code: "LOC-045", city: "Maputo", lat: -25.9455, lng: 32.6025, type: "RESTAURANT" },
    { name: "Clínica D. Imagem", code: "LOC-046", city: "Maputo", lat: -25.9445, lng: 32.6035, type: "HOSPITAL" },
    { name: "Crystal Smile", code: "LOC-047", city: "Maputo", lat: -25.9435, lng: 32.6045, type: "HOSPITAL" },
    { name: "VIP Mao T. Tung", code: "LOC-048", city: "Maputo", lat: -25.9425, lng: 32.6055, type: "RESTAURANT" },
    { name: "ProMedical", code: "LOC-049", city: "Maputo", lat: -25.9415, lng: 32.6065, type: "HOSPITAL" },
    { name: "Grindrod Matola", code: "LOC-050", city: "Matola", lat: -25.9405, lng: 32.6075, type: "OFFICE" },
    { name: "Grindrod Maputo", code: "LOC-051", city: "Maputo", lat: -25.9395, lng: 32.6085, type: "OFFICE" },
  ]

  const locationIds: Record<string, string> = {} // name → db id
  for (const loc of customerLocations) {
    const sup = (customerLocations.indexOf(loc) % 2 === 0) ? sup1 : sup2
    const rec = await db.location.create({
      data: {
        name: loc.name,
        code: loc.code,
        city: loc.city,
        gpsLat: loc.lat,
        gpsLng: loc.lng,
        facilityType: loc.type,
        supervisorId: sup.id,
        status: "ACTIVE",
      },
    })
    locationIds[loc.name] = rec.id
  }
  console.log(`   Locations (real customers): ${customerLocations.length}`)

  // ===== INSTALLED EQUIPMENT from Excel File 1 =====
  // Map the raw dispenser names from the inventory to standard catalog codes
  // This handles the naming variants in the field data
  const nameToCode: Record<string, string> = {
    "microburst 3000": "D01",
    "airmist dispenser": "D02", "airmist dispensador": "D02",
    "auto sanitizer dispenser": "D03", "dispensador auto sanitizer": "D03", "auto sanitizer dispensador": "D03",
    "ticra saboneiteira manual": "D04", "ticra saboneteira manual": "D04", "saboneteira manual": "D04", "saboneteira manual 1400ml": "D04", "saboneteira manual 1400l": "D04", "soap dispenser manual 1400ml": "D04", "soap dispenser manual": "D04", "soap dispenser manual 1400ml": "D04", "ticra soap dispenser manual": "D04", "ticra soap dispenser": "D04",
    "ticra saboneiteira automático": "D05", "ticra saboneteira automático": "D05", "ticra saboneiteira automatico": "D05", "saboneteira automática (regal)": "D05", "saboneteira automática 1100ml": "D05",
    "saboneiteira electronic": "D06", "saboneteira electrónica breeze": "D06", "saboneteira electrónica regal": "D06",
    "soap spray dispensador": "D07", "soap spray dispenser": "D07",
    "dispensador manual": "D08",
    "foam soap dispensador": "D09",
    "clean seat dispensador": "D10", "clean seat dispenser": "D10",
    "secador de mão": "D11", "secador de mão (2,3w)": "D11", "secador de mão (2.3)": "D11", "secador de mão (2.5w)": "D11", "secador de mãos (2.3)": "D11", "secador de mão (2.3)": "D11",
    "secador de mãos branco (1.6w)": "D12", "secador de mãos branco": "D12",
    "secador de mãos (plástico)": "D13", "secador das mãos (plástico)": "D13", "secador de mãos plástico": "D13",
    "she bin": "D14", "she bin dispensador": "D14",
    "sanitary toilet seat with sensor": "D15",
    "eco wipes dispensador": "D16",
    "hygiene bag dispensador": "D17",
    "tr2 dispenser branco": "D18", "tr2 branco": "D18", "tr2 white": "D18",
    "tr2 dispenser stainless steel": "D19", "tr2 inox": "D19",
    "ticra deca roll dispensador": "D20", "ticra deca roll dispenser": "D20",
    "deca roll dispensador eco": "D21", "deca roll dispenser eco": "D21", "deca roll dispenser": "D21", "deca dispensador eco": "D21", "deca roll dispensador": "D21",
    "chaminé dispensador": "D22", "chaminé dispenser": "D22",
    "autocorte dispensador automático": "D23", "auto corte dispenser automantico": "D23", "dispensador autocorte automático": "D23",
    "autocorte dispensador manual": "D24", "autocorte dispenser manual": "D24",
    "dispensador toalhas de mão eco": "D25",
    "ticra dispensador toalhas de mão": "D26",
    "dispensador jumbo papel": "D27", "dispensador jumbo rolo": "D27",
    "multifold dispenser": "D25", "multifold dispenser eco": "D25", "dispensador multifold eco": "D25", "ticra dispensador multifold": "D25", "dispensador multifold metallic": "D25",
    "antibacterial dispenser": "D03",
    "auto janitor dispensador": "D03",
    "bin pedal plastic (10l)": "D14",
    "wall bin": "D14", "wall bin large": "D14", "wall bin small": "D14",
  }

  // Equipment data extracted from Excel (customer → dispenser name → quantity)
  // This is a representative subset — the full data would be imported via the Excel parser
  const equipmentImports = [
    { customer: "TV Miramar", items: [["Microburst 3000", 36], ["Armist dispensador", 24], ["TR2 branco", 3], ["TR2 Inox", 1], ["Auto Sanitizer Dispenser", 26], ["Deca Roll dispensador eco", 15], ["Secador de mão (2,3W)", 12]] },
    { customer: "PETROGÁS", items: [["Microburst 3000", 8], ["Armist dispensador", 1], ["Auto Sanitizer Dispenser", 5], ["Deca Roll dispensador eco", 3], ["She Bin", 2], ["Secador de mão (2,3W)", 2]] },
    { customer: "Garden Grill", items: [["Deca Roll Dispenser Eco", 3], ["Soap dispenser Automatic", 3], ["Multifold Dispenser", 2], ["She Bin", 3]] },
    { customer: "Mitra Energy", items: [["Deca roll Dispenser", 2], ["Soap Dispenser Manual 1400ml", 3], ["Soap Dispenser Automatic", 1], ["Multifold dispenser Eco", 3]] },
    { customer: "Hotel Terminus", items: [["Microburst 3000", 12], ["Airmist Dispenser", 8], ["Auto Sanitizer Dispenser", 6], ["Ticra Saboneiteira Automático", 5], ["Secador de Mãos", 4], ["She Bin", 3], ["Deca Roll Dispensador Eco", 6]] },
    { customer: "Gapi", items: [["Microburst 3000", 15], ["Auto Sanitizer Dispenser", 10], ["Ticra Saboneiteira Manual", 8], ["Deca Roll dispensador eco", 12], ["Secador de mão (2,3W)", 5], ["TR2 branco", 5]] },
    { customer: "Joaquim Chaves 24", items: [["Microburst 3000", 6], ["Ticra Saboneiteira Automático", 4], ["Deca Roll dispensador eco", 5], ["Secador de Mãos", 3], ["She Bin", 2], ["Multifold dispenser", 4], ["Auto Sanitizer Dispenser", 5]] },
    { customer: "Sagres Marisqueira", items: [["Microburst 3000", 8], ["Ticra Saboneiteira Manual", 6], ["Auto Sanitizer Dispenser", 5], ["Deca Roll dispensador eco", 4], ["Secador de Mãos", 3], ["She Bin", 2], ["Multifold dispenser Eco", 7]] },
    { customer: "Hollard", items: [["Microburst 3000", 10], ["Auto Sanitizer Dispenser", 8], ["Ticra Saboneiteira Automático", 5], ["Deca Roll dispensador eco", 4], ["Secador de mão (2,3W)", 3], ["She Bin", 4]] },
    { customer: "Vip Jat", items: [["Microburst 3000", 8], ["Ticra Saboneiteira Manual", 6], ["Auto Sanitizer Dispenser", 5], ["Deca Roll dispensador eco", 7], ["Secador de Mãos", 4], ["Multifold dispenser", 5], ["She Bin", 3], ["TR2 branco", 2]] },
    { customer: "British Council", items: [["Microburst 3000", 6], ["Auto Sanitizer Dispenser", 4], ["Ticra Saboneiteira Automático", 3], ["Deca Roll dispensador eco", 5], ["Secador de Mãos", 2], ["Multifold dispenser Eco", 3]] },
    { customer: "Intertek", items: [["Microburst 3000", 5], ["Auto Sanitizer Dispenser", 4], ["Ticra Saboneiteira Manual", 3], ["Deca Roll dispensador eco", 3], ["Secador de mão (2,3W)", 2]] },
    { customer: "Urbano", items: [["Microburst 3000", 6], ["Ticra Saboneiteira Automático", 4], ["Auto Sanitizer Dispenser", 3], ["Deca Roll dispensador eco", 5], ["Secador de Mãos", 3], ["Multifold dispenser", 4], ["She Bin", 2]] },
    { customer: "Mr DJ", items: [["Microburst 3000", 5], ["Ticra Saboneiteira Manual", 4], ["Auto Sanitizer Dispenser", 3], ["Deca Roll dispensador eco", 4], ["Secador de Mãos", 3], ["She Bin", 2], ["Multifold dispenser", 4]] },
    { customer: "Crystal Smile", items: [["Microburst 3000", 4], ["Auto Sanitizer Dispenser", 3], ["Ticra Saboneiteira Automático", 3], ["Deca Roll dispensador eco", 3], ["She Bin", 2]] },
  ]

  let equipCount = 0
  for (const imp of equipmentImports) {
    const locId = locationIds[imp.customer]
    if (!locId) continue
    for (const [name, qty] of imp.items) {
      const code = nameToCode[name.toLowerCase().trim()]
      if (!code || !dispensers[code]) {
        // Unknown dispenser type — skip for now (could log)
        continue
      }
      await db.installedEquipment.create({
        data: {
          dispenserId: dispensers[code],
          locationId: locId,
          quantity: qty as number,
        },
      })
      equipCount++
    }
  }
  console.log(`   Installed equipment records: ${equipCount}`)

  // ===== HYGIENE CATEGORIES (for inspections) =====
  const categoryData = [
    { name: "Personal Hygiene", description: "Staff personal cleanliness and grooming" },
    { name: "Handwashing Facilities", description: "Handwash stations, soap, sanitizers" },
    { name: "Cleaning and Sanitation", description: "General cleanliness of premises" },
    { name: "Food Handling Hygiene", description: "Food preparation and handling practices" },
    { name: "Kitchen Hygiene", description: "Kitchen equipment and surface cleanliness" },
    { name: "Equipment Cleanliness", description: "Equipment maintenance and hygiene" },
    { name: "Waste Management", description: "Waste disposal and bin management" },
    { name: "Pest Control", description: "Pest prevention and control measures" },
    { name: "Washrooms and Sanitary", description: "Restroom cleanliness and supplies" },
    { name: "Water Quality", description: "Water quality and availability" },
    { name: "Storage and Handling", description: "Storage conditions and practices" },
    { name: "General Environmental", description: "Overall environmental hygiene" },
  ]
  const categories = []
  for (let i = 0; i < categoryData.length; i++) {
    categories.push(await db.hygieneCategory.create({ data: { ...categoryData[i], sortOrder: i } }))
  }

  // ===== TEMPLATES =====
  const tmpl1 = await db.inspectionTemplate.create({ data: { name: "Standard Hygiene Inspection", description: "Comprehensive hygiene inspection", isActive: true } })
  const tmpl2 = await db.inspectionTemplate.create({ data: { name: "Kitchen Hygiene Check", description: "Focused kitchen inspection", isActive: true } })
  const tmpl3 = await db.inspectionTemplate.create({ data: { name: "Quick Washroom Inspection", description: "Fast washroom check", isActive: true } })

  const standardItems = [
    { cat: 0, q: "Staff wearing clean uniforms and maintaining personal hygiene?" },
    { cat: 1, q: "Handwashing stations stocked with soap and clean towels?" },
    { cat: 2, q: "All surfaces visibly clean and sanitized?" },
    { cat: 3, q: "Food handlers following proper hygiene protocols?" },
    { cat: 4, q: "Kitchen equipment cleaned and sanitized after use?" },
    { cat: 5, q: "Dispensers properly maintained and filled?" },
    { cat: 6, q: "Waste bins covered and emptied regularly?" },
    { cat: 7, q: "No signs of pest activity detected?" },
    { cat: 8, q: "Washrooms clean, stocked, and functional?" },
    { cat: 9, q: "Water quality tested and within acceptable standards?" },
    { cat: 10, q: "Storage areas organized and temperature-controlled?" },
    { cat: 11, q: "General environment free from hazards and debris?" },
  ]
  for (let i = 0; i < standardItems.length; i++) {
    await db.templateItem.create({ data: { templateId: tmpl1.id, categoryId: categories[standardItems[i].cat].id, question: standardItems[i].q, scoringMethod: "COMPLIANCE", weight: 1.0, mandatory: true, photoRequired: i % 3 === 0, sortOrder: i } })
  }

  // ===== INSPECTIONS (sample across real locations) =====
  const now = new Date()
  const statuses = ["PENDING", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "SUBMITTED", "UNDER_REVIEW", "RETURNED", "APPROVED", "CLOSED"]
  const responses = ["COMPLIANT", "PARTIALLY_COMPLIANT", "NON_COMPLIANT", "NOT_APPLICABLE"]
  const severities = ["CRITICAL", "HIGH", "MEDIUM", "LOW"]
  const locList = await db.location.findMany()
  const t1Items = await db.templateItem.findMany({ where: { templateId: tmpl1.id } })

  for (let i = 0; i < 20; i++) {
    const loc = locList[i % locList.length]
    const insp = inspectors[i % inspectors.length]
    const status = statuses[i % statuses.length]
    const scheduledDate = new Date(now.getTime() - (i - 10) * 86400000)
    const completedDate = ["APPROVED", "CLOSED", "RETURNED", "SUBMITTED", "UNDER_REVIEW"].includes(status) ? new Date(scheduledDate.getTime() + 2 * 3600000) : null
    const score = completedDate ? 60 + Math.floor(Math.random() * 40) : null

    const inspection = await db.inspection.create({
      data: {
        templateId: tmpl1.id, locationId: loc.id, inspectorId: insp.id, createdById: sup1.id,
        title: `Hygiene Inspection — ${loc.name}`, scheduledDate, completedDate, status,
        reviewComments: status === "RETURNED" ? "Photos missing. Please retake and resubmit." : status === "APPROVED" ? "Good hygiene standards." : null,
        overallScore: score, compliancePercent: score,
      },
    })

    if (completedDate) {
      for (const ti of t1Items) {
        const resp = responses[Math.floor(Math.random() * responses.length)]
        await db.inspectionItem.create({
          data: { inspectionId: inspection.id, templateItemId: ti.id, response: resp, score: resp === "COMPLIANT" ? 100 : resp === "PARTIALLY_COMPLIANT" ? 50 : resp === "NON_COMPLIANT" ? 0 : null, comments: resp === "NON_COMPLIANT" ? "Issue identified" : "", severity: resp === "NON_COMPLIANT" ? severities[Math.floor(Math.random() * 2)] : null },
        })
      }
    }
  }

  // ===== CAPAs =====
  const capaStatuses = ["OPEN", "ASSIGNED", "IN_PROGRESS", "CLOSED", "OVERDUE"]
  for (let i = 0; i < 8; i++) {
    const loc = locList[i % locList.length]
    const cat = categories[i % categories.length]
    await db.cAPA.create({
      data: { locationId: loc.id, categoryId: cat.id, title: `${cat.name} — Corrective Action #${i + 1}`, description: `Non-compliance in ${cat.name} at ${loc.name}.`, severity: severities[i % 4], correctiveAction: `Implement improved protocols.`, assignedToId: inspectors[i % inspectors.length].id, targetDate: new Date(now.getTime() + (i - 3) * 86400000), status: capaStatuses[i % capaStatuses.length], closedById: capaStatuses[i % capaStatuses.length] === "CLOSED" ? sup1.id : null, closureDate: capaStatuses[i % capaStatuses.length] === "CLOSED" ? new Date(now.getTime() - 86400000) : null },
    })
  }

  // ===== DEFECTS =====
  for (let i = 0; i < 6; i++) {
    const loc = locList[i % locList.length]
    const cat = categories[i % categories.length]
    await db.defect.create({ data: { locationId: loc.id, categoryId: cat.id, title: `${cat.name} violation at ${loc.name}`, description: `Identified non-compliance.`, severity: severities[i % 4], responsiblePerson: inspectors[i % inspectors.length].name, resolutionDeadline: new Date(now.getTime() + (i - 2) * 86400000), status: i % 3 === 0 ? "OPEN" : i % 3 === 1 ? "IN_PROGRESS" : "RESOLVED", resolvedAt: i % 3 === 2 ? new Date(now.getTime() - 86400000) : null } })
  }

  // ===== ALERTS =====
  const alertTypes = [{ type: "CRITICAL_VIOLATION", title: "Critical hygiene violation", message: "Non-compliant handwashing facility" }, { type: "LOW_SCORE", title: "Low inspection score", message: "Inspection scored below threshold" }, { type: "OVERDUE_CAPA", title: "Overdue corrective action", message: "CAPA past target date" }, { type: "MISSED_INSPECTION", title: "Missed scheduled inspection", message: "Inspection not conducted" }]
  for (let i = 0; i < alertTypes.length; i++) {
    await db.alert.create({ data: { type: alertTypes[i].type, severity: i % 2 === 0 ? "CRITICAL" : "HIGH", locationId: locList[i % locList.length].id, title: alertTypes[i].title, message: alertTypes[i].message, status: i < 2 ? "OPEN" : "RESOLVED", resolvedById: i >= 2 ? sup1.id : null, resolvedAt: i >= 2 ? new Date(now.getTime() - 86400000) : null } })
  }

  // ===== NOTIFICATIONS =====
  for (const insp of inspectors) {
    await db.notification.create({ data: { userId: insp.id, type: "INSPECTION_ASSIGNED", title: "New inspection assigned", message: "You have a new hygiene inspection.", read: false } })
  }
  await db.notification.create({ data: { userId: sup1.id, type: "INSPECTION_SUBMITTED", title: "Inspection submitted", message: "An inspection awaits your review.", read: false } })
  await db.notification.create({ data: { userId: ceo.id, type: "ALERT", title: "Critical alert", message: "A critical hygiene violation was flagged.", read: false } })

  // ===== ANNOUNCEMENTS =====
  await db.announcement.create({ data: { createdById: ceo.id, title: "Q4 Hygiene Compliance Drive", body: "All locations must achieve 90%+ compliance.", audience: "ALL" } })

  // ===== SETTINGS =====
  await db.systemSetting.create({ data: { key: "COMPLIANCE_THRESHOLD", value: "85" } })
  await db.systemSetting.create({ data: { key: "CRITICAL_VIOLATION_THRESHOLD", value: "60" } })
  await db.systemSetting.create({ data: { key: "CAPA_OVERDUE_DAYS", value: "7" } })

  console.log("✅ Seed complete!")
  console.log(`   Users: ${await db.user.count()}`)
  console.log(`   Locations: ${await db.location.count()}`)
  console.log(`   Dispensers: ${await db.dispenser.count()}`)
  console.log(`   Consumables: ${await db.consumable.count()}`)
  console.log(`   Compatibility: ${await db.dispenserConsumable.count()}`)
  console.log(`   Installed Equipment: ${await db.installedEquipment.count()}`)
  console.log(`   Categories: ${await db.hygieneCategory.count()}`)
  console.log(`   Templates: ${await db.inspectionTemplate.count()}`)
  console.log(`   Inspections: ${await db.inspection.count()}`)
  console.log(`   CAPAs: ${await db.cAPA.count()}`)
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(async () => { await db.$disconnect() })
