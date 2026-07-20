import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { FoodPage } from "./pages/FoodPage";
import { CrmPage } from "./pages/CrmPage";
import { WorkPage } from "./pages/WorkPage";
import { MoneyPage } from "./pages/MoneyPage";
import { RoutinePage } from "./pages/RoutinePage";
import { SettingsPage } from "./pages/SettingsPage";
import "./index.css";

window.Telegram?.WebApp?.ready();
window.Telegram?.WebApp?.expand();
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: 1 }, mutations: { retry: 0 } } });

createRoot(document.getElementById("root")!).render(<StrictMode><QueryClientProvider client={queryClient}><BrowserRouter><Routes><Route element={<Layout />}><Route index element={<DashboardPage />} /><Route path="food" element={<FoodPage />} /><Route path="crm" element={<CrmPage />} /><Route path="work" element={<WorkPage />} /><Route path="money" element={<MoneyPage />} /><Route path="routine" element={<RoutinePage />} /><Route path="settings" element={<SettingsPage />} /></Route></Routes></BrowserRouter></QueryClientProvider></StrictMode>);
