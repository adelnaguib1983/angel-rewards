import { QueryClient, onlineManager } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // البيانات تفضل محفوظة 30 يوم علشان تفتح بدون نت
        gcTime: 1000 * 60 * 60 * 24 * 30,
        staleTime: 1000 * 60 * 5,
        // بدون نت: ما يحاولش يجيب من السيرفر ويعرض المحفوظ بدل ما يظهر خطأ
        networkMode: "online",
        refetchOnWindowFocus: false,
        retry: false,
      },
      mutations: { networkMode: "always" },
    },
  });

  if (typeof window !== "undefined") {
    onlineManager.setOnline(navigator.onLine);
    // مسح الكاش القديم من localStorage (اتنقل لـ IndexedDB)
    try { localStorage.removeItem("REACT_QUERY_OFFLINE_CACHE"); } catch {}
  }

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};