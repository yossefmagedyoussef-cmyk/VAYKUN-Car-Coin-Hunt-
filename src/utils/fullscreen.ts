interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function isFullscreenActive(): boolean {
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function lockLandscapeOrientation(): Promise<void> {
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
    }
  } catch {
    // Orientation lock is only allowed on supported mobile browsers/fullscreen
  }
}

export async function enterImmersiveFullscreen(): Promise<void> {
  const el = document.documentElement as FullscreenElement;
  try {
    if (!isFullscreenActive()) {
      if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        await el.webkitRequestFullscreen();
      }
    }
  } catch {
    // Some embedded iframes or iOS Safari restrict programmatic fullscreen
  }
  await lockLandscapeOrientation();
}

export async function exitImmersiveFullscreen(): Promise<void> {
  const doc = document as FullscreenDocument;
  try {
    if (isFullscreenActive()) {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      }
    }
  } catch {
    // ignore
  }
}

export async function toggleImmersiveFullscreen(): Promise<void> {
  if (isFullscreenActive()) {
    await exitImmersiveFullscreen();
  } else {
    await enterImmersiveFullscreen();
  }
}
