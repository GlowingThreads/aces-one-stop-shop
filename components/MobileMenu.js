"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import site from "../site.config";
import { NAV, isCurrent } from "./NavLinks";
import Icon from "./Icon";
import Spade from "./Spade";
import { tel } from "./Sections";

// Phones only (the button is hidden on wide screens, see .menu-btn in globals.css): a menu button in the header
// that slides a panel in from the left with the main pages, the account link and the store's details.
// A native <dialog> gives the focus trap, Escape to close and an inert page behind it, like the cart drawer.
// The panel closes by itself after a link is followed.
export default function MobileMenu({ account = false }) {
  const dialog = useRef(null);
  const pathname = usePathname();

  useEffect(() => { dialog.current?.close(); }, [pathname]);

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button" className="btn small ghost menu-btn" aria-label="Open menu" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Icon name="menu" />
      </button>

      <dialog
        ref={dialog} className="drawer menu-drawer" aria-label="Menu"
        onClick={(e) => e.target === dialog.current && close()} // click on the backdrop
      >
        <div className="drawer-body">
          <div className="drawer-head">
            <p className="brand"><Spade size={26} /><span className="metal">{site.name}</span></p>
            <button type="button" className="btn small ghost menu-close" onClick={close} aria-label="Close menu">
              <Icon name="close" />
            </button>
          </div>

          <nav aria-label="Main" className="menu-links">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} onClick={close} aria-current={isCurrent(pathname, href) ? "page" : undefined}>
                {label}
                <span aria-hidden="true">→</span>
              </Link>
            ))}
            {/* A normal link (full page load) so Lightspeed's account screen always starts fresh. */}
            {account && (
              <a href="/account" className="menu-account">
                <Icon name="user" /> My account
              </a>
            )}
          </nav>

          <div className="drawer-foot menu-foot">
            <p><Icon name="pin" /><span>{site.address}</span></p>
            {site.hours[0] && <p><Icon name="clock" /><span>{site.hours[0][0]}, {site.hours[0][1]}</span></p>}
            <a className="btn" href={tel}><Icon name="phone" /> Call {site.phone}</a>
          </div>
        </div>
      </dialog>
    </>
  );
}
