"use client";

import { Toaster as HotToaster } from "react-hot-toast";

export function Toaster() {
  return (
    <HotToaster
      position="top-right"
      toastOptions={{
        duration: 3000,
        style: {
          background: "hsl(222.2 84% 4.9%)",
          color: "hsl(210 40% 98%)",
          border: "1px solid hsl(217.2 32.6% 17.5%)",
          borderRadius: "12px",
          fontSize: "14px",
          padding: "12px 16px",
        },
        success: {
          iconTheme: {
            primary: "hsl(142 76% 36%)",
            secondary: "hsl(222.2 84% 4.9%)",
          },
        },
        error: {
          iconTheme: {
            primary: "hsl(0 84% 60%)",
            secondary: "hsl(222.2 84% 4.9%)",
          },
        },
      }}
    />
  );
}
