import type { Lugar } from "./ubigeo";

/**
 * Political-administrative division of Cuba: 15 provinces + Isla de la Juventud (2 digits)
 * and 168 municipalities (4 digits, prefixed with province code).
 */
const CUBA_RAW =
  "01Pinar del Río|0101Consolación del Sur|0102Guane|0103La Palma|0104Los Palacios|0105Mantua|0106Minas de Matahambre|0107Pinar del Río|0108San Juan y Martínez|0109San Luis|0110Sandino|0111Viñales|" +
  "02Artemisa|0201Alquízar|0202Artemisa|0203Bahía Honda|0204Bauta|0205Caimito|0206Candelaria|0207Guanajay|0208Güira de Melena|0209Mariel|0210San Antonio de los Baños|0211San Cristóbal|" +
  "03La Habana|0301Arroyo Naranjo|0302Boyeros|0303Centro Habana|0304Cerro|0305Cotorro|0306Diez de Octubre|0307Guanabacoa|0308Habana del Este|0309Habana Vieja|0310La Lisa|0311Marianao|0312Playa|0313Plaza de la Revolución|0314Regla|0315San Miguel del Padrón|" +
  "04Mayabeque|0401Batabanó|0402Bejucal|0403Güines|0404Jaruco|0405Madruga|0406Melena del Sur|0407Nueva Paz|0408Quivicán|0409San José de las Lajas|0410San Nicolás|0411Santa Cruz del Norte|" +
  "05Matanzas|0501Calimete|0502Cárdenas|0503Ciénaga de Zapata|0504Colón|0505Jagüey Grande|0506Jovellanos|0507Limonar|0508Los Arabos|0509Martí|0510Matanzas|0511Pedro Betancourt|0512Perico|0513Unión de Reyes|" +
  "06Cienfuegos|0601Abreus|0602Aguada de Pasajeros|0603Cienfuegos|0604Cruces|0605Cumanayagua|0606Lajas|0607Palmira|0608Rodas|" +
  "07Villa Clara|0701Caibarién|0702Camajuaní|0703Cifuentes|0704Corralillo|0705Encrucijada|0706Manicaragua|0707Placetas|0708Quemado de Güines|0709Ranchuelo|0710Remedios|0711Sagua la Grande|0712Santa Clara|0713Santo Domingo|" +
  "08Sancti Spíritus|0801Cabaiguán|0802Fomento|0803Jatibonico|0804La Sierpe|0805Sancti Spíritus|0806Taguasco|0807Trinidad|0808Yaguajay|" +
  "09Ciego de Ávila|0901Baraguá|0902Bolivia|0903Chambas|0904Ciego de Ávila|0905Ciro Redondo|0906Florencia|0907Majagua|0908Morón|0909Primero de Enero|0910Venezuela|" +
  "10Camagüey|1001Camagüey|1002Carlos Manuel de Céspedes|1003Esmeralda|1004Florida|1005Guáimaro|1006Jimaguayú|1007Minas|1008Najasa|1009Nuevitas|1010Santa Cruz del Sur|1011Sibanicú|1012Sierra de Cubitas|1013Vertientes|" +
  "11Las Tunas|1101Amancio|1102Colombia|1103Jesús Menéndez|1104Jobabo|1105Las Tunas|1106Majibacoa|1107Manatí|1108Puerto Padre|" +
  "12Holguín|1201Antilla|1202Báguanos|1203Banes|1204Cacocum|1205Calixto García|1206Cueto|1207Frank País|1208Gibara|1209Holguín|1210Mayarí|1211Moa|1212Rafael Freyre|1213Sagua de Tánamo|1214Urbano Noris|" +
  "13Granma|1301Bartolomé Masó|1302Bayamo|1303Buey Arriba|1304Campechuela|1305Cauto Cristo|1306Guisa|1307Jiguaní|1308Manzanillo|1309Media Luna|1310Niquero|1311Pilón|1312Río Cauto|1313Yara|" +
  "14Santiago de Cuba|1401Contramaestre|1402Guamá|1403Mella|1404Palma Soriano|1405San Luis|1406Santiago de Cuba|1407Segundo Frente|1408Songo-La Maya|1409Tercer Frente|" +
  "15Guantánamo|1501Baracoa|1502Caimanera|1503El Salvador|1504Guantánamo|1505Imías|1506Maisí|1507Manuel Tames|1508Niceto Pérez|1509San Antonio del Sur|1510Yateras|" +
  "16Isla de la Juventud|1601Isla de la Juventud";

type CubaIndex = {
  names: Map<string, string>;
  provinces: Lugar[];
  municipalities: Map<string, Lugar[]>;
};

let cached: CubaIndex | null = null;

function loadCuba(): CubaIndex {
  if (cached) return cached;
  const names = new Map<string, string>();
  const provinces: Lugar[] = [];
  const municipalities = new Map<string, Lugar[]>();

  for (const part of CUBA_RAW.split("|")) {
    const m = /^(\d+)(.*)$/.exec(part);
    if (!m) continue;
    const [, codigo, nombre] = m;
    names.set(codigo, nombre);
    if (codigo.length === 2) {
      provinces.push({ codigo, nombre });
    } else {
      const provCode = codigo.slice(0, 2);
      const list = municipalities.get(provCode) ?? [];
      list.push({ codigo, nombre });
      municipalities.set(provCode, list);
    }
  }

  const byName = (a: Lugar, b: Lugar) => a.nombre.localeCompare(b.nombre, "es");
  provinces.sort(byName);
  for (const list of municipalities.values()) list.sort(byName);

  cached = { names, provinces, municipalities };
  return cached;
}

export function cubaProvinces(): Lugar[] {
  return loadCuba().provinces;
}

export function cubaMunicipalities(provinceCode: string | null | undefined): Lugar[] {
  return provinceCode ? (loadCuba().municipalities.get(provinceCode) ?? []) : [];
}

export function cubaLocationName(code: string | null | undefined): string | null {
  return code ? (loadCuba().names.get(code) ?? null) : null;
}

export function isValidCubaCode(code: string | null | undefined, length: 2 | 4): boolean {
  return !!code && code.length === length && loadCuba().names.has(code);
}
