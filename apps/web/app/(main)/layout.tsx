
import Header from "@/app/components/Header";
import EditProfileModal from "../components/modals/EditProfileModal";
import { Metadata } from "next";
import BookUpdateModal from "../components/modals/BookUpdateModal";
import BookEntryModal from "../components/modals/BookEntryModal";
import BookEditModal from "../components/modals/BookEditModal";
import BookNotesModal from "../components/modals/BookNotesModal";
import FollowListModal from "../components/modals/FollowListModal";
import ListEditorModal from "../components/modals/ListEditorModal";
import BookDetailsModal from "../components/modals/BookDetailsModal";
import RecommendModal from "../components/modals/RecommendModal";
import MoveToFinishedModal from "../components/modals/MoveToFinishedModal";
import StartDateModal from "../components/modals/StartDateModal";
import JoinPromptModal from "../components/modals/JoinPromptModal";
import UpgradePromptModal from "../components/modals/UpgradePromptModal";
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
    // Its own layer (isolate), so a page can put colour behind itself and the header with -z-10, as Discover
    // does, without the root layout's background covering it.
    <div className="relative isolate h-full">
        <BookUpdateModal/>
        <BookEntryModal/>
        <BookEditModal/>
        <BookNotesModal/>
        <FollowListModal/>
        <EditProfileModal/>
        <ListEditorModal/>
        <BookDetailsModal/>
        <RecommendModal/>
        <MoveToFinishedModal/>
        <StartDateModal/>
        <JoinPromptModal/>
        <UpgradePromptModal/>
        <TierPreviewBadge/>
        <RoleWelcome/>
        {/* Reads the search params, so it sits in its own Suspense boundary rather than making every page dynamic. */}
        <Suspense fallback={null}><RouteTrail/></Suspense>
        <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow pb-[calc(4rem+var(--screen-bottom))]">{children}</main>
      <PhoneFooterGate>
        <hr/>
        <Footer/>
      </PhoneFooterGate>
        </div>
        <TabBar/>
    </div>
  )
}