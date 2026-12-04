# C3.3 canonical Inventory and global Profile checkpoint

The authorized base is `5f71f4ee797ab38454eeaf83d1b6dee1fc2a2747` and production main is `55429e3dba657120c7662bead6d7f8c117daeae5`. Original #345 is `4f5f8ff7587aff1a68f21581ad68a4752789f54a`, accepted research is `b05e5af6d4baecc423c787de4c6144019c7e69f7`, and C34 is `ce2e0cee3b33fa2c665db96b24189debe0d1947b`. The 94-entry [contribution ledger](C33_CANONICAL_CONTRIBUTIONS_2026-12-03.tsv) retains both immutable custody references for every entry. PDF-only draft #394 is independent and unchanged.

## Application composition

- `pages/inventory.js` keeps the full existing Inventory page, equipment, lists and routing. The existing loopback-only flag selects actor and owner-bound read initialization, exact T31 manager roles, Stage 1–3 safe identity, and the original event. The staged mode keys mounts on actor and owner query and rechecks authority on focus. The default route keeps the original behavior.
- Player inventory keeps its account UUID and legacy ownership filter. A single signed linked character can open Profile from that view. Character-owned gear is read through the explicit `ownerType=character` route, filtered by the original Stage 4 actor/row policy. Existing legacy NPC and merchant rows retain their discriminator. Merchant inventory access and merchant Profile access are separate.
- `pages/_app.js` mounts one original-derived dialog under the disposable flag. Only the approved Inventory route consumes the original event. `GlobalNpcProfileOverlay` retains Escape, Tab containment, backdrop close, body scroll cleanup, the exact opening control and route cleanup. It supplies the existing actor/character-bound shared Profile host. The global stylesheet takes the original shell geometry without activating original changes to map/Town presentation. Actor and selected-character changes clear protected content.
- The shared Profile opens the existing `MerchantPanel` only through the explicit Browse action. Global Inventory opens its read-only mode and the same return control. The original purchase and settlement functions and default callers are preserved. The staged Inventory keeps direct RLS-authorized reads and equipment display. Legacy equip/delete/bulk/transfer/consent/wallet writes stay inactive within this composition until Stage 4 and #379 compatibility is ready.
- Fresh print compares the actual shared model projection for every exported GM dossier field, alongside the canonical Sheet, safe Profile and editor narrative. The independent model test changes each dossier field with the editor narrative held constant. The earlier signed changed-secret rejection remains required. Freshness for related inventory, actions and notes feeding the full manager remains a separate combined release check. Manager Edit/Done keeps its original separate transactions. An earlier accepted write can commit even if a subsequent write is denied or the UI selection changes.

## Signed validation scope

The exact 26 role markers, 14 prior mounted witnesses and five new Inventory cases are required in the same signed workflow. Only fixture inventory reads are installed. The Stage 4 SELECT expression and accepted 10C NPC condition guard fictional stock, wallet and gear data. The control fixture supplies an independent grant flag without mounting protected tactical code. The five new cases cover keyboard focus, authority, split ownership, delayed reads and route cleanup, and the merchant round trip with state fingerprints.

## Remaining sequence

1. Pair full Forge creator-private Story with the original immutable creation and replay contract and the merged Forge sources.
2. Reconcile Stage 4 inventory writers, #379 consent, equipment/assignment and merchant settlement against the checked-in Inventory caller. Review direct DML and legacy ownership fallbacks before enabling writers.
3. Inspect compatibility of `components/MapPageClient.js`, `components/LocationSideBar.js`, `pages/town/[id].js` and `components/town/TownCrafterInteractionPanel.js` with the canonical launch/return and safe role/read boundaries. Their migration requires separate owner approval.
4. Preflight one Stage 1–4 ACL, serializer, writer and compatible UI activation with the original signed/replay matrix. Verify independent DB and Storage restoration before release authorization. Reverting the gated client is sufficient for this checkpoint; a committed SQL cutover needs a reviewed forward repair or restore.

The PDF draft remains independently reviewable. These application changes stay coupled to the staged reader and writer release.

**Next task** is full Forge creator-private Story integration with exact immutable intent and preserved signed replay assertions.
