// src/app/routes.tsx

import type { ReactNode } from "react";

import { RowCallbackScenario } from "../scenarios/callbacks/RowCallbackScenario";
import { ContextBlastRadiusScenario } from "../scenarios/context/ContextBlastRadiusScenario";
import { DerivedListScenario } from "../scenarios/memo/DerivedListScenario";
import { ParentChildMemoScenario } from "../scenarios/memo/ParentChildMemoScenario";
import { ZustandVsContextScenario } from "../scenarios/stores/ZustandVsContextScenario";

export type LabRoute = {
  id: string;
  path: string;
  title: string;
  description?: string;
  element: ReactNode;
};

export const routes: LabRoute[] = [
  {
    id: "parent-child-memo",
    path: "/",
    title: "Parent / Child Memo",
    description:
      "Compare plain child, memoized child, and stable vs unstable callbacks.",
    element: <ParentChildMemoScenario />,
  },
  {
    id: "row-callbacks",
    path: "/callbacks",
    title: "Row Callbacks",
    description: "See how inline row callbacks affect memoized list items.",
    element: <RowCallbackScenario />,
  },
  {
    id: "derived-list",
    path: "/derived",
    title: "Derived List",
    description: "Compare expensive derived data with and without useMemo.",
    element: <DerivedListScenario />,
  },
  {
    id: "context-blast-radius",
    path: "/context",
    title: "Context Blast Radius",
    description:
      "See how one big context rerenders more consumers than split contexts.",
    element: <ContextBlastRadiusScenario />,
  },
  {
    id: "zustand-vs-context",
    path: "/zustand-vs-context",
    title: "Zustand vs Context",
    description:
      "Compare selector-based store subscriptions against a combined context provider.",
    element: <ZustandVsContextScenario />,
  },
];