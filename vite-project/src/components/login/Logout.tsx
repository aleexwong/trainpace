// src/pages/Logout.tsx
import { useEffect } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useNavigate } from "react-router-dom";

export default function Logout() {
  const navigate = useNavigate();

  useEffect(() => {
    signOut(auth).then(() => {
      navigate("/login");
    });
  }, [navigate]);

  return (
    <div data-testid="logout-page" className="flex flex-col items-center justify-center min-h-[70vh] py-10 text-center">
      <h1 className="text-xl">Signing you out...</h1>
    </div>
  );
}
