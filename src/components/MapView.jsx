import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { one } from '../lib/format.js';

const at = (p) => [p.latitude, p.longitude];
const text = (tag, value) => Object.assign(document.createElement(tag), { textContent: value });
const LABELS = 40; // au-delà, un simple point suffit et la carte reste lisible

/** Contenu construit avec textContent : les noms viennent de sites extérieurs. */
function popup(h, night, format, onOpen) {
  const box = document.createElement('div');
  const button = text('button', 'Voir dans la liste');
  button.type = 'button';
  button.className = 'link';
  button.addEventListener('click', () => onOpen(h.id));
  box.append(text('strong', h.name), text('p', `${format(night(h))} la nuit, note globale ${one(h.mark)}/10`), button);
  return box;
}

export default function MapView({ hotels, center, near, focus, night, format, onOpen }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const markers = useRef(new Map());
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    const m = L.map(box.current, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    L.control.scale({ imperial: false }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(box.current);
    return () => { resize.disconnect(); m.remove(); };
  }, []);

  useEffect(() => { map.current.setView(at(center), 13); }, [center]);

  const signature = hotels.map((h) => `${h.id}${h.mark}${night(h)}`).join('|');
  useEffect(() => {
    layer.current.clearLayers();
    markers.current.clear();
    if (near) L.circle(at(near), { radius: near.radius * 1000, className: 'zone' }).addTo(layer.current);
    hotels.forEach((h, i) => {
      if (!h.geo) return;
      const icon = i < LABELS
        ? L.divIcon({ className: 'price', iconSize: [0, 0], html: text('span', format(night(h))) })
        : L.divIcon({ className: 'dot', iconSize: [12, 12] });
      markers.current.set(h.id, L.marker(at(h.geo), { icon, title: h.name, zIndexOffset: i < LABELS ? 1000 - i : 0 })
        .bindPopup(() => popup(h, night, format, (id) => open.current(id)))
        .addTo(layer.current));
    });
  }, [signature, near]);

  useEffect(() => { if (near) map.current.fitBounds(L.latLng(at(near)).toBounds(near.radius * 2400)); }, [near]);
  useEffect(() => {
    const m = focus?.map && markers.current.get(focus.id);
    if (!m) return;
    map.current.setView(m.getLatLng(), Math.max(15, map.current.getZoom()));
    m.openPopup();
  }, [focus]);

  return <div id="map" ref={box} role="region" aria-label="Carte des hôtels" />;
}
