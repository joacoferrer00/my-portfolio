// Numbers shared by the page, the shader and the Blender scripts (blender/dome.py, blender/light_ratio.py).
// All lengths are in dome radii unless a name says px.

/** index of the record the stone opens on */
export const OPEN_ROW = 4

export const IOR = 1.56
/** height of the straight wall, height of the cap above it */
export const Z0 = 0.09
export const HC = 0.52
export const HEIGHT = Z0 + HC
/** towards the key light: up-left on screen, towards the viewer */
export const KEY_DIR = [-0.42, 0.38, 0.82] as const
/** the baked light ratio covers [-BAKE_HALF, BAKE_HALF] radii around the dome centre */
export const BAKE_HALF = 1.8
/** camera height above the page, in viewport heights: sets how much of the dome's flank shows off-axis */
export const CAMERA_HEIGHT = 1.5

export const COLORS = {
  yellow: '#FFD60A',
  ink: '#14120B',
  paper: '#FBF7EA',
  tone: '#B48F00',
  red: '#B8281A',
} as const
