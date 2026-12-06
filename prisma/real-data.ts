/**
 * REAL customer inventory — generated from
 * "Inventário e controlo de consumo de Clientes.xlsx" (UPDATED 1 + UPDATED 2).
 *
 * 52 customers · 274 equipment lines ·
 * 1182 installed units.
 *
 * rawName keeps the exact wording used in the field spreadsheet (including
 * notes like "2 tampas broken") so no information is lost; the seed maps each
 * line to a standard catalogue dispenser code and stores the raw name in
 * InstalledEquipment.notes.
 *
 * DO NOT EDIT BY HAND — regenerate with scripts/generate_real_data_ts.py
 */

export interface RealEquipmentLine {
  rawName: string
  qty: number
}

export interface RealCustomer {
  name: string
  lines: RealEquipmentLine[]
}

export const REAL_CUSTOMERS: RealCustomer[] = [
  {
    name: "TV Miramar",
    lines: [
      { rawName: "Microburst 3000", qty: 36 },
      { rawName: "Armist dispensador", qty: 24 },
      { rawName: "TR2 branco", qty: 3 },
      { rawName: "TR2 Inox", qty: 1 },
      { rawName: "Auto Sanitizer Dispenser", qty: 26 },
      { rawName: "Deca Roll dispensador eco", qty: 15 },
      { rawName: "Secador de mão (2,3W)", qty: 12 },
    ],
  },
  {
    name: "PETROGÁS",
    lines: [
      { rawName: "Microburst 3000", qty: 8 },
      { rawName: "Armist dispensador", qty: 1 },
      { rawName: "Ticra saboneteira manual", qty: 7 },
      { rawName: "Ticra Deca Roll dispensador", qty: 1 },
      { rawName: "Chaminé dispensador", qty: 2 },
      { rawName: "Dispensador Multifold eco", qty: 3 },
      { rawName: "Secador de mãos Branco (1.6W)", qty: 1 },
    ],
  },
  {
    name: "Proinova",
    lines: [
      { rawName: "Armist dispensador", qty: 3 },
      { rawName: "Dispensador auto sanitizer", qty: 1 },
      { rawName: "Deca roll dispensador eco", qty: 5 },
      { rawName: "Ticra saboneteira manual", qty: 4 },
      { rawName: "Bin pedal plastic (10L)", qty: 5 },
    ],
  },
  {
    name: "Talho 2525",
    lines: [
      { rawName: "Microburst 3000", qty: 2 },
      { rawName: "Armist dispensador", qty: 1 },
      { rawName: "Dispensador Multifold eco", qty: 1 },
    ],
  },
  {
    name: "Nero Itália Matola",
    lines: [
      { rawName: "Armist dispensador", qty: 4 },
      { rawName: "Ticra saboneteira manual", qty: 1 },
      { rawName: "Saboneteira manual 1400ml", qty: 1 },
      { rawName: "Dispensador Multifold eco", qty: 1 },
    ],
  },
  {
    name: "MLD",
    lines: [
      { rawName: "Microburst 3000", qty: 8 },
      { rawName: "Armist dispensador", qty: 1 },
      { rawName: "Dispensador Multifold eco", qty: 2 },
      { rawName: "Ticra saboneteira manual", qty: 2 },
      { rawName: "Saboneteira electrónica Breeze", qty: 1 },
    ],
  },
  {
    name: "Joaquim Chaves Magoanine",
    lines: [
      { rawName: "Ticra Deca roll dispensador", qty: 2 },
      { rawName: "Ticra dispensador multifold", qty: 2 },
    ],
  },
  {
    name: "Alpino",
    lines: [
      { rawName: "Microburst 3000", qty: 1 },
      { rawName: "Armist dispensador", qty: 1 },
      { rawName: "Deca roll dispensador eco", qty: 2 },
      { rawName: "Saboneteira manual 1400ml", qty: 3 },
      { rawName: "Chaminé dispensador", qty: 1 },
      { rawName: "She bin", qty: 1 },
    ],
  },
  {
    name: "La Buena",
    lines: [
      { rawName: "Microburst 3000 (2 tampas broken)", qty: 3 },
      { rawName: "Dispensador auto sanitizer", qty: 2 },
      { rawName: "Ticra saboneteira manual", qty: 1 },
      { rawName: "Dispensador Multifold eco", qty: 1 },
    ],
  },
  {
    name: "Vip Jat",
    lines: [
      { rawName: "Microburst 3000", qty: 3 },
      { rawName: "Dispensador auto sanitizer", qty: 6 },
      { rawName: "Deca roll dispensador eco", qty: 4 },
      { rawName: "Ticra saboneteira manual", qty: 3 },
      { rawName: "Saboneteira electrónica regal", qty: 10 },
      { rawName: "Saboneteira manual 1400ml", qty: 7 },
      { rawName: "Chaminé dispensador", qty: 1 },
      { rawName: "Dispensador Multifold metallic", qty: 6 },
    ],
  },
  {
    name: "Sky Net",
    lines: [
      { rawName: "Armist dispensador", qty: 2 },
      { rawName: "Deca roll dispensador eco", qty: 2 },
      { rawName: "Saboneteira electrónica regal", qty: 2 },
      { rawName: "Saboneteira manual 1400ml", qty: 1 },
      { rawName: "Autocorte dispensador automático", qty: 1 },
    ],
  },
  {
    name: "Volare",
    lines: [
      { rawName: "Microburst 3000", qty: 2 },
      { rawName: "Dispensador Auto sanitizer", qty: 3 },
      { rawName: "Deca roll dispensador eco", qty: 2 },
      { rawName: "Dispensador Multifold eco", qty: 2 },
    ],
  },
  {
    name: "Gapi",
    lines: [
      { rawName: "Microburst 3000", qty: 5 },
      { rawName: "Dispensador auto sanitizer", qty: 1 },
      { rawName: "Secador de mãos (2.3)", qty: 3 },
      { rawName: "Deca dispensador eco", qty: 16 },
      { rawName: "Ticra saboneteira automático", qty: 3 },
      { rawName: "Soap spray dispensador", qty: 3 },
      { rawName: "AutoCorte dispensador automático", qty: 6 },
      { rawName: "Ticra saboneteira manual", qty: 5 },
      { rawName: "Saboneteira manual", qty: 5 },
      { rawName: "Wall bin large", qty: 5 },
      { rawName: "Antibacterial dispenser", qty: 2 },
      { rawName: "Saboneteira manual 1400ml", qty: 1 },
    ],
  },
  {
    name: "Techvision formação",
    lines: [
      { rawName: "Ticra deca roll dispensador", qty: 5 },
      { rawName: "Ticra saboneteira manual", qty: 5 },
      { rawName: "Armist dispensador", qty: 4 },
      { rawName: "Chaminé dispensador", qty: 5 },
    ],
  },
  {
    name: "Mr DJ",
    lines: [
      { rawName: "Soap spray dispensador", qty: 6 },
      { rawName: "Dispensador autocorte automático", qty: 3 },
      { rawName: "Microburst 3000", qty: 3 },
      { rawName: "Armist dispensador", qty: 1 },
      { rawName: "Saboneteira automática 1100ml", qty: 3 },
      { rawName: "Deca Roll dispensador eco", qty: 6 },
      { rawName: "She bin", qty: 3 },
    ],
  },
  {
    name: "Joaquim Chaves 24",
    lines: [
      { rawName: "Armist dispensador", qty: 5 },
      { rawName: "Soap spray dispensador", qty: 5 },
      { rawName: "Deca roll dispensador eco", qty: 4 },
      { rawName: "Ticra Saboneteira automática", qty: 1 },
      { rawName: "Dispensador Multifold eco", qty: 10 },
      { rawName: "Dispensador autocorte automático", qty: 4 },
    ],
  },
  {
    name: "Hotel Terminus",
    lines: [
      { rawName: "Microburst 3000", qty: 4 },
      { rawName: "Armist dispensador", qty: 6 },
      { rawName: "Deca roll dispensador eco", qty: 10 },
      { rawName: "Saboneteira manual 1400ml", qty: 10 },
      { rawName: "Saboneteira automática (regal)", qty: 4 },
      { rawName: "Dispensador autocorte automático", qty: 8 },
      { rawName: "Secador de mão (2.3)", qty: 2 },
    ],
  },
  {
    name: "Centro Médico",
    lines: [
      { rawName: "Soap spray dispensador", qty: 12 },
      { rawName: "Microburst 3000", qty: 1 },
      { rawName: "Armist dispensador", qty: 1 },
      { rawName: "Soap spray dispenser", qty: 12 },
      { rawName: "Microburst 3000", qty: 1 },
      { rawName: "Armist dispenser", qty: 1 },
    ],
  },
  {
    name: "Joaquim Chaves Matola",
    lines: [
      { rawName: "Armist dispensador", qty: 3 },
    ],
  },
  {
    name: "Joaquim Chaves Baixa",
    lines: [
      { rawName: "Armist dispensador", qty: 2 },
      { rawName: "Ticra saboneteira manual", qty: 6 },
      { rawName: "Deca roll dispensador eco", qty: 2 },
      { rawName: "Dispensador jumbo papel", qty: 2 },
    ],
  },
  {
    name: "Mira Flores",
    lines: [
      { rawName: "Ticra saboneteira manual", qty: 1 },
      { rawName: "Ticra deca roll dispensador", qty: 6 },
      { rawName: "Ticra saboneteira manual", qty: 5 },
      { rawName: "Dispensador Multifold eco", qty: 2 },
    ],
  },
  {
    name: "Mira Flores (Xiluva)",
    lines: [
      { rawName: "Ticra saboneteira manual", qty: 2 },
      { rawName: "Ticra deca roll dispensador", qty: 2 },
      { rawName: "Ticra dispensador Multifold", qty: 2 },
    ],
  },
  {
    name: "Urbano",
    lines: [
      { rawName: "Microburst 3000", qty: 5 },
      { rawName: "Dispensador auto sanitizer", qty: 6 },
      { rawName: "Deca roll dispensador eco", qty: 7 },
      { rawName: "Saboneteira manual 1400ml", qty: 3 },
      { rawName: "Dispensador multifold eco", qty: 3 },
      { rawName: "Dispensador autocorte automático", qty: 1 },
      { rawName: "Secador das mãos (plástico)", qty: 2 },
    ],
  },
  {
    name: "Ak investimentos",
    lines: [
      { rawName: "Armist dispensador", qty: 2 },
      { rawName: "Dispensador auto sanitizer", qty: 2 },
      { rawName: "Saboneteira manual 1400l", qty: 3 },
      { rawName: "Dispensador multifold eco", qty: 1 },
      { rawName: "Secador de mãos (plástico)", qty: 2 },
    ],
  },
  {
    name: "Sagres Marisqueira",
    lines: [
      { rawName: "Armist dispensador", qty: 8 },
      { rawName: "Dispensador auto sanitizer", qty: 3 },
      { rawName: "Clean seat dispensador", qty: 4 },
      { rawName: "TR2 white", qty: 8 },
      { rawName: "Ticra saboneteira manual", qty: 3 },
      { rawName: "Dispensador multifold eco", qty: 3 },
      { rawName: "Secador de mãos (2.3)", qty: 3 },
      { rawName: "Wall bin small", qty: 3 },
    ],
  },
  {
    name: "Joaquim Chaves Marés",
    lines: [
      { rawName: "Armist dispensador", qty: 3 },
      { rawName: "Deca Roll Dispenser Eco", qty: 2 },
      { rawName: "Dispensador jumbo papel", qty: 2 },
    ],
  },
  {
    name: "Intertek",
    lines: [
      { rawName: "Airmist Dispenser", qty: 5 },
      { rawName: "Deca Roll Dispenser Eco", qty: 4 },
      { rawName: "Soap Dispenser manual 1400ml", qty: 4 },
      { rawName: "Autocorte dispenser manual", qty: 4 },
    ],
  },
  {
    name: "Fager",
    lines: [
      { rawName: "Microburst 3000", qty: 6 },
      { rawName: "Dispensador Auto sanitizer", qty: 6 },
      { rawName: "Auto Janitor dispensador", qty: 1 },
      { rawName: "Deca Roll dispenser Eco", qty: 4 },
      { rawName: "Ticra Soap dispenser manual", qty: 4 },
    ],
  },
  {
    name: "Café da vila",
    lines: [
      { rawName: "Auto Sanitizer Dispenser", qty: 3 },
      { rawName: "Deca Roll Dispenser Eco", qty: 1 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 1 },
      { rawName: "Multifold dispenser Eco", qty: 1 },
      { rawName: "Secador de mão (2.5w)", qty: 1 },
      { rawName: "She Bin", qty: 3 },
    ],
  },
  {
    name: "Nero Italia 24",
    lines: [
      { rawName: "Airmist dispenser", qty: 6 },
      { rawName: "Soap Spray dispenser", qty: 1 },
      { rawName: "Deca roll dispenser Eco", qty: 2 },
      { rawName: "Ticra Soap dispenser manual", qty: 1 },
      { rawName: "Soap dispenser manual", qty: 2 },
    ],
  },
  {
    name: "Testemunha de Jeová Central",
    lines: [
      { rawName: "Microburst 3000", qty: 4 },
      { rawName: "Auto Sanitizer dispenser", qty: 6 },
      { rawName: "Deca Roll Dispenser Eco", qty: 12 },
      { rawName: "Soap dispenser manual 1400ml", qty: 7 },
      { rawName: "Ticra Soap dispenser manual", qty: 1 },
      { rawName: "Multifold dispenser", qty: 4 },
    ],
  },
  {
    name: "Ypsolom",
    lines: [
      { rawName: "Airmist dispenser", qty: 2 },
      { rawName: "Microburst 3000", qty: 1 },
      { rawName: "Clean Seat dispenser", qty: 2 },
      { rawName: "Deca roll dispenser", qty: 4 },
      { rawName: "Ticra Deca roll dispenser", qty: 1 },
      { rawName: "Ticra Soap dispenser", qty: 4 },
      { rawName: "Multifold dispenser Eco", qty: 1 },
    ],
  },
  {
    name: "Hollard",
    lines: [
      { rawName: "Microburst 3000", qty: 6 },
      { rawName: "Auto Sanitizer Dispenser", qty: 3 },
      { rawName: "Soap Spray dispenser", qty: 6 },
      { rawName: "TR2 Dispenser branco", qty: 6 },
      { rawName: "Ticra Soap Dispenser manual", qty: 6 },
      { rawName: "Chaminé Dispenser", qty: 1 },
      { rawName: "Auto corte dispenser automantico", qty: 2 },
      { rawName: "Autocorte dispenser manual", qty: 1 },
      { rawName: "Wall Bin", qty: 3 },
    ],
  },
  {
    name: "VIP 24",
    lines: [
      { rawName: "Airmist Dispenser", qty: 2 },
      { rawName: "Auto Sanitizer Dispenser", qty: 3 },
      { rawName: "Deca roll dispenser Eco", qty: 2 },
      { rawName: "Ticra Soap dispenser manual", qty: 6 },
      { rawName: "Chaminé Dispenser", qty: 3 },
    ],
  },
  {
    name: "Garden Grill",
    lines: [
      { rawName: "Deca Roll Dispenser Eco", qty: 3 },
      { rawName: "Soap dispenser Automatic", qty: 3 },
      { rawName: "Multifold Dispenser", qty: 2 },
      { rawName: "She Bin", qty: 3 },
    ],
  },
  {
    name: "Mitra Energy",
    lines: [
      { rawName: "Deca roll Dispenser", qty: 2 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 3 },
      { rawName: "Soap Dispenser Automatic", qty: 1 },
      { rawName: "Multifold dispenser Eco", qty: 3 },
    ],
  },
  {
    name: "Aya Med",
    lines: [
      { rawName: "Microburst Dispenser 3000", qty: 2 },
      { rawName: "Airmist Dispenser", qty: 1 },
      { rawName: "Deca Roll Dispenser Eco", qty: 8 },
      { rawName: "Ticra Deca Roll Dispenser", qty: 1 },
      { rawName: "Ticra Soap Dispenser manual", qty: 24 },
      { rawName: "Multifold dispenser Eco", qty: 1 },
    ],
  },
  {
    name: "Mediterrâneo",
    lines: [
      { rawName: "Airmist Dispenser", qty: 1 },
      { rawName: "Auto Sanitizer Dispenser", qty: 2 },
      { rawName: "Deca Roll Dispenser Eco", qty: 2 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 2 },
      { rawName: "Chaminé Dispenser", qty: 2 },
      { rawName: "Multifold Dispenser Eco", qty: 1 },
    ],
  },
  {
    name: "Muva",
    lines: [
      { rawName: "Microburst 3000", qty: 2 },
      { rawName: "Airmist Dispenser", qty: 5 },
      { rawName: "Soap Dispenser", qty: 3 },
      { rawName: "Deca Roll Dispenser Eco", qty: 5 },
      { rawName: "Soap Dispenser Manual 500ml", qty: 2 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 1 },
      { rawName: "Multifold Dispenser Eco", qty: 2 },
      { rawName: "Ticra Deca Roll dispenser", qty: 1 },
      { rawName: "Secador de mãos (2.5w)", qty: 4 },
    ],
  },
  {
    name: "British Council",
    lines: [
      { rawName: "Microburst 3000", qty: 2 },
      { rawName: "Soap Dispenser", qty: 2 },
      { rawName: "Deca Roll Dispenser Eco", qty: 5 },
      { rawName: "Foam Soap Dispenser 1100ml", qty: 3 },
    ],
  },
  {
    name: "VIP Palmar",
    lines: [
      { rawName: "Airmist Dispenser", qty: 2 },
      { rawName: "Ticra Soap Dispenser Manual", qty: 6 },
      { rawName: "Chaminé Dispenser", qty: 2 },
    ],
  },
  {
    name: "Solar das Acácias",
    lines: [
      { rawName: "Airmist Dispenser", qty: 2 },
      { rawName: "Ticra Soap dispenser Manual", qty: 3 },
      { rawName: "Auto Sanitizer", qty: 6 },
    ],
  },
  {
    name: "Nero Itália M. T. Tung",
    lines: [
      { rawName: "Airmist Dispenser", qty: 6 },
      { rawName: "Deca Roll Dispenser Eco", qty: 2 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 1 },
    ],
  },
  {
    name: "VIP Zimpeto",
    lines: [
      { rawName: "Microburst 3000", qty: 2 },
      { rawName: "Auto Sanitizer Dispenser", qty: 4 },
      { rawName: "Deca Roll Dispenser Eco", qty: 5 },
      { rawName: "Soap dispenser Manual 1400ml", qty: 15 },
      { rawName: "Ticra Soap Dispenser manual", qty: 4 },
      { rawName: "She Bin", qty: 3 },
    ],
  },
  {
    name: "Shawarma show",
    lines: [
      { rawName: "Dispensador Multifold eco", qty: 2 },
      { rawName: "Deca roll dispensador eco", qty: 4 },
      { rawName: "Soap dispenser manual 1400ml", qty: 2 },
      { rawName: "Hand Dryier de mão (1.8w)", qty: 2 },
    ],
  },
  {
    name: "Cliníca D. Imagem",
    lines: [
      { rawName: "Armist dispenser", qty: 1 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 2 },
      { rawName: "Multifold Dispenser Eco", qty: 4 },
    ],
  },
  {
    name: "Crystal Smile",
    lines: [
      { rawName: "Clean Seat dispenser", qty: 1 },
      { rawName: "Deca roll dispensEr eco", qty: 2 },
      { rawName: "Ticra Sopa Dispenser manual", qty: 7 },
      { rawName: "Multifold Dispenser Eco", qty: 7 },
    ],
  },
  {
    name: "Vip Mao T. Tung",
    lines: [
      { rawName: "Auto sanitizer", qty: 3 },
      { rawName: "Deca roll dispenser", qty: 3 },
      { rawName: "Manual Soap Dispenser 1400ml", qty: 8 },
      { rawName: "Ticra Sopa Dispenser manual", qty: 1 },
      { rawName: "Soap dispenser Auto 500ml", qty: 7 },
      { rawName: "Multifold Dispenser Eco", qty: 6 },
    ],
  },
  {
    name: "ProMedical",
    lines: [
      { rawName: "Armist dispenser", qty: 22 },
    ],
  },
  {
    name: "Grindrod Matola",
    lines: [
      { rawName: "Microburst 3000", qty: 1 },
      { rawName: "Armist dispenser", qty: 8 },
      { rawName: "Auto sanitizer", qty: 8 },
      { rawName: "Clean Seat dispenser", qty: 15 },
      { rawName: "Deca roll dispenser eco", qty: 33 },
      { rawName: "Ticra Deca roll dispenser", qty: 2 },
      { rawName: "Soap dispenser auto 1100ml", qty: 19 },
      { rawName: "Soap dispenser auto 500ml", qty: 3 },
      { rawName: "Multifold Dispenser eco", qty: 1 },
      { rawName: "AutoCorte dispenser auto", qty: 5 },
      { rawName: "AutoCorte dispenser Manual", qty: 7 },
    ],
  },
  {
    name: "Grindrod Maputo",
    lines: [
      { rawName: "Microburst 3000", qty: 14 },
      { rawName: "Auto sanitizer", qty: 20 },
      { rawName: "Soap Dispenser Auto 1100ml", qty: 9 },
      { rawName: "Soap Dispenser Manual 1400ml", qty: 4 },
      { rawName: "Body wash dispenser", qty: 2 },
      { rawName: "Clean Seat dispenser", qty: 16 },
      { rawName: "Deca roll dispenser Eco", qty: 10 },
      { rawName: "Ticra deca roll dispenser", qty: 4 },
      { rawName: "AutoCorte manual", qty: 5 },
      { rawName: "Chaminé Dispenser", qty: 3 },
    ],
  },
  {
    name: "Outra",
    lines: [
      { rawName: "Armist dispenser", qty: 2 },
      { rawName: "Ticra Soap dispenser manual", qty: 4 },
      { rawName: "Ticra deca roll dispenser", qty: 3 },
    ],
  },
]
