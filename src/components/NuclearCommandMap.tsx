import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import usAtlas from 'us-atlas/states-10m.json';
import { Crosshair, Globe2, MapPin, RotateCw } from 'lucide-react';
import {
  NuclearStrikeProfileId,
  NuclearStrikeRecord,
  NuclearTargetCategory,
  NuclearYieldRippleProfile,
  getNuclearYieldRippleProfile,
} from '../data/nuclearCommand';

interface GeoProperties {
  name?: string;
}

type NamedFeature = Feature<Geometry, GeoProperties>;

interface NuclearCommandMapProps {
  targetCategory: NuclearTargetCategory;
  activeTargetName: string;
  profileId: NuclearStrikeProfileId;
  executedStrikes: NuclearStrikeRecord[];
  activeOutcome: NuclearStrikeRecord | null;
  onSwitchScope: (category: NuclearTargetCategory) => void;
  onSelectRegion: (name: string) => void;
}

const WORLD_WIDTH = 920;
const WORLD_HEIGHT = 440;
const US_WIDTH = 920;
const US_HEIGHT = 440;

const DC_COORDS: [number, number] = [-77.0369, 38.9072];

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  usa: 'United States of America',
  'u.s.': 'United States of America',
  'u.s.a.': 'United States of America',
  'united states': 'United States of America',
  uk: 'United Kingdom',
  britain: 'United Kingdom',
  'great britain': 'United Kingdom',
  england: 'United Kingdom',
  'south korea': 'South Korea',
  'republic of korea': 'South Korea',
  'north korea': 'North Korea',
  dprk: 'North Korea',
  russia: 'Russia',
  'russian federation': 'Russia',
  china: 'China',
  prc: 'China',
  iran: 'Iran',
  syria: 'Syria',
  venezuela: 'Venezuela',
  uae: 'United Arab Emirates',
  'czech republic': 'Czechia',
  vietnam: 'Vietnam',
};

function normalizeRegionName(name: string): string {
  const trimmed = name.trim().toLowerCase();
  return (COUNTRY_NAME_ALIASES[trimmed] || name.trim()).toLowerCase();
}

export const NuclearCommandMap: React.FC<NuclearCommandMapProps> = ({
  targetCategory,
  activeTargetName,
  profileId,
  executedStrikes,
  activeOutcome,
  onSwitchScope,
  onSelectRegion,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [rippleReplayNonce, setRippleReplayNonce] = useState<number>(0);

  const worldGeo = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{
      countries: GeometryCollection<GeoProperties>;
    }>;
    const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
      Geometry,
      GeoProperties
    >;
    // Exclude Antarctica for a sharper strategic theater viewport
    return {
      ...fc,
      features: fc.features.filter(
        (f) => f.properties?.name !== 'Antarctica'
      ),
    };
  }, []);

  const usGeo = useMemo(() => {
    const topo = usAtlas as unknown as Topology<{
      states: GeometryCollection<GeoProperties>;
    }>;
    return feature(topo, topo.objects.states) as unknown as FeatureCollection<
      Geometry,
      GeoProperties
    >;
  }, []);

  const scopedStrikes = useMemo(
    () => executedStrikes.filter((s) => s.targetCategory === targetCategory),
    [executedStrikes, targetCategory]
  );

  const latestScopedStrikeId =
    scopedStrikes.length > 0
      ? scopedStrikes[scopedStrikes.length - 1].id
      : null;

  const focusedStrikeId =
    activeOutcome &&
    activeOutcome.executed &&
    activeOutcome.targetCategory === targetCategory
      ? activeOutcome.id
      : latestScopedStrikeId;

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = targetCategory === 'state' ? US_WIDTH : WORLD_WIDTH;
    const height = targetCategory === 'state' ? US_HEIGHT : WORLD_HEIGHT;

    const geoCollection = targetCategory === 'state' ? usGeo : worldGeo;

    const projection =
      targetCategory === 'state'
        ? d3.geoAlbersUsa().fitExtent(
            [
              [28, 20],
              [width - 28, height - 20],
            ],
            geoCollection
          )
        : d3.geoNaturalEarth1().fitExtent(
            [
              [18, 16],
              [width - 18, height - 16],
            ],
            geoCollection
          );

    const pathGen = d3.geoPath(projection);

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    // Defs for devastation radial glow & subtle scan grid
    const defs = svg.append('defs');

    const blastGrad = defs
      .append('radialGradient')
      .attr('id', 'nuke-devastation-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    blastGrad
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#FEF08A')
      .attr('stop-opacity', 0.95);
    blastGrad
      .append('stop')
      .attr('offset', '28%')
      .attr('stop-color', '#EF4444')
      .attr('stop-opacity', 0.58);
    blastGrad
      .append('stop')
      .attr('offset', '68%')
      .attr('stop-color', '#991B1B')
      .attr('stop-opacity', 0.22);
    blastGrad
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#7F1D1D')
      .attr('stop-opacity', 0);

    const targetLockGrad = defs
      .append('radialGradient')
      .attr('id', 'nuke-target-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    targetLockGrad
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#F59E0B')
      .attr('stop-opacity', 0.55);
    targetLockGrad
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#F59E0B')
      .attr('stop-opacity', 0);

    // Ocean / Theater backdrop
    svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', '#0B1320');

    // Cartographic graticule for global mode
    if (targetCategory === 'country') {
      const graticule = d3.geoGraticule10();
      svg
        .append('path')
        .datum(graticule)
        .attr('d', pathGen)
        .attr('fill', 'none')
        .attr('stroke', '#1E293B')
        .attr('stroke-width', 0.6)
        .attr('stroke-opacity', 0.75);
    }

    const normalizedActiveTarget = normalizeRegionName(activeTargetName);
    const struckByName = new Map<string, NuclearStrikeRecord>();
    for (const strike of scopedStrikes) {
      struckByName.set(normalizeRegionName(strike.targetName), strike);
    }

    // Helper to resolve screen centroid safely (handles DC / small islands / Alaska)
    const resolveFeatureCentroid = (
      feat: NamedFeature
    ): [number, number] | null => {
      const nameNorm = normalizeRegionName(feat.properties?.name || '');
      if (nameNorm === 'district of columbia') {
        const projectedDc = projection(DC_COORDS);
        if (projectedDc) return projectedDc;
      }
      const c = pathGen.centroid(feat);
      if (c && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        return c;
      }
      return null;
    };

    // Map landmasses
    const mapLayer = svg.append('g').attr('class', 'nuclear-map-regions');

    mapLayer
      .selectAll<SVGPathElement, NamedFeature>('path')
      .data(geoCollection.features)
      .enter()
      .append('path')
      .attr('d', (d) => pathGen(d) || '')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', (d) => {
        const label = d.properties?.name || 'Region';
        const strike = struckByName.get(normalizeRegionName(label));
        return strike
          ? `${label} (Struck with ${strike.profileLabel})`
          : `Select ${label} as nuclear target`;
      })
      .attr('fill', (d) => {
        const nameNorm = normalizeRegionName(d.properties?.name || '');
        if (struckByName.has(nameNorm)) return '#7F1D1D';
        if (nameNorm === normalizedActiveTarget) return '#B45309';
        return '#162235';
      })
      .attr('stroke', (d) => {
        const nameNorm = normalizeRegionName(d.properties?.name || '');
        if (struckByName.has(nameNorm)) return '#FCA5A5';
        if (nameNorm === normalizedActiveTarget) return '#FCD34D';
        return '#334155';
      })
      .attr('stroke-width', (d) => {
        const nameNorm = normalizeRegionName(d.properties?.name || '');
        if (struckByName.has(nameNorm) || nameNorm === normalizedActiveTarget) {
          return 1.35;
        }
        return 0.65;
      })
      .style('cursor', 'pointer')
      .style('transition', 'fill 160ms ease, stroke 160ms ease')
      .on('mouseenter', function (_, d) {
        const label = d.properties?.name;
        if (label) setHoveredName(label);
        const nameNorm = normalizeRegionName(label || '');
        if (!struckByName.has(nameNorm) && nameNorm !== normalizedActiveTarget) {
          d3.select(this).attr('fill', '#233554').attr('stroke', '#94A3B8');
        }
      })
      .on('mouseleave', function (_, d) {
        setHoveredName(null);
        const nameNorm = normalizeRegionName(d.properties?.name || '');
        if (struckByName.has(nameNorm)) {
          d3.select(this).attr('fill', '#7F1D1D').attr('stroke', '#FCA5A5');
        } else if (nameNorm === normalizedActiveTarget) {
          d3.select(this).attr('fill', '#B45309').attr('stroke', '#FCD34D');
        } else {
          d3.select(this).attr('fill', '#162235').attr('stroke', '#334155');
        }
      })
      .on('click', (_, d) => {
        const label = d.properties?.name;
        if (!label) return;
        const cleanName =
          label === 'United States of America' ? 'United States' : label;
        onSelectRegion(cleanName);
      })
      .on('keydown', (event: KeyboardEvent, d) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          const label = d.properties?.name;
          if (!label) return;
          const cleanName =
            label === 'United States of America' ? 'United States' : label;
          onSelectRegion(cleanName);
        }
      });

    // Trajectory arc from Washington D.C. to active target on world map
    const activeFeature = geoCollection.features.find(
      (f) => normalizeRegionName(f.properties?.name || '') === normalizedActiveTarget
    );
    const activeCentroid = activeFeature
      ? resolveFeatureCentroid(activeFeature)
      : null;

    const overlayLayer = svg
      .append('g')
      .attr('class', 'nuclear-map-overlays')
      .style('pointer-events', 'none');

    if (targetCategory === 'country' && activeFeature) {
      const targetGeoCentroid = d3.geoCentroid(activeFeature);
      const originPoint = projection(DC_COORDS);
      if (
        originPoint &&
        Number.isFinite(targetGeoCentroid[0]) &&
        Number.isFinite(targetGeoCentroid[1])
      ) {
        const arcFeature: Feature<Geometry> = {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [DC_COORDS, targetGeoCentroid],
          },
        };
        const arcPathStr = pathGen(arcFeature);
        if (arcPathStr) {
          const arcPath = overlayLayer
            .append('path')
            .attr('d', arcPathStr)
            .attr('fill', 'none')
            .attr('stroke', '#F59E0B')
            .attr('stroke-width', 1.4)
            .attr('stroke-dasharray', '5 4')
            .attr('stroke-opacity', 0.85);

          if (!prefersReducedMotion) {
            const totalLength =
              (arcPath.node() as SVGPathElement | null)?.getTotalLength() || 0;
            if (totalLength > 0) {
              arcPath
                .attr('stroke-dashoffset', totalLength)
                .transition()
                .duration(650)
                .ease(d3.easeCubicOut)
                .attr('stroke-dashoffset', 0)
                .on('end', () => {
                  arcPath.attr('stroke-dashoffset', null);
                });
            }
          }
        }

        // Launch origin marker (Washington D.C.)
        overlayLayer
          .append('circle')
          .attr('cx', originPoint[0])
          .attr('cy', originPoint[1])
          .attr('r', 3.5)
          .attr('fill', '#38BDF8')
          .attr('stroke', '#0B1320')
          .attr('stroke-width', 1.2);

        overlayLayer
          .append('text')
          .attr('x', originPoint[0] + 6)
          .attr('y', originPoint[1] - 5)
          .attr('fill', '#BAE6FD')
          .attr('font-size', '9px')
          .attr('font-family', 'IBM Plex Mono, monospace')
          .text('NCA · DC');
      }
    }

    // Active target reticle (when not yet struck, or highlighting next strike aimpoint)
    if (activeCentroid) {
      const targetRingRadius =
        profileId === 'tactical' ? 16 : profileId === 'strategic' ? 24 : 32;

      const reticleGroup = overlayLayer
        .append('g')
        .attr(
          'transform',
          `translate(${activeCentroid[0]}, ${activeCentroid[1]})`
        );

      reticleGroup
        .append('circle')
        .attr('r', targetRingRadius)
        .attr('fill', 'url(#nuke-target-glow)')
        .attr('stroke', '#FBBF24')
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '3 3');

      reticleGroup
        .append('line')
        .attr('x1', -targetRingRadius - 5)
        .attr('x2', targetRingRadius + 5)
        .attr('y1', 0)
        .attr('y2', 0)
        .attr('stroke', '#FDE68A')
        .attr('stroke-width', 0.9)
        .attr('stroke-opacity', 0.85);

      reticleGroup
        .append('line')
        .attr('x1', 0)
        .attr('x2', 0)
        .attr('y1', -targetRingRadius - 5)
        .attr('y2', targetRingRadius + 5)
        .attr('stroke', '#FDE68A')
        .attr('stroke-width', 0.9)
        .attr('stroke-opacity', 0.85);

      reticleGroup
        .append('circle')
        .attr('r', 3.5)
        .attr('fill', '#FBBF24')
        .attr('stroke', '#0B1320')
        .attr('stroke-width', 1);
    }

    // Devastation Ripple Layer for all successful strikes in active view
    const rippleLayer = svg
      .append('g')
      .attr('class', 'nuclear-devastation-ripples')
      .style('pointer-events', 'none');

    const runRippleBurst = (
      group: d3.Selection<SVGGElement, unknown, null, undefined>,
      ripple: NuclearYieldRippleProfile,
      isFocused: boolean
    ) => {
      const { maxRadius, ringCount, durationSec, strokeWidth, intensity } =
        ripple;

      if (prefersReducedMotion) {
        for (let i = 1; i <= ringCount; i++) {
          group
            .append('circle')
            .attr('r', (maxRadius * i) / ringCount)
            .attr('fill', 'none')
            .attr('stroke', i === 1 ? '#FCA5A5' : '#EF4444')
            .attr(
              'stroke-width',
              i === 1 ? strokeWidth : Math.max(0.9, strokeWidth * 0.65)
            )
            .attr(
              'stroke-opacity',
              Math.max(0.2, 0.48 + intensity * 0.35 - i * 0.08)
            );
        }
        return;
      }

      // Immediate D3 shockwave burst scaled by strike.nuclearYield
      if (isFocused) {
        const staggerMs = Math.round(115 + (1 - intensity) * 145);
        const burstDurationMs = Math.round(980 + (1 - intensity) * 620);
        for (let i = 0; i < ringCount; i++) {
          const shockRing = group
            .append('circle')
            .attr('r', 3)
            .attr('fill', 'none')
            .attr(
              'stroke',
              i === 0 ? '#FEF08A' : i === 1 ? '#FB923C' : '#EF4444'
            )
            .attr(
              'stroke-width',
              i === 0 ? strokeWidth * 1.45 : strokeWidth * 1.05
            )
            .attr('stroke-opacity', Math.min(1, 0.72 + intensity * 0.28));

          shockRing
            .transition()
            .delay(i * staggerMs)
            .duration(burstDurationMs)
            .ease(d3.easeCubicOut)
            .attr('r', maxRadius)
            .attr('stroke-width', 0.5)
            .attr('stroke-opacity', 0)
            .remove();
        }
      }

      // Continuous devastation ripple rings driven by nuclearYield intensity
      for (let i = 0; i < ringCount; i++) {
        const ringEl = group
          .append('circle')
          .attr('r', maxRadius)
          .attr('fill', 'none')
          .attr(
            'stroke',
            i === 0 && intensity >= 0.65
              ? '#FCA5A5'
              : i % 2 === 0
              ? '#EF4444'
              : '#F87171'
          )
          .attr(
            'stroke-width',
            isFocused ? strokeWidth : Math.max(1.1, strokeWidth * 0.72)
          )
          .attr('class', 'nuke-ripple-ring')
          .style('animation-duration', `${durationSec}s`)
          .style(
            'animation-delay',
            `${(i * (durationSec / ringCount)).toFixed(2)}s`
          );

        if (!isFocused) {
          ringEl.style('opacity', 0.52 + intensity * 0.28);
        }
      }
    };

    for (const strike of scopedStrikes) {
      const strikeNorm = normalizeRegionName(strike.targetName);
      const matchedFeature = geoCollection.features.find(
        (f) => normalizeRegionName(f.properties?.name || '') === strikeNorm
      );
      if (!matchedFeature) continue;

      const centroid = resolveFeatureCentroid(matchedFeature);
      if (!centroid) continue;

      const ripple = getNuclearYieldRippleProfile(strike, targetCategory);
      const isFocused = strike.id === focusedStrikeId;

      const strikeGroup = rippleLayer
        .append('g')
        .attr('transform', `translate(${centroid[0]}, ${centroid[1]})`);

      // Persistent thermal / fallout zone glow scaled by strike.nuclearYield
      strikeGroup
        .append('circle')
        .attr('r', ripple.maxRadius * (0.64 + ripple.intensity * 0.22))
        .attr('fill', 'url(#nuke-devastation-glow)')
        .attr('opacity', isFocused ? ripple.glowOpacity : ripple.glowOpacity * 0.78);

      // D3 shockwave + continuous ripple rings driven by nuclearYield
      runRippleBurst(strikeGroup, ripple, isFocused);

      // Ground-zero epicenter flash dot scaled by yield intensity
      strikeGroup
        .append('circle')
        .attr('r', (isFocused ? 4 : 3.2) + ripple.intensity * 2.8)
        .attr('fill', '#FEF08A')
        .attr('stroke', '#DC2626')
        .attr('stroke-width', 1.4 + ripple.intensity * 0.8);

      // Clean ground-zero callout label with yield readout
      const labelY = centroid[1] < 48 ? 20 : -13;
      strikeGroup
        .append('text')
        .attr('x', 0)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('fill', '#FEE2E2')
        .attr('font-size', '10px')
        .attr('font-weight', '600')
        .attr('font-family', 'IBM Plex Mono, monospace')
        .attr('paint-order', 'stroke')
        .attr('stroke', '#0B1320')
        .attr('stroke-width', 3)
        .text(`${strike.targetName} · ${ripple.yieldDisplay}`);
    }
  }, [
    targetCategory,
    activeTargetName,
    profileId,
    scopedStrikes,
    focusedStrikeId,
    worldGeo,
    usGeo,
    onSelectRegion,
    rippleReplayNonce,
  ]);

  const activeTargetHasStrike = useMemo(
    () =>
      scopedStrikes.some(
        (s) =>
          normalizeRegionName(s.targetName) ===
          normalizeRegionName(activeTargetName)
      ),
    [scopedStrikes, activeTargetName]
  );

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-950 text-stone-100 overflow-hidden">
      {/* Map Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0F172A] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Globe2 className="h-4 w-4 text-red-400" aria-hidden="true" />
          <span className="font-display text-sm font-semibold text-white">
            Strategic Targeting &amp; Devastation Map
          </span>
          <span className="text-xs text-slate-400">
            · {targetCategory === 'state' ? 'U.S. Homeland Theater (Albers)' : 'Global Theater (Natural Earth)'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Map target scope"
            className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-800"
          >
            <button
              type="button"
              onClick={() => onSwitchScope('country')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                targetCategory === 'country'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              World Map
            </button>
            <button
              type="button"
              onClick={() => onSwitchScope('state')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                targetCategory === 'state'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              U.S. States Map
            </button>
          </div>

          {scopedStrikes.length > 0 && (
            <button
              type="button"
              onClick={() => setRippleReplayNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-800/80 bg-red-950/60 px-2.5 py-1 text-[11px] font-semibold text-red-200 transition-colors hover:bg-red-900/70 whitespace-nowrap shrink-0"
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              <span>Replay Blast Ripple</span>
            </button>
          )}
        </div>
      </div>

      {/* D3 SVG Viewport */}
      <div className="relative w-full bg-[#0B1320]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${targetCategory === 'state' ? US_WIDTH : WORLD_WIDTH} ${
            targetCategory === 'state' ? US_HEIGHT : WORLD_HEIGHT
          }`}
          role="img"
          aria-label={`D3 ${
            targetCategory === 'state' ? 'United States' : 'World'
          } nuclear targeting and devastation ripple map`}
          className="block h-auto w-full max-h-[380px] select-none"
        />

        {/* Subtle interactive corner readout (pointer-events-none so map clicks never block) */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-800/90 bg-[#0B1320]/90 px-3 py-1.5 text-[11px] backdrop-blur-sm">
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Locked: <strong className="text-white">{activeTargetName}</strong>
              {activeTargetHasStrike ? ' (Struck)' : ''}
            </span>
          </span>
          {hoveredName && (
            <span className="inline-flex items-center gap-1 text-slate-300 border-l border-slate-700 pl-2.5">
              <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
              <span>Click to target: {hoveredName}</span>
            </span>
          )}
        </div>
      </div>

      {/* Map Legend & Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0F172A] px-4 py-2.5 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-700 border border-amber-300" />
            <span>Locked Target</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-900 border border-red-300" />
            <span>Devastation Zone &amp; Fallout Ripple</span>
          </span>
          {targetCategory === 'country' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-400" />
              <span>Launch Origin (Washington, D.C.)</span>
            </span>
          )}
        </div>

        <span className="font-mono-num text-slate-400">
          {scopedStrikes.length > 0
            ? `${scopedStrikes.length} ${
                scopedStrikes.length === 1 ? 'detonation' : 'detonations'
              } active on map`
            : 'Click any region on the map to lock target'}
        </span>
      </div>
    </div>
  );
};
