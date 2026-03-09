import React from "react";

async function setupWhyDidYouRender() {
  if (!import.meta.env.DEV) {
    return;
  }

  const packageName = "@welldone-software/why-did-you-render";

  try {
    const wdyrModule = await import(/* @vite-ignore */ packageName);
    const whyDidYouRender =
      (wdyrModule as { default?: (react: typeof React, options?: object) => void })
        .default ?? null;

    if (!whyDidYouRender) {
      return;
    }

    whyDidYouRender(React, {
      trackAllPureComponents: true,
      collapseGroups: true,
    });

    console.info("[wdyr] why-did-you-render enabled");
  } catch {
    console.info(
      "[wdyr] Install @welldone-software/why-did-you-render to enable rerender diagnostics."
    );
  }
}

void setupWhyDidYouRender();
