import { Shell } from "@/components/Shell";
import { ProviderDate } from "@/lib/store";

export default function LayoutAplicatie({ children }: { children: React.ReactNode }) {
  return (
    <ProviderDate>
      <Shell>{children}</Shell>
    </ProviderDate>
  );
}
