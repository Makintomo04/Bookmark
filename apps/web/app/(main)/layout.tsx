
import Header from "@/app/components/Header";
import SiteFrame from "@/app/components/SiteFrame";
import LazyModals from "../components/modals/LazyModals";
import { Metadata } from "next";
import TierPreviewBadge from "../components/dev/TierPreviewBadge";
import Footer from "../components/footer/Footer";
import PhoneFooterGate from "../components/footer/PhoneFooterGate";
import TabBar from "../components/TabBar";
import RoleWelcome from "../components/staff/RoleWelcome";
import RouteTrail from "../components/RouteTrail";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Home",
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-full">
        <LazyModals/>
        <TierPreviewBadge/>
        <RoleWelcome/>
        {/* Reads the search params, so it sits in its own Suspense boundary rather than making every page dynamic. */}
        <Suspense fallback={null}><RouteTrail/></Suspense>
        <SiteFrame>
      <Header />
      <main className="flex-grow pb-[calc(4rem+var(--screen-bottom))]">{children}</main>
      <PhoneFooterGate>
        <hr/>
        <Footer/>
      </PhoneFooterGate>
        </SiteFrame>
        <TabBar/>
    </div>
  )
}