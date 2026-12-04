# C3.3 canonical Inventory and global Profile checkpoint

The authorized base is `5f71f4ee797ab38454eeaf83d1b6dee1fc2a2747` and production main is `55429e3dba657120c7662bead6d7f8c117daeae5`. Original #345 is `4f5f8ff7587aff1a68f21581ad68a4752789f54a`, accepted research is `b05e5af6d4baecc423c787de4c6144019c7e69f7`, and C34 is `ce2e0cee3b33fa2c665db96b24189debe0d1947b`. The 94-entry [contribution ledger](C33_CANONICAL_CONTRIBUTIONS_2026-12-03.tsv) retains both immutable custody references for every entry. PDF-only draft #394 is independent and unchanged.

## Application composition

- `pages/inventory.js` keeps the full existing Inventory page, equipment, lists and routing. The existing loopback-only flag selects actor and owner-bound read initialization, exact T31 manager roles, Stage 1–3 safe identity, and the original event. The staged mode keys mounts on actor and owner query and rechecks authority on focus. The default route keeps the original behavior.
- Player inventory keeps its account UUID and legacy ownership filter. A single signed linked character can open Profile from that view. Character-owned gear is read through the explicit `ownerType=character` route, filtered by the original Stage 4 actor/row policy. Existing legacy NPC and merchant rows retain their discriminator. Merchant inventory access and merchant Profile access are separate.
- `pages/_app.js` mounts one original-derived dialog under the disposable flag. Only the approved Inventory route consumes the original event. `GlobalNpcProfileOverlay` retains Escape, Tab containment, backdrop close, body scroll cleanup, the exact opening control and route cleanup. It supplies the existing actor/character-bound shared Profile host. The global stylesheet takes the original shell geometry without activating original changes to map/Town presentation. Actor and selected-character changes clear protected content.
- The shared Profile opens the existing `MerchantPanel` only through the explicit Browse action. Global Inventory opens its read-only mode and the same return control. The original purchase and settlement functions and default callers are preserved. The staged Inventory keeps direct RLS-authorized reads and equipment display. Legacy equip/delete/bulk/transfer/consent/wallet writes stay inactive within this composition until Stage 4 and #379 compatibility is ready. The wallet reader also stays inactive here because the original wallet_get initializes a missing row. The behavior of ordinary wallet callers is preserved.
- Fresh print compares the actual shared model projection for every exported GM dossier field, alongside the canonical Sheet, safe Profile and editor narrative. The independent model test changes each dossier field with the editor narrative held constant. The earlier signed changed-secret rejection remains required. Freshness for related inventory, actions and notes feeding the full manager remains a separate combined release check. Manager Edit/Done keeps its original separate transactions. An earlier accepted write can commit even if a subsequent write is denied or the UI selection changes.

## Signed validation scope

The exact 26 role markers, 14 prior mounted witnesses and five new Inventory cases are required in the same signed workflow. Only fixture inventory reads are installed. The Stage 4 SELECT expression and accepted 10C NPC condition guard fictional stock, wallet and gear data. The control fixture supplies an independent grant flag without mounting protected tactical code. The five new cases cover keyboard focus, authority, split ownership, delayed reads and route cleanup, and the merchant round trip with state fingerprints.

## Verified checkpoint

[Exact run 47362124327](https://github.com/bob8675309/DNDNEXT/actions/runs/47362124327) passed at `2d51e1ca17f2038222897d56216e9d8912e3e81c`. The signed runner confirmed all 26 original privacy markers, fourteen retained mounted cases, and five new Inventory witnesses. The full route exercised account, character, legacy NPC and merchant reads. The loopback scope verified role isolation, the exact originating DOM button after Escape, same-document navigation, delayed reads and a merchant Profile-to-Shop-to-Profile round trip. It checked the absence of wallet RPCs and compared all gear, wallet and stock rows. Browser isolation and disposal of the generated route, containers and volumes passed. The original PDF job passed. The local default build generated all 30 pages, and the focused print projection check passed. All 188 immutable ledger references verified against their recorded blobs.

### Print input review

| Inputs | Current freshness scope |
|---|---|
| Profile identity, role, affiliation, status, description and portrait reference | Compared through the safe Profile projection. External portrait bytes and linked location display text still need release review. |
| Background narrative, motivation, quirk, mannerism, voice and GM secret | All six fields are compared through the same GM projection the shared host prints. The focused test changes each dossier field independently with editor narrative held fixed. The prior signed changed-secret browser rejection remains required. |
| Stats, proficiencies, HP, actions derived from canonical Sheet, ability and spell model fields | Canonical Sheet JSON is compared as a unit. |
| Full manager location labels, notes, inventory/equipment overlays and separately loaded feature and spell rows | These are separate live inputs to the existing manager renderer. They are outside the shared-host freshness comparison and require coordinated release validation. Creator-private Story is outside the printable model. |

## Remaining sequence

1. Pair full Forge creator-private Story with the original immutable creation and replay contract and the merged Forge sources.
2. Reconcile Stage 4 inventory writers, #379 consent, equipment/assignment and merchant settlement against the checked-in Inventory caller. Review direct DML and legacy ownership fallbacks before enabling writers.
3. Inspect compatibility of `components/MapPageClient.js`, `components/LocationSideBar.js`, `pages/town/[id].js` and `components/town/TownCrafterInteractionPanel.js` with the canonical launch/return and safe role/read boundaries. Their migration requires separate owner approval.
4. Preflight one Stage 1–4 ACL, serializer, writer and compatible UI activation with the original signed/replay matrix. Verify independent DB and Storage restoration before release authorization. Reverting the gated client is sufficient for this checkpoint; a committed SQL cutover needs a reviewed forward repair or restore.

The PDF draft remains independently reviewable. These application changes stay coupled to the staged reader and writer release.

**Next task** is full Forge creator-private Story integration with exact immutable intent and preserved signed replay assertions.
