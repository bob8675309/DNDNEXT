# C33 application review — 2026-12-29

DNDNext is a prototype. Prioritize working systems, reusable architecture and the integrity of relationships. Current characters, inventory entries, locations and individual associations have low preservation priority. Avoid compatibility code solely for sample rows. Use replaceable synthetic data in disposable environments. This does not authorize deleting hosted records, running hosted SQL, changing maps or discarding source work.

## Review order and acceptance

1. Compare overlapping files with main, preserving newer fixes. Inspect the shared Profile host and player panel before wiring the global overlay. Exercise profile open, close, actor switching, stale responses and loss of permission. Verify dormant defaults.
2. Test inventory and merchant flows with two synthetic owners, a manager and an unrelated player. Verify equip and unequip, quantity, wallet totals, retries, rejection and rollback. Changing ownership must revoke old access. Check the same item after refresh across inventory, profile and sheet.
3. Exercise NPC assignment, location membership and reassignment with replaceable records. Verify correct visibility and association cleanup. Test Forge creation and class choices, save and reopen. Keep map implementation outside scope.
4. Record exact-head builds, browser evidence and signed permission checks separately. No production activation implied.

## Frozen comparison

Main 17670d483f93f2208847e212696fec35701b4368 against candidate cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a. Among differing candidate paths under components, pages, styles and utils, 11 exist on main and 18 are additions. Blob IDs identify the source to inspect. The final column lists directly detected relative or @/ imports within these 29 paths only. This static scan excludes runtime dependencies, external packages and unchanged imports. An empty column does not prove independence. Refresh when either ref moves.

| Candidate path | Main blob | Candidate blob | Other changed paths imported |
|---|---|---|---|
| components/C33CombinedPlayerProfileCandidate.js | New | bb9a849f1d6a4bdb7b06cedd90ca6f9a3d7820c3 | components/C33NpcProfileHost.js |
| components/C33CombinedScopedNpc.jsx | New | 94b1b71413321bdf4f0d9bc7677c165158045bb0 | components/C33CombinedScopedSheet.jsx, components/MerchantPanel.js, utils/c33InventorySharedProfileCandidate.js, utils/c33ManagerWrite.js |
| components/C33CombinedScopedSheet.jsx | New | f2f45b2bbcf7efcbb46c266f86236c67528662fc | utils/c33ManagerWrite.js |
| components/C33InventoryProfileConsumer.jsx | New | 9016bdccfc68df78badf06135616641567235f88 | components/C33NpcProfileHost.js, components/character/C33SharedProfileHost.jsx, utils/c33InventorySharedProfileCandidate.js |
| components/C33MerchantStockControls.js | New | 25237d23bada1a7c0d15b757fa09b51579c2cbe3 | — |
| components/C33NpcProfileHost.js | 55ec1a1a409397b0e170e0ec18c0a01d5669353e | 0beaa1ea02768a836e6698ec259a4e33ad74493d | components/C33ReadOnlyClassView.js, components/CharacterSheetPanel.js, components/MerchantPanel.js, utils/c33ManagerWrite.js |
| components/C33ReadOnlyClassView.js | New | 75b1f04360808da6bbec4fe8cc96e582d7dcc2c6 | — |
| components/character/AdminCharacterPermissionsPanel.js | New | c49bea9def0bd8c62ebdc1afaeccb582dcdd111a | — |
| components/character/C33CombinedInteractionCandidate.jsx | New | ffaa8ca93fa0080958de938be8654d53a898c1db | components/C33CombinedScopedNpc.jsx, components/C33ReadOnlyClassView.js, components/character/C33InventoryClassMount.js, utils/c33InventorySharedProfileCandidate.js |
| components/character/C33InventoryClassMount.js | New | b7cd06a5bb245a65e108aed7cab6241f3ebb8192 | — |
| components/character/C33SharedProfileHost.jsx | New | 7873317ce18b7981a125552152f6bedc87a8c1cc | components/character/C33CombinedInteractionCandidate.jsx, utils/c33SharedProfileCandidate.js |
| components/CharacterSheetPanel.js | 338e23b5b3502416006b5f1879bc20087e22f571 | b757003cfed1c7646e3d6c1bc32211a38545fa3d | utils/c33ManagerWrite.js |
| components/GlobalNpcProfileOverlay.js | New | 66b1d755373aa9c37f61c46596d87d9fc17c90c0 | components/C33InventoryProfileConsumer.jsx, components/C33NpcProfileHost.js, utils/npcProfileOverlay.js |
| components/MerchantPanel.js | 22e4d0810603bc0322904573cb5fe0c14bad1f88 | 448f8e06172b889201239ae84c84983098b449f4 | components/C33MerchantStockControls.js, utils/useC33MerchantCommerce.js, utils/useWallet.js |
| components/NewNpcModalV3Refined.js | 1772c63392532cfde5661d5d7c5a95352bff25e6 | 9536bbb5aa698229488b886f6d0020fb2eb800f8 | — |
| components/NpcForgeClassGuide.js | a83f9048b6f4be7ab91c550cc318109917d502d1 | 3e328530d32ef39b4ae1244655dd40ee757af82a | components/NpcForgeClassGuideModel.js |
| components/NpcForgeClassGuideModel.js | 9d7dfae06d3e835705b10e33d7ddb4ed1d6d07ba | 15447eeb350edd659059dc30118b07637b4a19c3 | — |
| components/PlayerCharacterProfilePanel.js | 647615f83d931e4878cd2fd6794d54bef5f83aa1 | 754a527251092249d6a44ace244bcab2e8f9ffdc | components/C33CombinedPlayerProfileCandidate.js, utils/c33G2ProfileListingCandidate.js |
| pages/_app.js | e5f68c0abb293089d6ad09d4e3e4035612eac598 | ea3b5ecb041d26c2e4d8b416ae1e0273098b9204 | components/GlobalNpcProfileOverlay.js, components/PlayerCharacterProfilePanel.js, styles/global-npc-profile.css |
| pages/inventory.js | 02d52821d0f22aa82ad92263c5014712906ee385 | 62ae2d09b70b8fe493da92781d140f7b9866d1a5 | components/C33NpcProfileHost.js, utils/npcProfileOverlay.js, utils/useWallet.js |
| pages/npcs.js | ba8d8fb997a561a634575e792d1cf93488ec561c | f8f5d595ee0ac05eb3e4916488233cb636acca13 | components/C33NpcProfileHost.js, components/CharacterSheetPanel.js, components/character/AdminCharacterPermissionsPanel.js, utils/c33ManagerWrite.js |
| styles/global-npc-profile.css | New | 5a605f6b38257d8dfe3e5d8d1ed043121b09ec28 | — |
| utils/c33G2ProfileListingCandidate.js | New | 7e214ebcbc63fefc84c467bc89c55e0df3bbf096 | — |
| utils/c33InventorySharedProfileCandidate.js | New | 45dd9a0d4377989675f5439029f8cae7e421b2c9 | utils/c33SharedProfileCandidate.js |
| utils/c33ManagerWrite.js | New | c9aebc51aa75119d54b6e92c231fcaa70b692619 | — |
| utils/c33SharedProfileCandidate.js | New | 7cb58e3203c6f8c89ed117da48d862aa5cb7e64c | — |
| utils/npcProfileOverlay.js | New | 3d809c47a9aaae18d0e7e5ec6500199a9266baac | — |
| utils/useC33MerchantCommerce.js | New | e234c13de0c40928e70f0048a899731449dc4e36 | — |
| utils/useWallet.js | f34b99f1d6eee66420d57bdcefdc6d3427092e25 | a46640373f7041e525d645e024e8ad5fcc6ce763 | — |
