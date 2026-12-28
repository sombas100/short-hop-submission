import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { BrowserRouter, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage";
import SecondPage from "./pages/SecondPage";
import ShortenerPage from "./pages/ShortenerPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/first" element={<HomePage />} />
        <Route path="/second" element={<SecondPage />} />
        <Route path="/" element={<ShortenerPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
