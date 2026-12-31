"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False in server HTML, true once React is running. */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
