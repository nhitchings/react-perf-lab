// src/app/routes.tsx

import type { ReactNode } from "react";

import { ParentChildMemoScenario } from "../scenarios/memo/ParentChildMemoScenario";
import { RowCallbackScenario } from "../scenarios/callbacks/RowCallbackScenario";
import { DerivedListScenario } from "../scenarios/memo/DerivedListScenario";
import { ContextBlastRadiusScenario } from "../scenarios/context/ContextBlastRadiusScenario";

type LabRoute = {
  path: string;
  title: string;
  element: ReactNode;
};

export const routes: LabRoute[] = [
  {
    path: "/",
    title: "Parent / Child Memo",
    element: <ParentChildMemoScenario />,
  },
  {
    path: "/callbacks",
    title: "Row Callbacks",
    element: <RowCallbackScenario />,
  },
  {
    path: "/derived",
    title: "Derived List",
    element: <DerivedListScenario />,
  },
  {
    path: "/context",
    title: "Context Blast Radius",
    element: <ContextBlastRadiusScenario />,
  },
];