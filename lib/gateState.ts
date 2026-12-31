import { isBuilt } from "./buildFlag";
import { getSnapshot } from "./buildSession";

/** The gate is up while the build has not run, and while a build started here is still around (until it is dismissed). */
export const gateIsUp = () => !isBuilt() || getSnapshot().phase !== "idle";
