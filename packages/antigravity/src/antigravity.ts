/**
 * @deprecated Use `@omp-provider-capabilities/google-adk`.
 * Antigravity CLI is OMPv1-native; this shim only re-exports the ADK adapter.
 */

export {
	GoogleAdkAdapter as AntigravityAdapter,
	createGoogleAdkAdapter as createAntigravityAdapter,
} from "@omp-provider-capabilities/google-adk";
