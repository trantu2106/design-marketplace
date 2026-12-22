import { MutationCache } from "@tanstack/react-query";
import { apiError, notify } from "@/lib/market";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "./index.css";
import App from "./App";

const queryClient = new QueryClient({
  mutationCache: new MutationCache({ onError: (error) => notify(apiError(error), true) }),
  defaultOptions: { queries: { retry: 1 } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
