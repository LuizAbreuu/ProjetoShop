import { Outlet } from "react-router-dom";
import { Header } from "../header/Header";
import { Footer } from "../footer/Footer";
import { ServerNotice } from "../feedback/ServerNotice";

export function Layout() {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <ServerNotice />
            <main className="flex-1">
                <Outlet />
            </main>
            <Footer />
        </div>
    )
}