import { Suspense } from "react";
import { getMenu, store } from "@/lib/data";
import { orderingPaused } from "@/lib/ordering";
import { SiteFooter } from "@/components/site-footer";
import { CartProvider } from "./cart-provider";
import { OrderShortcutProvider } from "./order-shortcut-provider";

export const dynamic = "force-dynamic";

async function CustomerData({ children }: { children: React.ReactNode }) {
  const [menu, settings, businessHours] = await Promise.all([
    getMenu(),
    store.getSettings().catch((error: unknown) => {
      console.error("Could not load pickup settings", error);
      return null;
    }),
    store.getBusinessHours().catch((error: unknown) => {
      console.error("Could not load business hours", error);
      return null;
    }),
  ]);
  return <OrderShortcutProvider><CartProvider menu={menu} settings={settings} businessHours={businessHours} orderingPaused={orderingPaused()}>{children}<SiteFooter businessHours={businessHours} /></CartProvider></OrderShortcutProvider>;
}

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p role="status" className="flex min-h-[60vh] items-center justify-center p-8 text-center text-lg font-bold text-brand-blue">Loading the menu and pickup information…</p>}>
    <CustomerData>{children}</CustomerData>
  </Suspense>;
}
