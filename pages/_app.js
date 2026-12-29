// pages/_app.js
import "../styles/globals.scss";
import "../styles/npc-forge.scss";
import "../styles/npc-forge-v2.css";
import "../styles/npc-forge-background-info.css";
import "../styles/npc-forge-background-info-grid-fix.css";
import "../styles/npc-forge-species-info.css";
import "../styles/character-forge-responsive.css";
import "../styles/character-forge-final-polish.css";
import "../styles/character-forge-smoke-fixes.css";
import "../styles/character-forge-background-polish.css";
import "../styles/character-forge-browser-review-polish.css";
import "../styles/character-forge-heritage-browser-polish.css";
import "../styles/character-forge-class-ability-final.css";
import "../styles/character-forge-ability-dice-tray.css";
import "../styles/character-forge-ability-dice-bounce.css";
import "../styles/character-forge-artificer-approved.css";
import "../styles/character-forge-class-menu-approved-art.css";
import "../styles/character-forge-class-acceptance-corrections.css";
import "../styles/character-forge-class-final-browser-fix.css";
import "../styles/character-forge-species-class-review-fix.css";
import "../styles/character-forge-cinematic-reference-pass.css";
import "../styles/character-forge-cinematic-final-corrections.css";
import "../styles/character-forge-class-hero-framing.css";
import "../styles/character-forge-class-fullbleed-final.css";
import "../styles/character-forge-class-final-corners.css";
import "../styles/card-compact.css";
import "../styles/merchant-storefront.css";
import "../styles/player-forge-equipment-market.css";
import "../styles/npc-profile-panel.css";
import "../styles/player-profile-scroll-fix.css";
import "../styles/profile-panel-drag.css";
import "../styles/player-account-panel.css";
import "../styles/npc-page-controls.css";
import "../styles/npc-shop-embedded.css";
import "../styles/npc-shop-embedded-fill.css";
import "../styles/npc-redundant-sheet-actions.css";
import "../styles/equipment-diagram.css";
import "../styles/equipment-diagram-three-column.css";
import "../styles/equipment-clean-overrides.css";
import "../styles/equipment-send-controls.css";
import "../styles/admin-build-badge.css";
import "../styles/town-profile-sidepanel-polish.css";
import "../styles/profile-craft-workspace-polish.css";
import "../styles/profile-craft-crafter-frame.css";
import "../styles/profile-portrait-bleed-overrides.css";
import "../styles/npc-crafter-panel-recipe-ui.css";
import "../styles/crafter-counter-shop.css";
import "../styles/spell-card.css";
import "../styles/spell-admin.css";
import "../styles/character-sheet-enhancements.css";
import "../styles/character-sheet-actions.css";
import "../styles/character-class-workspace.css";
import "../styles/profile-catalogue-workspace.css";
import "../styles/character-forge-subclass-tarot-layout.css";
import "../styles/global-npc-profile.css";
import GlobalNpcProfileOverlay from "../components/GlobalNpcProfileOverlay";
import { c33ProfileCandidate } from "../utils/c33ProfileCandidate";
import AppNavbar from "../components/AppNavbar";
import SiteVisitTracker from "../components/SiteVisitTracker";
import AppRouteReloadGuard from "../components/AppRouteReloadGuard";
import AdminBuildBadge from "../components/AdminBuildBadge";
import CharacterSheetSpellDetailsBridge from "../components/CharacterSheetSpellDetailsBridge";
import PlayerCharacterProfilePanel from "../components/PlayerCharacterProfilePanel";
import ProfilePanelDragController from "../components/ProfilePanelDragController";
import TacticalCharacterResourceBridge from "../components/TacticalCharacterResourceBridge";
import TacticalCoreActionGuide from "../components/TacticalCoreActionGuide";
import TacticalAttackResultPanel from "../components/TacticalAttackResultPanel";
import GlobalRuleReferenceDock from "../components/GlobalRuleReferenceDock";
import Head from "next/head";
import Script from "next/script";

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <link
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css"
          rel="stylesheet"
        />
      </Head>
      <Script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js" strategy="afterInteractive" />
      <AppRouteReloadGuard />
      <SiteVisitTracker />
      <ProfilePanelDragController />
      <AppNavbar />
      <Component {...pageProps} />
      {c33ProfileCandidate && <GlobalNpcProfileOverlay />}
      <CharacterSheetSpellDetailsBridge />
      <TacticalCharacterResourceBridge />
      <TacticalCoreActionGuide />
      <TacticalAttackResultPanel />
      <PlayerCharacterProfilePanel />
      <GlobalRuleReferenceDock />
      <AdminBuildBadge />
    </>
  );
}