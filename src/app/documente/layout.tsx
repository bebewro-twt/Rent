import { ProviderDate } from "@/lib/store";

export default function LayoutDocumente({ children }: { children: React.ReactNode }) {
  return <ProviderDate>{children}</ProviderDate>;
}
