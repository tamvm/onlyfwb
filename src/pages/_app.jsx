import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "@/pages/Layout";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App({ Component, pageProps, layout, currentPageName }) {
  return (
    <QueryClientProvider client={queryClient}>
      {layout ? (
        <Layout currentPageName={currentPageName}>
          <Component {...pageProps} />
        </Layout>
      ) : (
        <Component {...pageProps} />
      )}
    </QueryClientProvider>
  );
}