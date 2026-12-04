import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type Coordinates = { latitude: number; longitude: number };

const defaultCenter: [number, number] = [22.9734, 78.6569];

function MapClickHandler({ onChange }: { onChange: (point: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onChange({ latitude: Number(event.latlng.lat.toFixed(6)), longitude: Number(event.latlng.lng.toFixed(6)) });
    },
  });
  return null;
}

function Recenter({ point }: { point: Coordinates | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.setView([point.latitude, point.longitude], Math.max(map.getZoom(), 13));
  }, [map, point]);
  return null;
}

const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function LocationPicker({
  value,
  onChange,
}: {
  value: Coordinates | null;
  onChange: (point: Coordinates | null) => void;
}) {
  function useCurrentLocation() {
    if (!navigator.geolocation) {
      window.alert("Location services are not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => onChange({
        latitude: Number(position.coords.latitude.toFixed(6)),
        longitude: Number(position.coords.longitude.toFixed(6)),
      }),
      () => window.alert("Could not access your location. You can tap the map to choose an approximate area."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">Optional map pin</p>
        <button type="button" onClick={useCurrentLocation} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#315c8b]">Use my current location</button>
      </div>
      <p className="text-xs leading-5 text-slate-500">Tap the map to select an approximate location. Avoid pinning a private home address.</p>
      <div className="h-64 overflow-hidden rounded-xl border border-slate-200">
        <MapContainer center={value ? [value.latitude, value.longitude] : defaultCenter} zoom={value ? 13 : 5} scrollWheelZoom className="h-full w-full">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler onChange={onChange} />
          <Recenter point={value} />
          {value && <Marker position={[value.latitude, value.longitude]} icon={markerIcon} />}
        </MapContainer>
      </div>
      {value ? <div className="flex items-center justify-between gap-2 text-xs text-slate-600"><span>Pin: {value.latitude}, {value.longitude}</span><button type="button" onClick={() => onChange(null)} className="font-semibold text-rose-700">Clear pin</button></div> : <p className="text-xs text-slate-500">No map pin selected. Your written approximate area will still be saved.</p>}
    </div>
  );
}
