import { useEffect, useRef } from "react";
import { useAuth } from "./use-auth";

/**
 * Hook to enable pull-to-refresh on Capacitor (iOS/Android)
 * Automatically disables on web platform
 *
 * @param onRefresh - Async function to call when user pulls to refresh
 */
export function usePullToRefresh(onRefresh: () => Promise<void>) {
  const { platform } = useAuth();
  const refreshCallbackRef = useRef(onRefresh);

  // Keep callback ref updated
  useEffect(() => {
    refreshCallbackRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (platform !== "capacitor") {
      return; // Only enable on Capacitor
    }

    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    let isRefreshing = false;
    let startY = 0;
    let pullDistance = 0;
    const refreshThreshold = 80;
    let refreshIndicator: HTMLDivElement | null = null;

    // Create visual refresh indicator
    const createIndicator = () => {
      const indicator = document.createElement("div");
      indicator.style.position = "fixed";
      indicator.style.top = "0";
      indicator.style.left = "0";
      indicator.style.right = "0";
      indicator.style.height = "0px";
      indicator.style.display = "flex";
      indicator.style.alignItems = "center";
      indicator.style.justifyContent = "center";
      indicator.style.backgroundColor = "#121313"; // Ink color
      indicator.style.color = "#F4F0E6"; // Paper color for text
      indicator.style.fontSize = "14px";
      indicator.style.fontWeight = "600";
      indicator.style.transition = "height 0.2s ease-out";
      indicator.style.zIndex = "9999";
      indicator.style.overflow = "hidden";
      indicator.innerHTML =
        '<span style="opacity: 0; transition: opacity 0.2s;">↓ Pull to refresh</span>';

      document.body.appendChild(indicator);
      return indicator;
    };

    refreshIndicator = createIndicator();

    const handleTouchStart = (e: TouchEvent) => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollTop === 0) {
        startY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isRefreshing) return;

      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollTop > 0) return;

      const currentY = e.touches[0].clientY;
      pullDistance = Math.max(0, currentY - startY);

      if (pullDistance > 0 && refreshIndicator) {
        const height = Math.min(pullDistance * 0.5, refreshThreshold);
        refreshIndicator.style.height = `${height}px`;

        const span = refreshIndicator.querySelector("span") as HTMLSpanElement;
        if (span) {
          span.style.opacity = pullDistance > 20 ? "1" : "0";
          if (pullDistance >= refreshThreshold) {
            span.textContent = "↑ Release to refresh";
          } else {
            span.textContent = "↓ Pull to refresh";
          }
        }
      }
    };

    const handleTouchEnd = async () => {
      if (isRefreshing || pullDistance < refreshThreshold) {
        // Reset indicator
        if (refreshIndicator) {
          refreshIndicator.style.height = "0px";
          const span = refreshIndicator.querySelector("span") as HTMLSpanElement;
          if (span) span.style.opacity = "0";
        }
        pullDistance = 0;
        startY = 0;
        return;
      }

      // Trigger refresh
      isRefreshing = true;

      if (refreshIndicator) {
        refreshIndicator.style.height = `${refreshThreshold}px`;
        const span = refreshIndicator.querySelector("span") as HTMLSpanElement;
        if (span) {
          span.textContent = "⟳ Refreshing...";
          span.style.opacity = "1";
        }
      }

      try {
        await refreshCallbackRef.current();
      } catch (error) {
        console.error("Refresh error:", error);
      } finally {
        // Reset state
        if (refreshIndicator) {
          refreshIndicator.style.height = "0px";
          const span = refreshIndicator.querySelector("span") as HTMLSpanElement;
          if (span) span.style.opacity = "0";
        }

        setTimeout(() => {
          isRefreshing = false;
          pullDistance = 0;
          startY = 0;
        }, 300);
      }
    };

    // Add event listeners
    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("touchend", handleTouchEnd);

    // Cleanup
    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);

      if (refreshIndicator) {
        refreshIndicator.remove();
      }
    };
  }, [platform]);
}
