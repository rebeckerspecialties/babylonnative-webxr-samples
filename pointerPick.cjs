// Backport Babylon.js #19275 until the pinned ESM distribution includes it.
const old = `            if (this._utilityLayerScene) {
                utilityScenePick = this._utilityLayerScene.pickWithRay(controllerData.tmpRay, this._utilityLayerScene.pointerMovePredicate || this.raySelectionPredicate);
            }`;
const updated = `            let utilityScene = this._options.customUtilityLayerScene;
            if (!utilityScene) {
                const defaultLayer = UtilityLayerRenderer._DefaultUtilityLayer;
                if (defaultLayer && defaultLayer.originalScene === this._scene) {
                    utilityScene = defaultLayer.utilityLayerScene;
                }
            }
            if (utilityScene) {
                utilityScenePick = utilityScene.pickWithRay(controllerData.tmpRay, utilityScene.pointerMovePredicate || this.raySelectionPredicate);
            }`;
module.exports = function backportPointerPick(source) {
    const lf = source.replaceAll("\r\n", "\n");
    if (lf.split(old).length !== 2) throw Error("Recheck the pinned XR pointer picker against Babylon.js #19275");
    return lf.replace(old, updated);
};
