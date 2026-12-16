// A pose runs from open through three intermediate arcs to contact.
// The mixer samples these channels for clips. Re-sample after live gaze
// and greeting overrides, including mid-blink interruptions.
export const lidKeys = ['LidQuarter', 'LidHalf', 'LidThreeQuarter', 'LidClosed'];

export function lidWeight(index, blink, down, smile) {
  const rest = Math.max(0, Math.min(0.36, 0.263 * down + 0.057 * smile));
  const t = rest + (1 - rest) * Math.max(0, Math.min(1, blink));
  return Math.max(0, 1 - Math.abs(4 * t - index - 1));
}

export function trackLids(scene, eye) {
  const lids = ['Head_lids', 'Head_liner'].map((name) => scene.getObjectByName(name));
  if (!lids.every((mesh) => mesh?.morphTargetDictionary?.LidClosed !== undefined)) return null;
  const w = eye.morphTargetInfluences,
    k = eye.morphTargetDictionary;
  return () => {
    for (const mesh of lids)
      for (const [i, name] of lidKeys.entries())
        mesh.morphTargetInfluences[mesh.morphTargetDictionary[name]] = lidWeight(
          i,
          w[k.Blink],
          w[k.LookDown],
          w[k.Smile],
        );
  };
}
