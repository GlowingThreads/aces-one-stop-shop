import Link from "next/link";
import site from "../site.config";
import CartButton from "./CartButton";
import NavLinks from "./NavLinks";
import MobileMenu from "./MobileMenu";
import Icon from "./Icon";
import Spade from "./Spade";

// Site header. Wide screens: logo, menu links, Account and Cart. Phones: logo, Cart and a menu button
// that opens the links in a side panel (components/MobileMenu.js), so the header stays one slim row.
export default function Header() {
  return (
    <header className="header">
      <div className="wrap bar">
        <Link href="/" className="brand">
          <Spade />
          <span className="metal">{site.name}</span>
        </Link>
        <NavLinks />
        <div className="bar-tools">
          {site.storeId && (
            <>
              {/* A normal link (full page load) so Lightspeed's account screen always starts fresh. */}
              <a className="btn small ghost account-btn" href="/account" aria-label="My account">
                <Icon name="user" />
                <span>Account</span>
              </a>
              <CartButton />
            </>
          )}
          <MobileMenu account={Boolean(site.storeId)} />
        </div>
      </div>
    </header>
  );
}
