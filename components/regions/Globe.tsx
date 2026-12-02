"use client";

import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { useCallback, useEffect, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { COUNTRY_REGION, REGION_BY_ID, REGIONS } from "@/lib/news/taxonomy";
import type { RegionId } from "@/lib/news/types";

type Country = Feature<Geometry, { name: string }> & { region?: RegionId };

let countriesPromise: Promise<Country[]> | null = null;
function loadCountries(): Promise<Country[]> {
  countriesPromise ??= import("world-atlas/countries-110m.json").then((mod) => {
    const topo = (mod.default ?? mod) as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const fc = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>;
    return fc.features
      .filter((f) => f.properties.name !== "Antarctica")
      .map((f) => Object.assign(f, { region: COUNTRY_REGION[f.properties.name] }));
  });
  return countriesPromise;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function shortestDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export interface GlobeProps {
  selected: RegionId;
  counts: Partial<Record<RegionId, number>>;
  onSelect: (region: RegionId) => void;
}

/**
 * Interaktiver 3D-Globus (Canvas): ziehen zum Drehen, Land antippen wählt die Region.
 */
export function Globe({ selected, counts, onSelect }: GlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [countries, setCountries] = useState<Country[] | null>(null);
  const rotation = useRef<[number, number]>([-REGION_BY_ID[selected].center[0] + 60, -20]);
  const sizeRef = useRef(320);
  const anim = useRef<number | null>(null);
  const hover = useRef<RegionId | null>(null);
  const pulse = useRef(0);

  useEffect(() => {
    let alive = true;
    loadCountries().then((c) => alive && setCountries(c));
    return () => {
      alive = false;
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !countries) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const size = sizeRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const dark = document.documentElement.classList.contains("dark");
    const r = size / 2 - 14;
    const projection = geoOrthographic()
      .scale(r)
      .translate([size / 2, size / 2])
      .rotate([rotation.current[0], rotation.current[1], 0])
      .clipAngle(90)
      .precision(0.4);
    const path = geoPath(projection, ctx);

    // Atmosphäre
    const glow = ctx.createRadialGradient(size / 2, size / 2, r * 0.9, size / 2, size / 2, r + 14);
    const accent = REGION_BY_ID[selected].color;
    glow.addColorStop(0, "rgba(0,0,0,0)");
    glow.addColorStop(0.55, `${accent}55`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r + 14, 0, Math.PI * 2);
    ctx.fill();

    // Ozean
    const ocean = ctx.createRadialGradient(size * 0.38, size * 0.32, r * 0.1, size / 2, size / 2, r);
    ocean.addColorStop(0, dark ? "#1b1f2a" : "#ffffff");
    ocean.addColorStop(1, dark ? "#0a0c11" : "#e4e1da");
    ctx.beginPath();
    path({ type: "Sphere" } as GeoPermissibleObjects);
    ctx.fillStyle = ocean;
    ctx.fill();

    // Gradnetz
    ctx.beginPath();
    path(geoGraticule10());
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
    ctx.lineWidth = 0.6;
    ctx.stroke();

    // Länder
    for (const c of countries) {
      ctx.beginPath();
      path(c);
      const region = c.region;
      let fill = dark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.08)";
      if (region) {
        const color = REGION_BY_ID[region].color;
        if (region === selected) fill = color;
        else if (region === hover.current) fill = `${color}aa`;
        else fill = `${color}${dark ? "38" : "45"}`;
      }
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = dark ? "rgba(6,7,9,0.85)" : "rgba(255,255,255,0.9)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Glanzlicht
    const shine = ctx.createRadialGradient(size * 0.34, size * 0.28, 0, size * 0.34, size * 0.28, r * 1.1);
    shine.addColorStop(0, dark ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.45)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.beginPath();
    path({ type: "Sphere" } as GeoPermissibleObjects);
    ctx.fillStyle = shine;
    ctx.fill();
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Marker mit Anzahl der Meldungen
    const center: [number, number] = [-rotation.current[0], -rotation.current[1]];
    for (const reg of REGIONS) {
      const n = counts[reg.id] ?? 0;
      if (!n || geoDistance(reg.center, center) > Math.PI / 2 - 0.15) continue;
      const p = projection(reg.center);
      if (!p) continue;
      const active = reg.id === selected;
      if (active) {
        const t = pulse.current;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 10 + t * 14, 0, Math.PI * 2);
        ctx.fillStyle = `${reg.color}${Math.round((1 - t) * 90)
          .toString(16)
          .padStart(2, "0")}`;
        ctx.fill();
      }
      const label = String(n);
      ctx.font = `600 ${active ? 12 : 11}px ui-sans-serif, system-ui, sans-serif`;
      const w = Math.max(22, ctx.measureText(label).width + 12);
      const h = active ? 22 : 20;
      ctx.beginPath();
      ctx.roundRect(p[0] - w / 2, p[1] - h / 2, w, h, h / 2);
      ctx.fillStyle = active ? reg.color : dark ? "rgba(14,15,18,0.85)" : "rgba(255,255,255,0.92)";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = active ? "rgba(255,255,255,0.6)" : `${reg.color}aa`;
      ctx.stroke();
      ctx.fillStyle = active ? "#0b0b0d" : dark ? "#f5f5f4" : "#0c0c0e";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, p[0], p[1] + 0.5);
    }
  }, [countries, counts, selected]);

  // Größe an den Container anpassen
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(([entry]) => {
      sizeRef.current = Math.round(Math.min(entry.contentRect.width, 520));
      if (canvasRef.current) {
        canvasRef.current.style.width = `${sizeRef.current}px`;
        canvasRef.current.style.height = `${sizeRef.current}px`;
      }
      draw();
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [draw]);

  // Zur gewählten Region drehen + Puls-Animation
  useEffect(() => {
    if (!countries) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [lon, lat] = REGION_BY_ID[selected].center;
    const from = [...rotation.current] as [number, number];
    const target: [number, number] = [from[0] + shortestDelta(from[0], -lon), -Math.max(-50, Math.min(50, lat))];
    const started = performance.now();
    const duration = reduce ? 0 : 1100;
    let visible = true;

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (wrapRef.current) io.observe(wrapRef.current);

    let lastDraw = 0;
    const tick = (now: number) => {
      const t = duration ? Math.min(1, (now - started) / duration) : 1;
      const k = easeInOut(t);
      rotation.current = [from[0] + (target[0] - from[0]) * k, from[1] + (target[1] - from[1]) * k];
      pulse.current = reduce ? 0 : ((now - started) % 1800) / 1800;
      // Nach der Drehung nur noch ~20 Bilder/s für den Puls – schont den Akku
      if (visible && (t < 1 || now - lastDraw > 50)) {
        draw();
        lastDraw = now;
      }
      if (t < 1 || !reduce) anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
    return () => {
      if (anim.current) cancelAnimationFrame(anim.current);
      io.disconnect();
    };
  }, [selected, countries, draw]);

  // Ziehen zum Drehen, Tippen zum Auswählen
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !countries) return;
    let drag: { x: number; y: number; rot: [number, number]; moved: number; id: number } | null = null;

    const regionAt = (e: PointerEvent): RegionId | null => {
      const rect = canvas.getBoundingClientRect();
      const size = sizeRef.current;
      const projection = geoOrthographic()
        .scale(size / 2 - 14)
        .translate([size / 2, size / 2])
        .rotate([rotation.current[0], rotation.current[1], 0]);
      const coords = projection.invert?.([e.clientX - rect.left, e.clientY - rect.top]);
      if (!coords) return null;
      const center: [number, number] = [-rotation.current[0], -rotation.current[1]];
      if (geoDistance(coords, center) > Math.PI / 2) return null;
      const hit = countries.find((c) => c.region && geoContains(c, coords));
      return hit?.region ?? null;
    };

    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, rot: [...rotation.current] as [number, number], moved: 0, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) {
        if (e.pointerType === "mouse") {
          const region = regionAt(e);
          if (region !== hover.current) {
            hover.current = region;
            canvas.style.cursor = region ? "pointer" : "grab";
            draw();
          }
        }
        return;
      }
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      const k = 140 / sizeRef.current;
      rotation.current = [drag.rot[0] + dx * k, Math.max(-60, Math.min(60, drag.rot[1] - dy * k))];
      if (anim.current) cancelAnimationFrame(anim.current);
      draw();
    };
    const onUp = (e: PointerEvent) => {
      if (!drag) return;
      const wasTap = drag.moved < 6;
      drag = null;
      if (wasTap) {
        const region = regionAt(e);
        if (region) onSelect(region);
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [countries, draw, onSelect]);

  // Neu zeichnen, wenn das Design (hell/dunkel) wechselt
  useEffect(() => {
    const mo = new MutationObserver(() => draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [draw]);

  return (
    <div ref={wrapRef} className="relative mx-auto flex aspect-square w-full max-w-[520px] items-center justify-center" data-no-ptr>
      {!countries && <div className="skeleton absolute inset-[14px] rounded-full" />}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Weltkarte – ausgewählt: ${REGION_BY_ID[selected].label}. Zum Drehen ziehen, Land antippen für die Region.`}
        className="touch-pan-y select-none"
        style={{ cursor: "grab" }}
      />
    </div>
  );
}
