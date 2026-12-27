import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { GraduationCap, Loader2, X } from "lucide-react";
import { Dialog, DialogPortal, DialogOverlay, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";

export default function EnergyAcademyModal({ onClose }: { onClose: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPortal>
        <DialogOverlay className="z-[100]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[101] flex h-[100dvh] w-full -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden border border-energy-portal-line bg-energy-portal-surface text-energy-portal-ink shadow-xl sm:h-[92dvh] sm:w-[94vw] sm:max-w-7xl sm:rounded-2xl"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <GraduationCap className="size-5 shrink-0 text-energy-portal-action" />
              <DialogTitle className="text-sm sm:text-lg">Prosfec Energy Academy</DialogTitle>
            </div>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Fechar Academy">
                <X className="size-5" />
              </Button>
            </DialogPrimitive.Close>
          </header>
          <div className="relative min-h-0 flex-1">
            {!loaded && !failed && (
              <div role="status" className="absolute inset-0 flex items-center justify-center gap-3 bg-energy-portal-surface">
                <Loader2 className="size-5 animate-spin text-energy-portal-action" />
                <span className="text-sm">Carregando Academy...</span>
              </div>
            )}
            {failed ? (
              <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                <p>Não foi possível carregar a Academy. Tente novamente.</p>
                <Button onClick={() => { setLoaded(false); setFailed(false); setAttempt((value) => value + 1); }}>
                  Tentar novamente
                </Button>
              </div>
            ) : (
              <iframe
                key={attempt}
                src="https://prosfec-academy.netlify.app"
                title="Conteúdo Prosfec Energy Academy"
                className="h-full w-full border-0"
                sandbox="allow-scripts allow-same-origin allow-forms"
                allow="fullscreen"
                referrerPolicy="no-referrer"
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
              />
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}