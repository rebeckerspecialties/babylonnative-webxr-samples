export function packagedGripAsset(input, { native = false, batched = false } = {}) {
    const hand = input.handedness;
    if (hand !== "left" && hand !== "right") return null;
    const profile = native && input.profiles?.find(id => id === "pico-4u" || id === "pico-4");
    if (profile) return { path: `xr-input-profiles/profiles/${profile}/${hand}.glb` };
    const model = hand === "left" ? "controller-left" : "controller";
    return {
        path: `controller/${model}${batched ? "-batched" : ""}.gltf`,
        meshNames: "mesh340565441",
    };
}
