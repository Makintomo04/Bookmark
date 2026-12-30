"use client"
import Loader from "../components/Loader";

export default function Loading(){
  return(
    // A screen tall, so the footer starts below the fold and doesn't jump when the page takes this one's place.
    <div className="min-h-dvh"><Loader/></div>
  )
}