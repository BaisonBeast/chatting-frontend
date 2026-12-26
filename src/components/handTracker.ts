import {HandLandmarker} from "@mediapipe/tasks-vision"
import wasmLoaderPath from "@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url"
import wasmBinaryPath from "@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url"

export function createTracker(){
    return HandLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
        baseOptions:{modelAssetPath:"/hand_landmarker.task"},
        runningMode:"VIDEO",numHands:1,
        minHandDetectionConfidence:0.5,minHandPresenceConfidence:0.45
    })
}
