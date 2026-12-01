"use client";

import { createContext, useContext, type ReactNode } from "react";

export const WorkflowFooterContext = createContext<{
  status: ReactNode;
  actions: ReactNode;
} | null>(null);

export const useWorkflowFooter = () => useContext(WorkflowFooterContext);
