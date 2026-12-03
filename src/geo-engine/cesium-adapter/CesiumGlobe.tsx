import React, { useRef } from 'react';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { translations } from '@/core/config/i18n';
import { useCesiumViewer } from './hooks/useCesiumViewer';
import { useCesiumLifecycle } from './hooks/useCesiumLifecycle';
import { useCameraTelemetry } from './hooks/useCameraTelemetry';
import { useCesiumInteractions } from './hooks/useCesiumInteractions';
import { useCesiumLayers } from './hooks/useCesiumLayers';

/**
 * Top-level CesiumJS globe coordinator component.
 * Delegates viewer initialization, lifecycle/navigation, telemetry,
 * user interactions, imagery layers, and entity managers to specialized modules.
 */
export const CesiumGlobe: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const language = usePreferencesStore((s) => s.language);
  const t = translations[language];

  const { viewerRef, isViewerReady, webglSupported, initError } = useCesiumViewer(containerRef);

  useCesiumLifecycle(viewerRef, isViewerReady);
  useCameraTelemetry(viewerRef, isViewerReady);
  useCesiumInteractions(viewerRef, isViewerReady);
  useCesiumLayers(viewerRef, isViewerReady);

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* 3D WebGL Host Container */}
      <div ref={containerRef} className="w-full h-full bg-[#080F1E]" />

      {/* WebGL Failure / Graceful Fallback Banner */}
      {!webglSupported && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#080F1E]/95 p-6 backdrop-blur-md">
          <div className="max-w-md p-6 rounded-xl bg-[#101B2D] border border-[#F5B942]/35 text-center shadow-[0_18px_44px_rgba(3,7,18,0.65)]">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#F5B942]/12 border border-[#F5B942]/35 flex items-center justify-center text-[#F5B942] text-2xl font-bold font-space">
              !
            </div>
            <h3 className="text-lg font-semibold font-space text-[#DCE6F2] mb-2">{t.app.errorLoading}</h3>
            <p className="text-sm text-[#CBD5E1] mb-4">{initError || t.app.fallbackEllipsoid}</p>
            <p className="text-xs text-[#94A3B8]">
              Please ensure WebGL hardware acceleration is enabled in your browser preferences.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
