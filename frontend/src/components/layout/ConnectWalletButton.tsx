import { LogOut, Wallet } from "lucide-react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { useWallet } from "@/components/providers/WalletProvider";
import { Button } from "@/components/ui/button";
import { shortAddress } from "@/lib/format";

export function ConnectWalletButton({ size = "default" }: { size?: "default" | "xl" }) {
  const { account, connecting, connect, disconnect } = useWallet();
  const { t } = useI18n();

  if (!account) {
    return (
      <Button size={size} onClick={() => void connect()} disabled={connecting}>
        <Wallet />
        {t.nav.connect}
      </Button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 rounded-lg border bg-card py-1 pr-1 pl-3 shadow-card">
      <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
      <span className="font-mono text-xs">{shortAddress(account.address)}</span>
      {account.kind === "demo" && (
        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold tracking-wide text-accent-foreground uppercase">
          {t.common.demo}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        aria-label={t.nav.disconnect}
        title={t.nav.disconnect}
        onClick={() => void disconnect()}
      >
        <LogOut />
      </Button>
    </div>
  );
}
