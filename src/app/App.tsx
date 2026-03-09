import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { useState } from "react";
import { routes } from "./routes";
import { MetricsPanel } from "../components/MetricsPanel";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";

type RouteGroup = {
  key: string;
  title: string;
  routeIds: string[];
};

const routeGroups: RouteGroup[] = [
  {
    key: "memo",
    title: "Memo",
    routeIds: ["parent-child-memo", "row-callbacks", "derived-list"],
  },
  {
    key: "context",
    title: "Context",
    routeIds: ["context-blast-radius"],
  },
  {
    key: "stores",
    title: "Stores",
    routeIds: [
      "zustand-vs-context",
      "derived-state-architecture",
      "server-state-manual-vs-cache",
    ],
  },
  {
    key: "lists",
    title: "Lists",
    routeIds: ["keys-reconciliation", "virtualized-list"],
  },
];

export default function App() {
  const [metricsDockMode, setMetricsDockMode] = useState<
    "small" | "wide" | "hidden"
  >("small");
  const [lastVisibleDockMode, setLastVisibleDockMode] = useState<"small" | "wide">(
    "small"
  );
  const groupedRoutes = routeGroups
    .map((group) => ({
      ...group,
      routes: routes.filter((route) => group.routeIds.includes(route.id)),
    }))
    .filter((group) => group.routes.length > 0);

  const groupedRouteIds = new Set(groupedRoutes.flatMap((group) => group.routeIds));
  const otherRoutes = routes.filter((route) => !groupedRouteIds.has(route.id));

  return (
    <BrowserRouter>
      <div className={cn("app-shell", `app-shell-dock-${metricsDockMode}`)}>
        <div className="app-main">
          <div className="app-header-row">
            <h2>React Performance Lab</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (metricsDockMode === "hidden") {
                  setMetricsDockMode(lastVisibleDockMode);
                } else {
                  setLastVisibleDockMode(
                    metricsDockMode === "wide" ? "wide" : "small"
                  );
                  setMetricsDockMode("hidden");
                }
              }}
            >
              {metricsDockMode === "hidden" ? "Show Metrics" : "Hide Metrics"}
            </Button>
          </div>

          <nav className="app-nav-groups">
            {groupedRoutes.map((group) => (
              <div key={group.key} className="app-nav-group app-nav-group-hover">
                <div className="app-nav-group-trigger">{group.title}</div>
                <div className="app-nav-submenu">
                  {group.routes.map((route) => (
                    <NavLink
                      key={route.path}
                      to={route.path}
                      className={({ isActive }) =>
                        cn("app-nav-link", isActive && "app-nav-link-active")
                      }
                    >
                      {route.title}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
            {otherRoutes.length > 0 && (
              <div className="app-nav-group app-nav-group-hover">
                <div className="app-nav-group-trigger">Other</div>
                <div className="app-nav-submenu">
                  {otherRoutes.map((route) => (
                    <NavLink
                      key={route.path}
                      to={route.path}
                      className={({ isActive }) =>
                        cn("app-nav-link", isActive && "app-nav-link-active")
                      }
                    >
                      {route.title}
                    </NavLink>
                  ))}
                </div>
              </div>
            )}
          </nav>

          <Routes>
            {routes.map((route) => (
              <Route key={route.path} path={route.path} element={route.element} />
            ))}
          </Routes>
        </div>

        <aside className="metrics-dock">
          <div className="metrics-dock-inner">
            <div className="metrics-dock-header">
              <h3 className="metrics-dock-title">Metrics Panel</h3>
              <div className="metrics-dock-controls">
                <Button
                  variant={metricsDockMode === "small" ? "default" : "outline"}
                  size="icon"
                  onClick={() => {
                    setLastVisibleDockMode("small");
                    setMetricsDockMode("small");
                  }}
                  aria-label="Small metrics panel"
                  title="Small"
                >
                  <span aria-hidden="true" className="dock-icon dock-icon-small" />
                </Button>
                <Button
                  variant={metricsDockMode === "wide" ? "default" : "outline"}
                  size="icon"
                  onClick={() => {
                    setLastVisibleDockMode("wide");
                    setMetricsDockMode("wide");
                  }}
                  aria-label="Wide metrics panel"
                  title="Wide"
                >
                  <span aria-hidden="true" className="dock-icon dock-icon-wide" />
                </Button>
              </div>
            </div>
            <p className="metrics-dock-subtitle">
              Live render counts, profiler timings, and measured actions.
            </p>
            <MetricsPanel />
          </div>
        </aside>
      </div>
    </BrowserRouter>
  );
}
