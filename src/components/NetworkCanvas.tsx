import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import {
  ENTITY_META,
  Entity,
  EntityType,
  LabelMode,
  LayoutMode,
  RELATION_META,
  Relationship,
  SECTOR_META,
} from '../types/ecosystem';
import { EntityMetrics } from '../utils/graphAnalytics';
import { ComputedLayout, NodePosition, getNodeRadius } from '../utils/graphLayout';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface NetworkCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusEntity: (entityId: string) => void;
  fitEntitySet: (entityIds: string[]) => void;
}

interface NetworkCanvasProps {
  entities: Entity[];
  relationships: Relationship[];
  metrics: Record<string, EntityMetrics>;
  layout: ComputedLayout;
  layoutMode: LayoutMode;
  labelMode: LabelMode;
  selectedEntityId: string | null;
  selectedEdgeId: string | null;
  highlightedType: EntityType | null;
  activeCaseEntityIds: Set<string> | null;
  focusSet: { nodeIds: Set<string>; edgeIds: Set<string> } | null;
  pinnedIds: Set<string>;
  onSelectEntity: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onCameraChange?: (cam: CameraState) => void;
  leftInset: number;
  rightInset: number;
}

function pointToQuadDist(
  px: number,
  py: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
): number {
  let minD = Infinity;
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const bx = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const by = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    const d = Math.hypot(px - bx, py - by);
    if (d < minD) minD = d;
  }
  return minD;
}

function quadPoint(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
    y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1,
  };
}

function quadControl(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  mode: LayoutMode,
): { cx: number; cy: number } {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  if (mode === 'flow') {
    return { cx: mx, cy: my + (dx < 0 ? Math.min(80, Math.abs(dy) * 0.25 + 32) : 0) };
  }
  if (mode === 'holdings') {
    return { cx: mx, cy: y0 + dy * 0.48 };
  }
  // Subtle organic curvature so parallel links stay legible
  const dist = Math.hypot(dx, dy) || 1;
  const curve = Math.min(34, dist * 0.11);
  return { cx: mx - (dy / dist) * curve, cy: my + (dx / dist) * curve };
}

export const NetworkCanvas = React.forwardRef<NetworkCanvasHandle, NetworkCanvasProps>(
  function NetworkCanvas(
    {
      entities,
      relationships,
      metrics,
      layout,
      layoutMode,
      labelMode,
      selectedEntityId,
      selectedEdgeId,
      highlightedType,
      activeCaseEntityIds,
      focusSet,
      pinnedIds,
      onSelectEntity,
      onSelectEdge,
      onCameraChange,
      leftInset,
      rightInset,
    },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sizeRef = useRef({ w: 1440, h: 900 });
    const camRef = useRef<CameraState>({ x: 0, y: 0, zoom: 0.72 });
    const targetCamRef = useRef<CameraState>({ x: 0, y: 0, zoom: 0.72 });
    const animPositionsRef = useRef<Record<string, NodePosition>>({});
    const targetPositionsRef = useRef<Record<string, NodePosition>>(layout.positions);
    const userMovedNodesRef = useRef<Record<string, NodePosition>>({});
    const hoverNodeRef = useRef<string | null>(null);
    const hoverEdgeRef = useRef<string | null>(null);
    const dragRef = useRef<{
      kind: 'none' | 'pan' | 'node';
      nodeId?: string;
      startX: number;
      startY: number;
      camStartX: number;
      camStartY: number;
      moved: boolean;
    }>({ kind: 'none', startX: 0, startY: 0, camStartX: 0, camStartY: 0, moved: false });
    const rafRef = useRef<number | null>(null);
    const pulseTimeRef = useRef(0);
    const lastCamNotifyRef = useRef(0);
    const isInitialFitDoneRef = useRef(false);

    const entityById = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);
    const keyEntityIds = useMemo(() => {
      return new Set(
        [...entities]
          .sort((a, b) => (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0))
          .slice(0, 18)
          .map((e) => e.id),
      );
    }, [entities, metrics]);

    // Store latest props in refs so the RAF loop never tears down
    const stateRef = useRef({
      entities,
      relationships,
      metrics,
      layout,
      layoutMode,
      labelMode,
      selectedEntityId,
      selectedEdgeId,
      highlightedType,
      activeCaseEntityIds,
      focusSet,
      pinnedIds,
      entityById,
      keyEntityIds,
      leftInset,
      rightInset,
    });
    stateRef.current = {
      entities,
      relationships,
      metrics,
      layout,
      layoutMode,
      labelMode,
      selectedEntityId,
      selectedEdgeId,
      highlightedType,
      activeCaseEntityIds,
      focusSet,
      pinnedIds,
      entityById,
      keyEntityIds,
      leftInset,
      rightInset,
    };

    const onCamChangeRef = useRef(onCameraChange);
    onCamChangeRef.current = onCameraChange;

    const getFitCamera = useCallback(
      (bounds: { minX: number; maxX: number; minY: number; maxY: number }) => {
        const { w, h } = sizeRef.current;
        const { leftInset: li, rightInset: ri } = stateRef.current;
        const usableW = Math.max(320, w - li - ri - 40);
        const usableH = Math.max(300, h - 180);
        const bw = Math.max(120, bounds.maxX - bounds.minX);
        const bh = Math.max(120, bounds.maxY - bounds.minY);
        const zoom = Math.max(0.28, Math.min(1.65, Math.min(usableW / bw, usableH / bh)));
        const cx = (bounds.minX + bounds.maxX) / 2;
        const cy = (bounds.minY + bounds.maxY) / 2;
        // Shift world center into visible gap between left & right panels
        const panelCenterOffsetX = (li - ri) / 2;
        return {
          x: cx - panelCenterOffsetX / zoom,
          y: cy - 8 / zoom,
          zoom,
        };
      },
      [],
    );

    const requestDrawRef = useRef<() => void>(() => {});

    // Sync target layout positions when layout changes
    useEffect(() => {
      userMovedNodesRef.current = {};
      targetPositionsRef.current = layout.positions;
      const anim = animPositionsRef.current;
      let firstInit = false;
      for (const e of entities) {
        if (!anim[e.id]) {
          anim[e.id] = { ...layout.positions[e.id] };
          firstInit = true;
        }
      }
      if (!isInitialFitDoneRef.current || firstInit) {
        const cam = getFitCamera(layout.bounds);
        camRef.current = { ...cam };
        targetCamRef.current = { ...cam };
        isInitialFitDoneRef.current = true;
      } else {
        targetCamRef.current = getFitCamera(layout.bounds);
      }
      requestDrawRef.current();
    }, [layout, entities, getFitCamera]);

    // Trigger redraw on filter/selection/label changes
    useEffect(() => {
      requestDrawRef.current();
    }, [
      selectedEntityId,
      selectedEdgeId,
      highlightedType,
      activeCaseEntityIds,
      focusSet,
      labelMode,
      pinnedIds,
      relationships,
      leftInset,
      rightInset,
    ]);

    const screenToWorld = useCallback((sx: number, sy: number) => {
      const { w, h } = sizeRef.current;
      const cam = camRef.current;
      return {
        x: (sx - w / 2) / cam.zoom + cam.x,
        y: (sy - h / 2) / cam.zoom + cam.y,
      };
    }, []);

    const worldToScreen = useCallback((wx: number, wy: number) => {
      const { w, h } = sizeRef.current;
      const cam = camRef.current;
      return {
        x: (wx - cam.x) * cam.zoom + w / 2,
        y: (wy - cam.y) * cam.zoom + h / 2,
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        zoomIn() {
          targetCamRef.current.zoom = Math.min(3.5, targetCamRef.current.zoom * 1.28);
          requestDrawRef.current();
        },
        zoomOut() {
          targetCamRef.current.zoom = Math.max(0.24, targetCamRef.current.zoom / 1.28);
          requestDrawRef.current();
        },
        resetView() {
          targetCamRef.current = getFitCamera(stateRef.current.layout.bounds);
          requestDrawRef.current();
        },
        focusEntity(entityId: string) {
          const p = animPositionsRef.current[entityId] ?? targetPositionsRef.current[entityId];
          if (!p) return;
          const { leftInset: li, rightInset: ri } = stateRef.current;
          const zoom = Math.max(1.05, Math.min(1.55, targetCamRef.current.zoom));
          const offsetX = (li - ri) / 2;
          targetCamRef.current = {
            x: p.x - offsetX / zoom,
            y: p.y - 10 / zoom,
            zoom,
          };
          requestDrawRef.current();
        },
        fitEntitySet(entityIds: string[]) {
          if (entityIds.length === 0) return;
          let minX = Infinity;
          let maxX = -Infinity;
          let minY = Infinity;
          let maxY = -Infinity;
          for (const id of entityIds) {
            const p = targetPositionsRef.current[id];
            if (!p) continue;
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          }
          if (!Number.isFinite(minX)) return;
          targetCamRef.current = getFitCamera({
            minX: minX - 110,
            maxX: maxX + 110,
            minY: minY - 100,
            maxY: maxY + 100,
          });
          requestDrawRef.current();
        },
      }),
      [getFitCamera],
    );

    // Core canvas draw routine + smooth settle loop
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      let alive = true;
      let needsAnotherFrame = false;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        sizeRef.current = { w, h };
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!isInitialFitDoneRef.current) {
          const cam = getFitCamera(stateRef.current.layout.bounds);
          camRef.current = { ...cam };
          targetCamRef.current = { ...cam };
          isInitialFitDoneRef.current = true;
        }
        schedule();
      };

      const draw = (now: number) => {
        if (!alive) return;
        rafRef.current = null;
        needsAnotherFrame = false;

        const st = stateRef.current;
        const { w, h } = sizeRef.current;
        const cam = camRef.current;
        const tCam = targetCamRef.current;

        // Smooth camera interpolation
        const dCamX = tCam.x - cam.x;
        const dCamY = tCam.y - cam.y;
        const dCamZ = tCam.zoom - cam.zoom;
        if (Math.abs(dCamX) > 0.25 || Math.abs(dCamY) > 0.25 || Math.abs(dCamZ) > 0.001) {
          const ease = prefersReduced ? 1 : 0.16;
          cam.x += dCamX * ease;
          cam.y += dCamY * ease;
          cam.zoom += dCamZ * ease;
          needsAnotherFrame = true;
        } else {
          cam.x = tCam.x;
          cam.y = tCam.y;
          cam.zoom = tCam.zoom;
        }

        if (now - lastCamNotifyRef.current > 120) {
          lastCamNotifyRef.current = now;
          onCamChangeRef.current?.({ x: cam.x, y: cam.y, zoom: cam.zoom });
        }

        // Smooth node position interpolation
        const animPos = animPositionsRef.current;
        const targetPos = targetPositionsRef.current;
        for (const e of st.entities) {
          const dst = userMovedNodesRef.current[e.id] ?? targetPos[e.id];
          if (!dst) continue;
          const cur = animPos[e.id] ?? (animPos[e.id] = { ...dst });
          const dx = dst.x - cur.x;
          const dy = dst.y - cur.y;
          if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
            const ease = prefersReduced ? 1 : 0.16;
            cur.x += dx * ease;
            cur.y += dy * ease;
            needsAnotherFrame = true;
          } else {
            cur.x = dst.x;
            cur.y = dst.y;
          }
        }

        // Background clear
        ctx.fillStyle = '#080808';
        ctx.fillRect(0, 0, w, h);

        // Subtle cartographic dot grid in world space
        const gridStep = 100;
        const leftW = -w / 2 / cam.zoom + cam.x;
        const rightW = w / 2 / cam.zoom + cam.x;
        const topW = -h / 2 / cam.zoom + cam.y;
        const bottomW = h / 2 / cam.zoom + cam.y;

        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.x, -cam.y);

        // Grid ticks
        ctx.fillStyle = 'rgba(241, 241, 237, 0.08)';
        const startX = Math.floor(leftW / gridStep) * gridStep;
        const startY = Math.floor(topW / gridStep) * gridStep;
        const dotSize = 1.3 / cam.zoom;
        for (let gx = startX; gx <= rightW; gx += gridStep) {
          for (let gy = startY; gy <= bottomW; gy += gridStep) {
            ctx.fillRect(gx - dotSize / 2, gy - dotSize / 2, dotSize, dotSize);
          }
        }

        // Faint origin crosshairs
        ctx.strokeStyle = 'rgba(241, 241, 237, 0.045)';
        ctx.lineWidth = 1 / cam.zoom;
        ctx.beginPath();
        ctx.moveTo(leftW, 0);
        ctx.lineTo(rightW, 0);
        ctx.moveTo(0, topW);
        ctx.lineTo(0, bottomW);
        ctx.stroke();

        // Layout-specific structural guides
        if (st.layoutMode === 'orbit') {
          const ringLabels = ['CORE SOVEREIGN', 'HOLDINGS & GROUPS', 'OPERATING UNITS', 'FOREIGN & PROJECTS'];
          const fontPx = Math.min(18, Math.max(9.5, 10 / Math.max(0.55, cam.zoom)));
          st.layout.orbitRadii.forEach((r, idx) => {
            ctx.strokeStyle = 'rgba(241, 241, 237, 0.09)';
            ctx.lineWidth = 1 / cam.zoom;
            ctx.setLineDash(idx % 2 === 0 ? [] : [4 / cam.zoom, 6 / cam.zoom]);
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(148, 148, 148, 0.65)';
            ctx.font = `400 ${fontPx}px "IBM Plex Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(ringLabels[idx] ?? '', 0, -r - 8 / cam.zoom);
          });
        } else if (st.layoutMode === 'clusters') {
          const fontPx = Math.min(18, Math.max(10, 11 / Math.max(0.58, cam.zoom)));
          for (const halo of st.layout.halos) {
            const meta = SECTOR_META[halo.sector];
            ctx.strokeStyle = `${meta.color}36`;
            ctx.lineWidth = 1 / cam.zoom;
            ctx.setLineDash([5 / cam.zoom, 5 / cam.zoom]);
            ctx.beginPath();
            ctx.arc(halo.x, halo.y, halo.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = `${meta.color}e0`;
            ctx.font = `500 ${fontPx}px "IBM Plex Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(meta.label.toUpperCase(), halo.x, halo.y - halo.radius - 10 / cam.zoom);
          }
        } else if (st.layoutMode === 'flow') {
          const headerY = st.layout.bounds.minY + 42;
          const titlePx = Math.min(24, Math.max(11, 10.5 / Math.max(0.42, cam.zoom)));
          const subPx = Math.min(18, Math.max(9.5, 9 / Math.max(0.48, cam.zoom)));
          for (const col of st.layout.flowColumns) {
            ctx.strokeStyle = 'rgba(241, 241, 237, 0.08)';
            ctx.lineWidth = 1 / cam.zoom;
            ctx.beginPath();
            ctx.moveTo(col.x, headerY + 38);
            ctx.lineTo(col.x, st.layout.bounds.maxY - 24);
            ctx.stroke();
            ctx.fillStyle = '#e8ff00';
            ctx.font = `500 ${titlePx}px "IBM Plex Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(col.title, col.x, headerY);
            ctx.fillStyle = '#949494';
            ctx.font = `400 ${subPx}px "Hanken Grotesk", sans-serif`;
            ctx.fillText(col.subtitle, col.x, headerY + titlePx + 6);
          }
        } else if (st.layoutMode === 'holdings') {
          const fontPx = Math.min(18, Math.max(10, 10.5 / Math.max(0.55, cam.zoom)));
          for (const line of st.layout.tierLines) {
            ctx.strokeStyle = 'rgba(241, 241, 237, 0.08)';
            ctx.lineWidth = 1 / cam.zoom;
            ctx.setLineDash([4 / cam.zoom, 6 / cam.zoom]);
            ctx.beginPath();
            ctx.moveTo(-980, line.y);
            ctx.lineTo(980, line.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(148, 148, 148, 0.7)';
            ctx.font = `400 ${fontPx}px "IBM Plex Mono", monospace`;
            ctx.textAlign = 'left';
            ctx.fillText(line.label, -960, line.y - 54);
          }
        }

        // Determine active highlight sets
        const hoverNode = hoverNodeRef.current;
        const hoverEdge = hoverEdgeRef.current;
        const activeFocusNode = st.selectedEntityId ?? hoverNode;

        const connectedNodes = new Set<string>();
        const connectedEdges = new Set<string>();
        if (activeFocusNode) {
          connectedNodes.add(activeFocusNode);
          for (const r of st.relationships) {
            if (r.source === activeFocusNode || r.target === activeFocusNode) {
              connectedEdges.add(r.id);
              connectedNodes.add(r.source);
              connectedNodes.add(r.target);
            }
          }
        }

        const hasModeFilter = Boolean(
          st.focusSet || st.activeCaseEntityIds || st.highlightedType || activeFocusNode || st.selectedEdgeId,
        );

        const isNodeActive = (entity: Entity): boolean => {
          if (st.focusSet) return st.focusSet.nodeIds.has(entity.id);
          if (activeFocusNode) return connectedNodes.has(entity.id);
          if (st.selectedEdgeId) {
            const rel = st.relationships.find((r) => r.id === st.selectedEdgeId);
            return rel ? rel.source === entity.id || rel.target === entity.id : false;
          }
          if (st.highlightedType) return entity.type === st.highlightedType;
          if (st.activeCaseEntityIds) return st.activeCaseEntityIds.has(entity.id);
          return true;
        };

        const isEdgeActive = (rel: Relationship): boolean => {
          if (st.focusSet) return st.focusSet.edgeIds.has(rel.id);
          if (st.selectedEdgeId) return rel.id === st.selectedEdgeId;
          if (hoverEdge === rel.id) return true;
          if (activeFocusNode) return connectedEdges.has(rel.id);
          if (st.highlightedType) {
            const s = st.entityById.get(rel.source);
            const t = st.entityById.get(rel.target);
            return s?.type === st.highlightedType || t?.type === st.highlightedType;
          }
          if (st.activeCaseEntityIds) {
            return st.activeCaseEntityIds.has(rel.source) && st.activeCaseEntityIds.has(rel.target);
          }
          return true;
        };

        // Only animate flow pulses when something specific is highlighted/selected (saves CPU)
        const shouldAnimatePulses =
          !prefersReduced &&
          Boolean(st.focusSet || st.selectedEntityId || st.selectedEdgeId || hoverNode || hoverEdge);
        if (shouldAnimatePulses) {
          pulseTimeRef.current = (now * 0.00042) % 1;
          needsAnotherFrame = true;
        }

        // Draw edges
        const edgeLabelsToDraw: Array<{
          rel: Relationship;
          x: number;
          y: number;
          color: string;
        }> = [];

        for (const r of st.relationships) {
          const p0 = animPos[r.source];
          const p1 = animPos[r.target];
          if (!p0 || !p1) continue;

          const active = isEdgeActive(r);
          const isSelected = r.id === st.selectedEdgeId || r.id === hoverEdge;
          const relColor = RELATION_META[r.type].color;
          const { cx, cy } = quadControl(p0.x, p0.y, p1.x, p1.y, st.layoutMode);

          const baseWidth =
            st.layoutMode === 'flow'
              ? Math.max(0.8, Math.min(7.5, Math.sqrt(r.valueUsdB) * 1.15))
              : Math.max(0.65, Math.min(3.6, Math.sqrt(r.valueUsdB) * 0.55));

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(cx, cy, p1.x, p1.y);

          if (r.verification === 'reported') {
            ctx.setLineDash([4.5 / cam.zoom, 4 / cam.zoom]);
          }

          if (isSelected) {
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = 0.96;
            ctx.lineWidth = (baseWidth + 1.4) / Math.max(0.7, cam.zoom);
          } else if (active) {
            ctx.strokeStyle = relColor;
            ctx.globalAlpha = hasModeFilter ? (st.layoutMode === 'flow' ? 0.62 : 0.85) : st.layoutMode === 'flow' ? 0.34 : 0.38;
            ctx.lineWidth = baseWidth / Math.max(0.72, cam.zoom * 0.85);
          } else {
            ctx.strokeStyle = '#5c5c5a';
            ctx.globalAlpha = 0.1;
            ctx.lineWidth = 0.6 / Math.max(0.7, cam.zoom);
          }

          ctx.stroke();
          ctx.setLineDash([]);

          // Directional arrow & flow pulse dot on active edges when focused
          if ((active && hasModeFilter) || isSelected) {
            const targetEntity = st.entityById.get(r.target);
            if (targetEntity) {
              const tr = getNodeRadius(targetEntity, st.metrics[targetEntity.id]);
              const dTotal = Math.hypot(p1.x - cx, p1.y - cy) || 1;
              const tArrow = Math.max(0.55, 1 - (tr + 5) / dTotal);
              const tip = quadPoint(tArrow, p0.x, p0.y, cx, cy, p1.x, p1.y);
              const prev = quadPoint(Math.max(0, tArrow - 0.04), p0.x, p0.y, cx, cy, p1.x, p1.y);
              const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
              const aLen = 6 / Math.max(0.75, cam.zoom);
              ctx.fillStyle = isSelected ? '#ffffff' : relColor;
              ctx.globalAlpha = 0.92;
              ctx.beginPath();
              ctx.moveTo(tip.x, tip.y);
              ctx.lineTo(tip.x - aLen * Math.cos(ang - 0.45), tip.y - aLen * Math.sin(ang - 0.45));
              ctx.lineTo(tip.x - aLen * Math.cos(ang + 0.45), tip.y - aLen * Math.sin(ang + 0.45));
              ctx.closePath();
              ctx.fill();
            }

            if (shouldAnimatePulses) {
              const pt = quadPoint(pulseTimeRef.current, p0.x, p0.y, cx, cy, p1.x, p1.y);
              ctx.fillStyle = '#ffffff';
              ctx.globalAlpha = 0.95;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 2.2 / Math.max(0.75, cam.zoom), 0, Math.PI * 2);
              ctx.fill();
            }

            // Queue edge value label when focused or hovered (avoid label soup)
            const showEdgeLbl =
              isSelected ||
              (activeFocusNode && (r.source === activeFocusNode || r.target === activeFocusNode)) ||
              (st.focusSet && st.focusSet.edgeIds.has(r.id) && r.valueUsdB >= 2.0);
            if (showEdgeLbl && cam.zoom >= 0.48) {
              const mid = quadPoint(0.5, p0.x, p0.y, cx, cy, p1.x, p1.y);
              edgeLabelsToDraw.push({ rel: r, x: mid.x, y: mid.y, color: isSelected ? '#ffffff' : relColor });
            }
          }

          ctx.restore();
        }

        // Draw nodes
        for (const e of st.entities) {
          const p = animPos[e.id];
          if (!p) continue;
          const r = getNodeRadius(e, st.metrics[e.id]);
          const active = isNodeActive(e);
          const isSelected = e.id === st.selectedEntityId;
          const isHovered = e.id === hoverNode;
          const isPinned = st.pinnedIds.has(e.id);
          const color = ENTITY_META[e.type].color;

          ctx.save();
          ctx.globalAlpha = active || isSelected || isHovered ? 1 : 0.14;

          // Subtle ring for hubs, case file focus, or pinned nodes
          if (isSelected || isHovered) {
            ctx.strokeStyle = isSelected ? '#e8ff00' : '#ffffff';
            ctx.lineWidth = 2 / Math.max(0.7, cam.zoom);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r + 5 / Math.max(0.8, cam.zoom), 0, Math.PI * 2);
            ctx.stroke();
          } else if (active && st.activeCaseEntityIds && st.activeCaseEntityIds.has(e.id)) {
            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 1.2 / Math.max(0.7, cam.zoom);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r + 3.5 / Math.max(0.8, cam.zoom), 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          // Node body shape subtlety: SOE/Gov get crisp outer ring, projects get subtle diamond/square notch
          if (e.type === 'project') {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - r * 1.1);
            ctx.lineTo(p.x + r * 1.1, p.y);
            ctx.lineTo(p.x, p.y + r * 1.1);
            ctx.lineTo(p.x - r * 1.1, p.y);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#080808';
            ctx.lineWidth = 1.2 / Math.max(0.7, cam.zoom);
            ctx.stroke();
          } else {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#080808';
            ctx.lineWidth = 1.2 / Math.max(0.7, cam.zoom);
            ctx.stroke();

            // Inner dark dot for controlling families & state regulators
            if (e.type === 'family' || e.type === 'gov') {
              ctx.fillStyle = '#080808';
              ctx.beginPath();
              ctx.arc(p.x, p.y, Math.max(2, r * 0.34), 0, Math.PI * 2);
              ctx.fill();
            }
          }

          if (isPinned) {
            ctx.strokeStyle = '#e8ff00';
            ctx.lineWidth = 1 / Math.max(0.7, cam.zoom);
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r + 8 / Math.max(0.8, cam.zoom), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          ctx.restore();
        }

        // Draw midpoint edge value badges (max 16 to avoid visual clutter)
        const cappedEdgeLabels = edgeLabelsToDraw.slice(0, 16);
        for (const el of cappedEdgeLabels) {
          const text = el.rel.label;
          const fontSize = Math.max(8.5, 9.5 / Math.max(0.78, Math.min(1.25, cam.zoom)));
          ctx.save();
          ctx.font = `500 ${fontSize}px "IBM Plex Mono", monospace`;
          const tw = ctx.measureText(text).width;
          const padX = 5 / Math.max(0.8, cam.zoom);
          const padY = 2.5 / Math.max(0.8, cam.zoom);
          const bh = fontSize + padY * 2;
          ctx.fillStyle = 'rgba(8, 8, 8, 0.92)';
          ctx.fillRect(el.x - tw / 2 - padX, el.y - bh / 2, tw + padX * 2, bh);
          ctx.strokeStyle = el.color;
          ctx.lineWidth = 0.75 / Math.max(0.8, cam.zoom);
          ctx.strokeRect(el.x - tw / 2 - padX, el.y - bh / 2, tw + padX * 2, bh);
          ctx.fillStyle = '#f1f1ed';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, el.x, el.y + 0.5 / cam.zoom);
          ctx.restore();
        }

        // Draw entity labels
        for (const e of st.entities) {
          const p = animPos[e.id];
          if (!p) continue;
          const r = getNodeRadius(e, st.metrics[e.id]);
          const isSelected = e.id === st.selectedEntityId;
          const isHovered = e.id === hoverNode;
          const isConnected = activeFocusNode ? connectedNodes.has(e.id) : false;
          const isInCase = st.activeCaseEntityIds ? st.activeCaseEntityIds.has(e.id) : false;
          const isInFocus = st.focusSet ? st.focusSet.nodeIds.has(e.id) : false;
          const isKey = st.keyEntityIds.has(e.id);

          let show = false;
          if (isSelected || isHovered || isConnected || isInFocus) {
            show = true;
          } else if (st.labelMode === 'all') {
            show = isNodeActive(e) && cam.zoom >= 0.36;
          } else if (st.labelMode === 'key') {
            show = isKey || isInCase || (st.highlightedType ? e.type === st.highlightedType : false);
          } else {
            // 'off' mode: crisp void constellation, show only active case file hubs if isolated
            show = false;
          }

          if (!show) continue;

          const label = e.shortName ?? e.name;
          const fs =
            isSelected || isHovered
              ? 12 / Math.max(0.82, Math.min(1.2, cam.zoom))
              : isKey
                ? 10.5 / Math.max(0.8, Math.min(1.25, cam.zoom))
                : 9.5 / Math.max(0.78, Math.min(1.25, cam.zoom));

          ctx.save();
          ctx.font = `${isSelected || isHovered || isKey ? 500 : 400} ${fs}px "Hanken Grotesk", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          const ty = p.y + r + 5 / Math.max(0.8, cam.zoom);

          // Crisp dark outline stroke for zero-clutter legibility over wires
          ctx.lineWidth = 3.2 / Math.max(0.75, cam.zoom);
          ctx.strokeStyle = 'rgba(8, 8, 8, 0.94)';
          ctx.lineJoin = 'round';
          ctx.strokeText(label, p.x, ty);

          ctx.fillStyle = isSelected ? '#e8ff00' : isHovered ? '#ffffff' : isKey ? '#f1f1ed' : '#c9c9c3';
          ctx.fillText(label, p.x, ty);
          ctx.restore();
        }

        ctx.restore();

        if (needsAnotherFrame) {
          schedule();
        }
      };

      const schedule = () => {
        if (!alive || rafRef.current !== null) return;
        rafRef.current = window.requestAnimationFrame(draw);
      };

      requestDrawRef.current = schedule;
      resize();
      window.addEventListener('resize', resize);

      return () => {
        alive = false;
        window.removeEventListener('resize', resize);
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, [getFitCamera]);

    const hitTestNode = useCallback(
      (sx: number, sy: number): string | null => {
        const { x: wx, y: wy } = screenToWorld(sx, sy);
        const st = stateRef.current;
        const animPos = animPositionsRef.current;
        let hit: string | null = null;
        let bestDist = Infinity;
        for (let i = st.entities.length - 1; i >= 0; i--) {
          const e = st.entities[i];
          const p = animPos[e.id];
          if (!p) continue;
          const r = getNodeRadius(e, st.metrics[e.id]) + 6 / Math.max(0.6, camRef.current.zoom);
          const d = Math.hypot(wx - p.x, wy - p.y);
          if (d <= r && d < bestDist) {
            bestDist = d;
            hit = e.id;
          }
        }
        return hit;
      },
      [screenToWorld],
    );

    const hitTestEdge = useCallback(
      (sx: number, sy: number): string | null => {
        const { x: wx, y: wy } = screenToWorld(sx, sy);
        const st = stateRef.current;
        const animPos = animPositionsRef.current;
        const threshold = 9 / Math.max(0.55, camRef.current.zoom);
        let bestId: string | null = null;
        let bestDist = threshold;

        for (const r of st.relationships) {
          const p0 = animPos[r.source];
          const p1 = animPos[r.target];
          if (!p0 || !p1) continue;
          const { cx, cy } = quadControl(p0.x, p0.y, p1.x, p1.y, st.layoutMode);
          const d = pointToQuadDist(wx, wy, p0.x, p0.y, cx, cy, p1.x, p1.y);
          if (d < bestDist) {
            bestDist = d;
            bestId = r.id;
          }
        }
        return bestId;
      },
      [screenToWorld],
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      e.currentTarget.setPointerCapture(e.pointerId);

      const nodeId = hitTestNode(sx, sy);
      if (nodeId && stateRef.current.layoutMode === 'network') {
        dragRef.current = {
          kind: 'node',
          nodeId,
          startX: sx,
          startY: sy,
          camStartX: camRef.current.x,
          camStartY: camRef.current.y,
          moved: false,
        };
      } else {
        dragRef.current = {
          kind: 'pan',
          startX: sx,
          startY: sy,
          camStartX: camRef.current.x,
          camStartY: camRef.current.y,
          moved: false,
        };
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const drag = dragRef.current;

      if (drag.kind === 'pan') {
        const dx = sx - drag.startX;
        const dy = sy - drag.startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
        const nextX = drag.camStartX - dx / camRef.current.zoom;
        const nextY = drag.camStartY - dy / camRef.current.zoom;
        camRef.current.x = nextX;
        camRef.current.y = nextY;
        targetCamRef.current.x = nextX;
        targetCamRef.current.y = nextY;
        requestDrawRef.current();
        return;
      }

      if (drag.kind === 'node' && drag.nodeId) {
        const dx = sx - drag.startX;
        const dy = sy - drag.startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          drag.moved = true;
          const wPos = screenToWorld(sx, sy);
          userMovedNodesRef.current[drag.nodeId] = wPos;
          animPositionsRef.current[drag.nodeId] = wPos;
          requestDrawRef.current();
        }
        return;
      }

      const prevNode = hoverNodeRef.current;
      const prevEdge = hoverEdgeRef.current;
      const nodeId = hitTestNode(sx, sy);
      const edgeId = nodeId ? null : hitTestEdge(sx, sy);
      hoverNodeRef.current = nodeId;
      hoverEdgeRef.current = edgeId;
      e.currentTarget.style.cursor = nodeId || edgeId ? 'pointer' : 'grab';
      if (prevNode !== nodeId || prevEdge !== edgeId) {
        requestDrawRef.current();
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const drag = dragRef.current;
      dragRef.current = {
        kind: 'none',
        startX: 0,
        startY: 0,
        camStartX: 0,
        camStartY: 0,
        moved: false,
      };
      if (drag.moved) return;

      const nodeId = hitTestNode(sx, sy);
      if (nodeId) {
        onSelectEdge(null);
        onSelectEntity(nodeId);
        return;
      }
      const edgeId = hitTestEdge(sx, sy);
      if (edgeId) {
        onSelectEntity(null);
        onSelectEdge(edgeId);
        return;
      }
      onSelectEntity(null);
      onSelectEdge(null);
    };

    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = screenToWorld(sx, sy);

      const factor = Math.exp(-e.deltaY * 0.00115);
      const nextZoom = Math.max(0.24, Math.min(3.6, targetCamRef.current.zoom * factor));
      const { w, h } = sizeRef.current;
      targetCamRef.current = {
        zoom: nextZoom,
        x: before.x - (sx - w / 2) / nextZoom,
        y: before.y - (sy - h / 2) / nextZoom,
      };
      camRef.current = { ...targetCamRef.current };
      requestDrawRef.current();
    };

    // Keep accessible keyboard readout of hovered entity? Screen pos unused except reference
    void worldToScreen;

    return (
      <canvas
        ref={canvasRef}
        data-testid="network-canvas"
        aria-label="Interactive network map of Indonesian national, state-owned, and international corporate relationships"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          hoverNodeRef.current = null;
          hoverEdgeRef.current = null;
          requestDrawRef.current();
        }}
        onWheel={handleWheel}
        className="fixed inset-0 w-full h-full touch-none select-none block"
      />
    );
  },
);
