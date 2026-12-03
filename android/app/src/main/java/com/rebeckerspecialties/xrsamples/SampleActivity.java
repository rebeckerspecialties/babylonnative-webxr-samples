package com.rebeckerspecialties.xrsamples;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import com.babylonjs.embedding.BabylonNative;
import com.library.babylonnative.BabylonView;
import com.library.babylonnative.OpenXrFrameView;

public final class SampleActivity extends Activity {
    private long runtime;
    private BabylonView view;
    private OpenXrFrameView frameThreadView;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        BabylonNative.setContext(getApplication());
        BabylonNative.setCurrentActivity(this);
        runtime = BabylonNative.runtimeCreate(new BabylonNative.RuntimeOptions());
        BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/babylon_lite_bootstrap.js");
        if (getIntent().getBooleanExtra("alignOrigin", false)) {
            BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/offset.js");
        }
        boolean menu = getIntent().getBooleanExtra("launcher", true);
        boolean presentToWindow = getIntent().getBooleanExtra("presentToWindow", false);
        if (menu) BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/menu-entry.js");
        if (menu && getIntent().getBooleanExtra("singleDrawGrip", true))
            BabylonNative.runtimeEval(runtime, "globalThis.webxrSingleDrawGrip=true", "app:///Scripts/grip-options.js");
        if (menu && !presentToWindow && getIntent().getBooleanExtra("noMirrorParentClear", true))
            BabylonNative.runtimeEval(runtime, "globalThis.webxrNoMirrorParentClear=true", "app:///Scripts/no-mirror-control.js");
        if (menu && getIntent().getBooleanExtra("firstMenuPacing", false))
            BabylonNative.runtimeEval(runtime, "globalThis.webxrCheckFirstMenu=true", "app:///Scripts/first-menu-pacing.js");
        if (menu && getIntent().getBooleanExtra("measureFoveation", false))
            BabylonNative.runtimeEval(runtime, "globalThis.webxrMeasureFoveation=true", "app:///Scripts/measure-foveation.js");
        if (menu && getIntent().getBooleanExtra("hoverSweep", false))
            BabylonNative.runtimeEval(runtime, "globalThis.webxrHoverSweep=true", "app:///Scripts/hover-sweep.js");
        if (menu && getIntent().getBooleanExtra("selectionBenchmark", false)) {
            if (getIntent().getBooleanExtra("validateDensity", false))
                BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/xr_projection_density_validation.js");
            BabylonNative.runtimeEval(runtime, "globalThis.webxrBenchmarkSpaceWarp=" + getIntent().getBooleanExtra("spaceWarp", false)
                    + ";globalThis.webxrBenchmarkTracked=" + getIntent().getBooleanExtra("trackedSelection", false),
                    "app:///Scripts/benchmark-options.js");
        }
        int[] cases = getIntent().getIntArrayExtra("layerChecks");
        if (cases != null && menu) {
            for (int index : cases)
                if ((index < 3 || index >= 55) && (index < 100 || index > 120)) throw new IllegalArgumentException("Invalid compositor check: " + index);
            BabylonNative.runtimeEval(runtime, "globalThis.webxrLayerChecks=" + java.util.Arrays.toString(cases),
                    "app:///Scripts/layer-check-options.js");
        }
        if (menu && getIntent().getBooleanExtra("checkHandoff", false)) {
            BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/menu-check.js");
        }
        if (menu && getIntent().getBooleanExtra("projectionRoundTrip", false)) {
            BabylonNative.runtimeEval(runtime, "globalThis.webxrProjectionRoundTrip=true;globalThis.webxrSamplePage=26",
                    "app:///Scripts/projection-roundtrip.js");
        }
        int inspect = getIntent().getIntExtra("inspectImage", -1);
        if (menu && (inspect >= 3 && inspect <= 6 || inspect >= 10 && inspect <= 13)) {
            final int filmFPS = getIntent().getIntExtra("inspectFilmFPS", 30);
            if (filmFPS != 24 && filmFPS != 30) throw new IllegalArgumentException("Expected 24 or 30 fps film");
            final boolean vp9 = getIntent().getBooleanExtra("inspectVp9Surface", false);
            final int profile = getIntent().getIntExtra("vp9Profile", 0);
            if (vp9 && !(profile == 0 || (profile == 2 && filmFPS == 24))) throw new IllegalArgumentException("Unknown VP9 fixture");
            if (vp9 && inspect != 11) throw new IllegalArgumentException("VP9 Surface inspection requires a media layer");
            if (vp9) {
                for (android.media.MediaCodecInfo info : new android.media.MediaCodecList(android.media.MediaCodecList.REGULAR_CODECS).getCodecInfos()) {
                    if (info.isEncoder() || !java.util.Arrays.asList(info.getSupportedTypes()).contains("video/x-vnd.on2.vp9")) continue;
                    StringBuilder profiles = new StringBuilder();
                    for (android.media.MediaCodecInfo.CodecProfileLevel p : info.getCapabilitiesForType("video/x-vnd.on2.vp9").profileLevels)
                        profiles.append(Integer.toHexString(p.profile)).append(' ');
                    android.util.Log.i("XrVideoCaps", info.getName() + " VP9 profiles (hex): " + profiles);
                }
            }
            BabylonNative.runtimeEval(runtime, "globalThis.webxrInspectImage=true;globalThis.webxrReferenceGrip=" +
                    getIntent().getBooleanExtra("referenceGrip", false) + ";globalThis.webxrInspectGrip=" +
                    getIntent().getBooleanExtra("inspectGrip", true) + ";globalThis.webxrDisableRecorder=" +
                    getIntent().getBooleanExtra("disableRecorder", false) + ";globalThis.webxrInspectFilmFPS=" +
                    filmFPS + ";globalThis.webxrDiagnosePacing=" + getIntent().getBooleanExtra("diagnosePacing", false) +
                    ";globalThis.webxrInspectVp9Profile=" + (vp9 ? profile : -1) + ";globalThis.webxrSamplePage=" + inspect,
                    "app:///Scripts/inspect-image.js");
        }
        BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/main.js");
        if (menu) BabylonNative.runtimeLoadScript(runtime, "app:///Scripts/launcher.js");
        // Every sample presents through its OpenXR session. A window swapchain
        // is useful only as an explicit comparison, not during startup.
        BabylonView.Presentation presentation = presentToWindow
                ? BabylonView.Presentation.WINDOW : BabylonView.Presentation.OFFSCREEN;
        if (getIntent().getBooleanExtra("xrFrameThread", false)) {
            frameThreadView = new OpenXrFrameView(this, runtime, presentation);
            setContentView(frameThreadView);
        } else {
            view = new BabylonView(getApplication(), runtime, presentation);
            setContentView(view);
        }
    }
    @Override protected void onPause() {
        if (frameThreadView != null) {
            frameThreadView.pauseRuntime();
        } else {
            view.setVisibility(View.GONE);
            BabylonNative.pause();
        }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (frameThreadView != null) {
            frameThreadView.resumeRuntime();
        } else {
            BabylonNative.resume();
            view.setVisibility(View.VISIBLE);
        }
    }
    @Override protected void onDestroy() {
        if (runtime != 0) {
            if (frameThreadView != null) frameThreadView.destroyRuntime();
            else BabylonNative.runtimeDestroy(runtime);
        }
        runtime = 0;
        super.onDestroy();
    }
}
