import * as Cesium from 'cesium';
import { isValidCoordinate } from './cesiumMathUtils';

export interface WebGLSupportResult {
  supported: boolean;
  reason?: string;
}

/**
 * Configures Cesium Ion token from environment or clears it to prevent unintended auth errors.
 */
export function configureCesiumIonToken(): void {
  if (import.meta.env.VITE_CESIUM_ION_TOKEN) {
    Cesium.Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_ION_TOKEN;
  } else {
    Cesium.Ion.defaultAccessToken = '';
  }
}

/**
 * Checks whether WebGL or WebGL2 hardware acceleration is available in the current browser context.
 */
export function checkWebGLSupport(): WebGLSupportResult {
  try {
    const canvasTest = document.createElement('canvas');
    const gl = canvasTest.getContext('webgl2') || canvasTest.getContext('webgl');
    if (!gl) {
      return {
        supported: false,
        reason: 'WebGL is not supported or hardware acceleration is disabled.',
      };
    }
    return { supported: true };
  } catch (err) {
    return {
      supported: false,
      reason: err instanceof Error ? err.message : 'Unable to probe WebGL context.',
    };
  }
}

/**
 * Type guard verifying a Cesium.Viewer instance exists and has not been destroyed.
 */
export function isViewerAlive(viewer: Cesium.Viewer | null | undefined): viewer is Cesium.Viewer {
  if (!viewer) return false;
  if (typeof viewer.isDestroyed === 'function') {
    return !viewer.isDestroyed();
  }
  return true;
}

/**
 * Validates finite numeric geographic coordinates within WGS84 bounds.
 */
export function isFiniteLatLon(latitude: unknown, longitude: unknown): boolean {
  return isValidCoordinate(latitude, longitude);
}
