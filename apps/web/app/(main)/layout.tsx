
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
import { Fragment, Suspense } from "react";

export const metadata: Metadata = {
  title: "Home",
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    // Its own layer (isolate), so a page can put colour behind itself and the header with -z-10, as Discover
    // does, without the root layout's background covering it.
    <div className="relative isolate h-full">
        <LazyModals/>
        <TierPreviewBadge/>
        <RoleWelcome/>
        {/* Reads the search params, so it sits in its own Suspense boundary rather than making every page dynamic. */}
        <Suspense fallback={null}><RouteTrail/></Suspense>
        <SiteFrame>
      <Header />
      {/* The keyed Fragment stops React redrawing the whole page on a slow connection (error #418). The page slot waits
          for error.tsx's code, and if that lands just as React reaches the element around the slot, React 19.2 visits that
          element twice and loses its place. A Fragment is safe to visit twice, and Next drops one that has no key. Any
          layout with an error.tsx beside it that puts the slot straight inside an HTML element needs this, until we're
          on Next 16.2 or later, which has React's own fix. (auth)'s layout returns the slot as it is, so it doesn't. */}
      <main className="flex-grow pb-[calc(4rem+var(--screen-bottom))]"><Fragment key="page">{children}</Fragment></main>
      <PhoneFooterGate>
        <hr/>
        <Footer/>
      </PhoneFooterGate>
        </SiteFrame>
        <TabBar/>
    </div>
  )
}