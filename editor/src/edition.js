// Which edition of the plugin this is. This is the small edition: only the fast mesh kernel (manifold-3d). The steps that need the precise kernel
// (fillet, chamfer, shell) and STEP export stay visible in the interface, marked as needing it; a recipe that uses them opens with an explanation
// instead of an error. Tests may switch the flag in a process (it is a plain property).
export const edition = { precise: false }
