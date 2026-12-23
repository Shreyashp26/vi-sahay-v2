"use client";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";

export type Pin = { id: string; lat: number; lng: number; label: string; color: string; radius?: number; onClick?: () => void };

function Fit({ pins }: { pins: Pin[] }) {
  const map = useMap();
  useEffect(() => {
    if (pins.length === 0) return;
    if (pins.length === 1) map.setView([pins[0].lat, pins[0].lng], 13);
    else map.fitBounds(pins.map((p) => [p.lat, p.lng] as [number, number]), { padding: [40, 40], maxZoom: 14 });
  }, [pins, map]);
  return null;
}

function Recenter({ center }: { center: [number, number] }) {
  const map = useMap();
  const [lat, lng] = center;
  useEffect(() => {
    map.setView([lat, lng], Math.max(map.getZoom(), 13));
  }, [lat, lng, map]);
  return null;
}

function Picker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function MapView({
  pins, line, height = 320, onPick, center,
}: {
  pins: Pin[]; line?: [[number, number], [number, number]]; height?: number; onPick?: (lat: number, lng: number) => void; center?: [number, number];
}) {
  return (
    <MapContainer center={center ?? [20.5, 78.9]} zoom={center ? 12 : 5} style={{ height, width: "100%" }} scrollWheelZoom={false}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {center ? <Recenter center={center} /> : <Fit pins={pins} />}
      {onPick && <Picker onPick={onPick} />}
      {line && <Polyline positions={line} pathOptions={{ color: "#2dd4bf", dashArray: "6 8", weight: 3 }} />}
      {pins.map((p) => (
        <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={p.radius ?? 9} pathOptions={{ color: "#fff", weight: 2, fillColor: p.color, fillOpacity: 0.95 }} eventHandlers={p.onClick ? { click: p.onClick } : undefined}>
          <Tooltip>{p.label}</Tooltip>
          <Popup>{p.label}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
