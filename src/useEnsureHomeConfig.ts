// useEnsureHomeConfig.ts
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const useEnsureHomeConfig = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === "/") {

    }
  }, [location.pathname]);
};
