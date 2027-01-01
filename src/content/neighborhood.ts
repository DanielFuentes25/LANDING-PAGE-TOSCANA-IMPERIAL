export interface NearbyPlace {
  name: string;
  kind: string;
  meters: number;
}

export const MEASURED_ON = "1 de enero de 2027";

export const nearby: readonly NearbyPlace[] = [
  { name: "Institución Educativa Santa Rosa de Lima", kind: "Colegio", meters: 500 },
  { name: "Institución Educativa Pedagógico Venecia", kind: "Colegio", meters: 600 },
  { name: "Alkosto, en el Parque Comercial Guacarí", kind: "Compras", meters: 750 },
  { name: "SENA, sede Boston", kind: "Estudios", meters: 800 },
  { name: "Gobernación de Sucre", kind: "Trámites", meters: 850 },
  { name: "Parque Las Iguanas", kind: "Aire libre", meters: 900 },
  { name: "Viva Centro Comercial", kind: "Compras", meters: 1000 },
  { name: "Clínica Las Peñitas", kind: "Salud", meters: 1200 },
  { name: "Humedal Las Garzas", kind: "Aire libre", meters: 1300 },
  { name: "Parque Santander, la plaza mayor", kind: "Centro de la ciudad", meters: 1500 },
];

export const walkingDistance = (meters: number): string =>
  meters < 1000 ? `${meters} m` : `${String(meters / 1000).replace(".", ",")} km`;
