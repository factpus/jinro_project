'use client';

import { SocketProvider } from "@/context/SocketContext";
import dynamic from "next/dynamic";
import React from "react";

const ToasterProvider = dynamic(
  () => import("@/components/ToasterProvider").then((mod) => mod.ToasterProvider),
  {
    ssr: false,
  }
);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SocketProvider>
      {children}
      <ToasterProvider />
    </SocketProvider>
  );
}
