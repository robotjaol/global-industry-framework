import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ENTITIES } from './data/entities';
import { RELATIONSHIPS } from './data/edges';
import { CASE_FILES } from './data/caseFiles';
import {
  EntityType,
  LabelMode,
  LayoutMode,
  OriginType,
  RelationType,
  ViewMode,
} from './types/ecosystem';
import {
  computeEntityMetrics,
  filterRelationships,
  getDirectNeighbors,
  getEntityTypeCounts,
  getHeadlineBreakdown,
  getMostConnected,
  getVerificationCounts,
  traceCapitalFlow,
} from './utils/graphAnalytics';
import { computeGraphLayout } from './utils/graphLayout';
import { CameraState, NetworkCanvas, NetworkCanvasHandle } from './components/NetworkCanvas';
import { TopBar } from './components/TopBar';
import { LeftRail } from './components/LeftRail';
import { RightPanel } from './components/RightPanel';
import { BottomHud } from './components/BottomHud';
import { CaseFilePaper } from './components/CaseFilePaper';
import { EntityDossierPaper } from './components/EntityDossierPaper';
import { IndexView } from './components/IndexView';
import { SectorsView } from './components/SectorsView';
import { AboutView } from './components/AboutView';
import {
  isSoundEnabled,
  playNodeClick,
  playPageTurn,
  playPaperClose,
  playPaperOpen,
  playStampThud,
  setSoundEnabled,
} from './utils/soundFx';

const STORAGE_BOOKMARKS = 'kapital_id_bookmarks_v1';
const STORAGE_PINS = 'kapital_id_pins_v1';

function loadSet(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const canvasRef = useRef<NetworkCanvasHandle | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 : false,
  );

  const [view, setView] = useState<ViewMode>('map');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('network');
  const [labelMode, setLabelMode] = useState<LabelMode>('key');
  const [leftOpen, setLeftOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true,
  );
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [paperOpen, setPaperOpen] = useState(false);
  const [entityPaperOpen, setEntityPaperOpen] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());

  // Filters
  const [highlightedType, setHighlightedType] = useState<EntityType | null>(null);
  const [activeRelations, setActiveRelations] = useState<Set<RelationType>>(new Set());
  const [originFilter, setOriginFilter] = useState<'all' | OriginType>('all');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'primary' | 'reported'>('all');
  const [minValueUsdB, setMinValueUsdB] = useState(0);

  // Ego isolation / money trace state
  const [focusMode, setFocusMode] = useState<'none' | 'ego' | 'trace'>('none');
  const [focusAnchorId, setFocusAnchorId] = useState<string | null>(null);

  // Persisted bookmarks & pins
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => loadSet(STORAGE_BOOKMARKS));
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => loadSet(STORAGE_PINS));

  const [camera, setCamera] = useState<CameraState>({ x: 0, y: 0, zoom: 0.72 });

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 960);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify([...bookmarkedIds]));
    } catch {}
  }, [bookmarkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PINS, JSON.stringify([...pinnedIds]));
    } catch {}
  }, [pinnedIds]);

  // Filtered entities & relationships
  const visibleEntities = useMemo(() => {
    if (originFilter === 'all') return ENTITIES;
    return ENTITIES.filter((e) => e.origin === originFilter);
  }, [originFilter]);

  const visibleEntityIds = useMemo(
    () => new Set(visibleEntities.map((e) => e.id)),
    [visibleEntities],
  );

  const visibleRelationships = useMemo(() => {
    const byAttr = filterRelationships(RELATIONSHIPS, {
      relationTypes: activeRelations,
      verification: verificationFilter,
      minValueUsdB,
    });
    return byAttr.filter((r) => visibleEntityIds.has(r.source) && visibleEntityIds.has(r.target));
  }, [activeRelations, verificationFilter, minValueUsdB, visibleEntityIds]);

  const fullMetrics = useMemo(
    () => computeEntityMetrics(ENTITIES, RELATIONSHIPS),
    [],
  );

  const visibleMetrics = useMemo(
    () => computeEntityMetrics(visibleEntities, visibleRelationships),
    [visibleEntities, visibleRelationships],
  );

  const entityTypeCounts = useMemo(() => getEntityTypeCounts(ENTITIES), []);
  const mostConnected = useMemo(
    () => getMostConnected(ENTITIES, fullMetrics, 10),
    [fullMetrics],
  );
  const headline = useMemo(() => getHeadlineBreakdown(RELATIONSHIPS), []);
  const verificationCounts = useMemo(() => getVerificationCounts(RELATIONSHIPS), []);

  const layout = useMemo(
    () => computeGraphLayout(layoutMode, visibleEntities, visibleRelationships, visibleMetrics),
    [layoutMode, visibleEntities, visibleRelationships, visibleMetrics],
  );

  const activeCase = useMemo(
    () => CASE_FILES.find((cf) => cf.id === activeCaseId) ?? null,
    [activeCaseId],
  );

  const activeCaseEntityIds = useMemo(
    () => (activeCase ? new Set(activeCase.entityIds) : null),
    [activeCase],
  );

  const selectedEntity = useMemo(
    () => ENTITIES.find((e) => e.id === selectedEntityId) ?? null,
    [selectedEntityId],
  );

  const selectedEdge = useMemo(
    () => RELATIONSHIPS.find((r) => r.id === selectedEdgeId) ?? null,
    [selectedEdgeId],
  );

  const focusSet = useMemo(() => {
    if (focusMode === 'none' || !focusAnchorId) return null;
    if (focusMode === 'ego') {
      return getDirectNeighbors(focusAnchorId, visibleRelationships, 1);
    }
    const traced = traceCapitalFlow(focusAnchorId, visibleRelationships, 2);
    return { nodeIds: traced.nodeIds, edgeIds: traced.edgeIds };
  }, [focusMode, focusAnchorId, visibleRelationships]);

  const hasActiveFilters =
    highlightedType !== null ||
    activeRelations.size > 0 ||
    originFilter !== 'all' ||
    verificationFilter !== 'all' ||
    minValueUsdB > 0;

  const handleSelectEntity = useCallback(
    (id: string | null) => {
      setSelectedEntityId(id);
      if (id) {
        playNodeClick();
        setSelectedEdgeId(null);
        setRightOpen(true);
        if (focusMode !== 'none' && focusAnchorId !== id) {
          setFocusMode('none');
          setFocusAnchorId(null);
        }
        window.setTimeout(() => {
          canvasRef.current?.focusEntity(id);
        }, 40);
      } else {
        setEntityPaperOpen(false);
        setFocusMode('none');
        setFocusAnchorId(null);
      }
    },
    [focusMode, focusAnchorId],
  );

  const handleSelectEdge = useCallback((id: string | null) => {
    setSelectedEdgeId(id);
    if (id) {
      playNodeClick();
      setSelectedEntityId(null);
      setEntityPaperOpen(false);
      setRightOpen(true);
    }
  }, []);

  const handleSelectCase = useCallback(
    (id: string | null) => {
      setActiveCaseId(id);
      setSelectedEntityId(null);
      setSelectedEdgeId(null);
      setEntityPaperOpen(false);
      setFocusMode('none');
      setFocusAnchorId(null);
      if (id) {
        playNodeClick();
        setHighlightedType(null);
        setRightOpen(true);
        const cf = CASE_FILES.find((c) => c.id === id);
        if (cf) {
          if (isMobile) setLeftOpen(false);
          window.setTimeout(() => {
            canvasRef.current?.fitEntitySet(cf.entityIds);
          }, 60);
        }
      } else {
        setPaperOpen(false);
        window.setTimeout(() => {
          canvasRef.current?.resetView();
        }, 60);
      }
    },
    [isMobile],
  );

  const handleJumpToEntityFromView = useCallback((id: string) => {
    playNodeClick();
    setPaperOpen(false);
    setEntityPaperOpen(false);
    setView('map');
    setOriginFilter('all');
    setSelectedEdgeId(null);
    setSelectedEntityId(id);
    setRightOpen(true);
    window.setTimeout(() => {
      canvasRef.current?.focusEntity(id);
    }, 80);
  }, []);

  const handleJumpToEdgeFromView = useCallback((id: string) => {
    playNodeClick();
    setPaperOpen(false);
    setEntityPaperOpen(false);
    setView('map');
    setSelectedEntityId(null);
    setSelectedEdgeId(id);
    setRightOpen(true);
  }, []);

  const handleResetHome = useCallback(() => {
    playPageTurn();
    setView('map');
    setSelectedEntityId(null);
    setSelectedEdgeId(null);
    setActiveCaseId(null);
    setPaperOpen(false);
    setEntityPaperOpen(false);
    setFocusMode('none');
    setFocusAnchorId(null);
    setHighlightedType(null);
    setActiveRelations(new Set());
    setOriginFilter('all');
    setVerificationFilter('all');
    setMinValueUsdB(0);
    window.setTimeout(() => canvasRef.current?.resetView(), 40);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) playPageTurn();
      return next;
    });
  }, []);

  const handleOpenCasePaper = useCallback(() => {
    setEntityPaperOpen(false);
    setPaperOpen(true);
    playPaperOpen();
  }, []);

  const handleOpenEntityPaper = useCallback(() => {
    setPaperOpen(false);
    setEntityPaperOpen(true);
    playPaperOpen();
  }, []);

  const handleToggleType = useCallback((type: EntityType) => {
    setHighlightedType((prev) => (prev === type ? null : type));
  }, []);

  const handleToggleRelation = useCallback((type: RelationType) => {
    setActiveRelations((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }, []);

  const handleTogglePin = useCallback((id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleToggleBookmark = useCallback((id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '1') setLayoutMode('network');
      else if (e.key === '2') setLayoutMode('orbit');
      else if (e.key === '3') setLayoutMode('clusters');
      else if (e.key === '4') setLayoutMode('flow');
      else if (e.key === '5') setLayoutMode('holdings');
      else if (e.key.toLowerCase() === 'r') canvasRef.current?.resetView();
      else if (e.key === 'Escape') {
        if (entityPaperOpen) {
          playPaperClose();
          setEntityPaperOpen(false);
        } else if (paperOpen) {
          playPaperClose();
          setPaperOpen(false);
        } else if (selectedEntityId || selectedEdgeId) {
          setSelectedEntityId(null);
          setSelectedEdgeId(null);
          setFocusMode('none');
          setFocusAnchorId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entityPaperOpen, paperOpen, selectedEntityId, selectedEdgeId]);

  const leftInset = !isMobile && leftOpen ? 248 : 0;
  const rightInset = !isMobile && rightOpen ? 372 : 0;

  return (
    <div
      className="relative w-full h-full bg-[#080808] text-[#f1f1ed] overflow-hidden"
      data-view={view}
      data-layout={layoutMode}
    >
      {/* Persistent full-bleed interactive network canvas */}
      <NetworkCanvas
        ref={canvasRef}
        entities={visibleEntities}
        relationships={visibleRelationships}
        metrics={visibleMetrics}
        layout={layout}
        layoutMode={layoutMode}
        labelMode={labelMode}
        selectedEntityId={selectedEntityId}
        selectedEdgeId={selectedEdgeId}
        highlightedType={highlightedType}
        activeCaseEntityIds={activeCaseEntityIds}
        focusSet={focusSet}
        pinnedIds={pinnedIds}
        onSelectEntity={handleSelectEntity}
        onSelectEdge={handleSelectEdge}
        onCameraChange={setCamera}
        leftInset={leftInset}
        rightInset={rightInset}
      />

      {/* Top navigation bar */}
      <TopBar
        view={view}
        onChangeView={(next) => {
          playPageTurn();
          setView(next);
          if (next === 'map') {
            window.setTimeout(() => canvasRef.current?.resetView(), 40);
          }
        }}
        entities={ENTITIES}
        onSelectEntity={handleJumpToEntityFromView}
        onResetHome={handleResetHome}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Map view overlays */}
      {view === 'map' && (
        <>
          <LeftRail
            open={leftOpen}
            onToggleOpen={() => setLeftOpen((o) => !o)}
            caseFiles={CASE_FILES}
            activeCaseId={activeCaseId}
            onSelectCase={handleSelectCase}
            onOpenPaper={handleOpenCasePaper}
            entityTypeCounts={entityTypeCounts}
            highlightedType={highlightedType}
            onToggleType={handleToggleType}
            activeRelations={activeRelations}
            onToggleRelation={handleToggleRelation}
            originFilter={originFilter}
            onChangeOrigin={setOriginFilter}
            verificationFilter={verificationFilter}
            onChangeVerification={setVerificationFilter}
            minValueUsdB={minValueUsdB}
            onChangeMinValue={setMinValueUsdB}
            onResetFilters={() => {
              setHighlightedType(null);
              setActiveRelations(new Set());
              setOriginFilter('all');
              setVerificationFilter('all');
              setMinValueUsdB(0);
            }}
            hasActiveFilters={hasActiveFilters}
          />

          <RightPanel
            open={rightOpen}
            onToggleOpen={() => setRightOpen((o) => !o)}
            entities={ENTITIES}
            relationships={RELATIONSHIPS}
            metrics={fullMetrics}
            mostConnected={mostConnected}
            headline={headline}
            verificationCounts={verificationCounts}
            selectedEntity={selectedEntity}
            selectedEdge={selectedEdge}
            activeCase={activeCase}
            isFocusActive={focusMode === 'ego' && focusAnchorId === selectedEntityId}
            isPinned={selectedEntityId ? pinnedIds.has(selectedEntityId) : false}
            isBookmarked={selectedEntityId ? bookmarkedIds.has(selectedEntityId) : false}
            onSelectEntity={handleSelectEntity}
            onSelectEdge={handleSelectEdge}
            onOpenPaper={handleOpenCasePaper}
            onOpenEntityPaper={handleOpenEntityPaper}
            onToggleEgoFocus={() => {
              if (!selectedEntityId) return;
              playStampThud();
              if (focusMode === 'ego' && focusAnchorId === selectedEntityId) {
                setFocusMode('none');
                setFocusAnchorId(null);
              } else {
                setFocusMode('ego');
                setFocusAnchorId(selectedEntityId);
              }
            }}
            onTraceFlow={() => {
              if (!selectedEntityId) return;
              playStampThud();
              const nextMode =
                focusMode === 'trace' && focusAnchorId === selectedEntityId ? 'none' : 'trace';
              setFocusMode(nextMode);
              setFocusAnchorId(nextMode === 'none' ? null : selectedEntityId);
              if (nextMode === 'trace') {
                const traced = traceCapitalFlow(selectedEntityId, visibleRelationships, 2);
                canvasRef.current?.fitEntitySet([...traced.nodeIds]);
              }
            }}
            onTogglePin={handleTogglePin}
            onToggleBookmark={handleToggleBookmark}
            onClearSelection={() => {
              setSelectedEntityId(null);
              setSelectedEdgeId(null);
              setEntityPaperOpen(false);
              setFocusMode('none');
              setFocusAnchorId(null);
            }}
          />

          <BottomHud
            layoutMode={layoutMode}
            onChangeLayout={(mode) => {
              playStampThud();
              setLayoutMode(mode);
            }}
            labelMode={labelMode}
            onChangeLabelMode={setLabelMode}
            camera={camera}
            onZoomIn={() => canvasRef.current?.zoomIn()}
            onZoomOut={() => canvasRef.current?.zoomOut()}
            onReset={() => canvasRef.current?.resetView()}
            onToggleFullscreen={handleToggleFullscreen}
          />
        </>
      )}

      {/* Full secondary views */}
      {view === 'index' && (
        <IndexView
          entities={ENTITIES}
          relationships={RELATIONSHIPS}
          metrics={fullMetrics}
          onJumpToEntity={handleJumpToEntityFromView}
          onJumpToEdge={handleJumpToEdgeFromView}
        />
      )}

      {view === 'sectors' && (
        <SectorsView
          entities={ENTITIES}
          relationships={RELATIONSHIPS}
          onJumpToEntity={handleJumpToEntityFromView}
        />
      )}

      {view === 'about' && (
        <AboutView
          entities={ENTITIES}
          bookmarkedIds={[...bookmarkedIds]}
          onJumpToEntity={handleJumpToEntityFromView}
          onRemoveBookmark={handleToggleBookmark}
        />
      )}

      {/* Archival cream paper case file dossier drawer */}
      {paperOpen && activeCase && (
        <CaseFilePaper
          caseFile={activeCase}
          entities={ENTITIES}
          onClose={() => {
            playPaperClose();
            setPaperOpen(false);
          }}
          onSelectEntity={handleJumpToEntityFromView}
        />
      )}

      {/* Archival cream paper company dossier drawer */}
      {entityPaperOpen && selectedEntity && (
        <EntityDossierPaper
          entity={selectedEntity}
          entities={ENTITIES}
          relationships={RELATIONSHIPS}
          onClose={() => {
            playPaperClose();
            setEntityPaperOpen(false);
          }}
          onSelectEntity={handleJumpToEntityFromView}
        />
      )}
    </div>
  );
}
