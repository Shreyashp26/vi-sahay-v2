/**
 * Demo volunteer units. These are FICTIONAL example units placed in real
 * cities so the map and routing can be shown. They are not real NSS/NCC units.
 */
export const SEED_UNITS: Array<{ id: string; name: string; kind: "NSS" | "NCC"; city: string; lat: number; lng: number; volunteers: number }> = [
  { id: "u-mum-andheri", name: "Demo NSS Unit, Andheri", kind: "NSS", city: "Mumbai", lat: 19.1136, lng: 72.8697, volunteers: 42 },
  { id: "u-mum-dadar", name: "Demo NCC Unit, Dadar", kind: "NCC", city: "Mumbai", lat: 19.0178, lng: 72.8478, volunteers: 35 },
  { id: "u-mum-vasai", name: "Demo NSS Unit, Vasai", kind: "NSS", city: "Vasai-Virar", lat: 19.391, lng: 72.8397, volunteers: 28 },
  { id: "u-thane", name: "Demo NSS Unit, Thane", kind: "NSS", city: "Thane", lat: 19.2183, lng: 72.9781, volunteers: 31 },
  { id: "u-navimumbai", name: "Demo NCC Unit, Navi Mumbai", kind: "NCC", city: "Navi Mumbai", lat: 19.033, lng: 73.0297, volunteers: 26 },
  { id: "u-pune", name: "Demo NSS Unit, Pune", kind: "NSS", city: "Pune", lat: 18.5204, lng: 73.8567, volunteers: 48 },
  { id: "u-nashik", name: "Demo NCC Unit, Nashik", kind: "NCC", city: "Nashik", lat: 19.9975, lng: 73.7898, volunteers: 22 },
  { id: "u-kolhapur", name: "Demo NSS Unit, Kolhapur", kind: "NSS", city: "Kolhapur", lat: 16.705, lng: 74.2433, volunteers: 30 },
  { id: "u-delhi", name: "Demo NSS Unit, Delhi", kind: "NSS", city: "Delhi", lat: 28.6139, lng: 77.209, volunteers: 55 },
  { id: "u-chennai", name: "Demo NCC Unit, Chennai", kind: "NCC", city: "Chennai", lat: 13.0827, lng: 80.2707, volunteers: 40 },
  { id: "u-kolkata", name: "Demo NSS Unit, Kolkata", kind: "NSS", city: "Kolkata", lat: 22.5726, lng: 88.3639, volunteers: 37 },
  { id: "u-guwahati", name: "Demo NCC Unit, Guwahati", kind: "NCC", city: "Guwahati", lat: 26.1445, lng: 91.7362, volunteers: 24 },
];
