// The precise kernel is not part of this edition. These are the two names tools/lib.mjs and the tests ask for; both say so.
import { RecipeError } from '../editor/src/recipe.js'

const none = () => new RecipeError('the precise kernel is not included in this edition (steps fillet, chamfer, shell and STEP export need it)', { code: 'noprecise_engine', path: 'engine' })

export async function loadOcct() {
  throw none()
}

export async function buildPrecise() {
  throw none()
}
