"use client";

import { useState } from "react";
import { Menu, X, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";

export function HamburgerMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut("/bingo");
      setIsOpen(false);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  if (!user) return null;

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50 bg-paper border-[3px] border-ink rounded-full p-3 shadow-folk-button hover:scale-110 transition-transform"
      >
        {isOpen ? (
          <X className="w-6 h-6 text-ink" strokeWidth={3} />
        ) : (
          <Menu className="w-6 h-6 text-ink" strokeWidth={3} />
        )}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-ink/70 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Side Menu */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-80 max-w-sm bg-paper border-l-[4px] border-ink z-40 transform transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-8 pt-24 space-y-6">
          {/* User Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-[#BC94AF] border-[3px] border-ink rounded-full flex items-center justify-center">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-paper" strokeWidth={3} />
                )}
              </div>
              <div className="flex-1">
                <p className="text-lg font-black text-ink uppercase truncate">
                  {user.name || "User"}
                </p>
                <p className="text-sm font-bold text-ink/60 lowercase truncate">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="h-[2px] bg-ink/20" />
          </div>

          {/* Menu Items */}
          <div className="space-y-2">
            <Button
              onClick={handleSignOut}
              className="w-full justify-start bg-[#E54B01] hover:bg-[#E54B01]/90 text-paper font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <LogOut className="w-5 h-5 mr-3" strokeWidth={3} />
              log out
            </Button>
          </div>

          {/* Footer Decoration - Whimsical Charm colors */}
          <div className="absolute bottom-8 left-8 right-8">
            <div className="flex justify-center items-center gap-3 opacity-30">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#F4B83F">
                <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
              </svg>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#E54B01" }} />
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#BC94AF">
                <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

